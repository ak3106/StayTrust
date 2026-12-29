// Trust is derived ONLY from isPublished reviews, never from hidden ones.
import User from '../models/User.js';
import Review from '../models/Review.js';
import { RATING_KEYS } from './constants.js';

const round1 = (n) => Math.round((n + Number.EPSILON) * 10) / 10;
const mean = (values) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);

export function computeBadge(role, trustScore, reviewCount) {
  const [top, mid, base] =
    role === 'landlord'
      ? ['Deposit-Safe Host', 'Verified Host', 'New Host']
      : ['Verified Tenant', 'Trusted Tenant', 'New Tenant'];
  if (reviewCount >= 1 && trustScore >= 4.5) return top;
  if (reviewCount >= 1 && trustScore >= 3.8) return mid;
  return base;
}

/** Per-metric averages for a user. Their reviews are authored by the opposite role. */
export function categoryAverages(userRole, reviews) {
  const keys = RATING_KEYS[userRole === 'landlord' ? 'tenant' : 'landlord'];
  return Object.fromEntries(
    keys.map((key) => [key, reviews.length ? round1(mean(reviews.map((r) => r.ratings[key]))) : null])
  );
}

export async function recalculateTrust(userId, session) {
  const user = await User.findById(userId).session(session);
  const reviews = await Review.find({ targetId: userId, isPublished: true }).session(session).lean();
  const keys = RATING_KEYS[user.role === 'landlord' ? 'tenant' : 'landlord'];

  user.trustScore = round1(mean(reviews.map((r) => mean(keys.map((k) => r.ratings[k])))));
  user.reviewCount = reviews.length;
  user.badge = computeBadge(user.role, user.trustScore, user.reviewCount);
  await user.save({ session });
}
