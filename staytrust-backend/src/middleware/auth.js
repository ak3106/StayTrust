import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export const signToken = (user) =>
  jwt.sign({ sub: String(user._id), pv: user.passwordVersion ?? 0 }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });

export async function requireAuth(req, _res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new ApiError(401, 'Authentication required');

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw new ApiError(401, 'Invalid or expired token');
  }

  // Role is read from the DB, not trusted from the token.
  const user = await User.findById(payload.sub);
  if (!user) throw new ApiError(401, 'Account no longer exists');
  if ((payload.pv ?? 0) !== (user.passwordVersion ?? 0)) {
    throw new ApiError(401, 'Session expired after a password change');
  }
  req.user = user;
  next();
}

export const requireRole = (role) => (req, _res, next) => {
  if (req.user.role !== role) throw new ApiError(403, `Only a ${role} can do this`);
  next();
};
