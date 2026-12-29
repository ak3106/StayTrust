import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import User from '../models/User.js';
import PasswordResetToken from '../models/PasswordResetToken.js';
import { signToken } from '../middleware/auth.js';
import { ApiError } from '../utils/ApiError.js';
import { DEMO_USERS } from '../seed/demoUsers.js';

// Compared against when the email is unknown, so response timing does not reveal accounts.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);
const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

const hashResetToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const session = (user) => ({ token: signToken(user), user: user.toJSON() });

export async function register(req, res) {
  const { password, ...fields } = req.valid.body;
  const user = await User.create({ ...fields, passwordHash: await bcrypt.hash(password, 12) });
  res.status(201).json({ success: true, data: session(user) });
}

export async function login(req, res) {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw new ApiError(401, 'Invalid email or password');
  res.json({ success: true, data: session(user) });
}

export const me = (req, res) => res.json({ success: true, data: { user: req.user } });

export async function updateProfile(req, res) {
  req.user.set(req.valid.body);
  await req.user.save();
  res.json({ success: true, data: { user: req.user } });
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.valid.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) throw new ApiError(400, 'Current password is incorrect');

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.passwordChangedAt = new Date();
  user.passwordVersion = (user.passwordVersion ?? 0) + 1;
  await user.save();
  await PasswordResetToken.deleteMany({ userId: user._id, usedAt: null });

  res.json({ success: true, data: { message: 'Password changed successfully' } });
}

export async function forgotPassword(req, res) {
  const user = await User.findOne({ email: req.valid.body.email });
  const response = { message: 'If an account exists for that email, a reset link has been generated.' };

  if (user) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    await PasswordResetToken.deleteMany({ userId: user._id, usedAt: null });
    await PasswordResetToken.create({
      userId: user._id,
      tokenHash: hashResetToken(rawToken),
      expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
    });

    // No mail provider is part of the approved stack. A reset token is returned only
    // in non-production environments so local development remains testable.
    if (process.env.NODE_ENV !== 'production') {
      response.resetToken = rawToken;
      response.expiresInMinutes = RESET_TOKEN_TTL_MS / 60000;
    }
  }

  res.json({ success: true, data: response });
}

export async function resetPassword(req, res) {
  const { token, password } = req.valid.body;
  const tokenRecord = await PasswordResetToken.findOne({
    tokenHash: hashResetToken(token),
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });
  if (!tokenRecord) throw new ApiError(400, 'This reset link is invalid or has expired');

  await mongoose.connection.transaction(async (session) => {
    const claimed = await PasswordResetToken.updateOne(
      { _id: tokenRecord._id, usedAt: null },
      { $set: { usedAt: new Date() } },
      { session }
    );
    if (claimed.modifiedCount !== 1) throw new ApiError(400, 'This reset link is invalid or has expired');

    const user = await User.findById(tokenRecord.userId).select('+passwordHash').session(session);
    if (!user) throw new ApiError(400, 'This reset link is invalid or has expired');
    user.passwordHash = await bcrypt.hash(password, 12);
    user.passwordChangedAt = new Date();
    user.passwordVersion = (user.passwordVersion ?? 0) + 1;
    await user.save({ session });
    await PasswordResetToken.deleteMany({ userId: user._id, usedAt: null }, { session });
  });

  res.json({ success: true, data: { message: 'Password reset successfully' } });
}

// Dev/viva only. Limited to the four seeded accounts.
export async function demoSwitch(req, res) {
  if (process.env.NODE_ENV === 'production') throw new ApiError(404, 'Route not found');
  const user = await User.findOne({ email: DEMO_USERS[req.valid.body.user].email });
  if (!user) throw new ApiError(404, 'Demo user not found. Run: npm run seed');
  res.json({ success: true, data: session(user) });
}
