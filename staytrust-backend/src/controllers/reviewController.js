/**
 * DOUBLE-BLIND INVARIANTS
 *  1. A review is stored unpublished.
 *  2. Both reviews flip to published in the same transaction, only when both exist.
 *  3. No endpoint returns an unpublished review to anyone but its author.
 *  4. Trust scores change only at publish time, so they cannot leak a hidden rating.
 */
import mongoose from 'mongoose';
import Review from '../models/Review.js';
import Stay from '../models/Stay.js';
import { ApiError } from '../utils/ApiError.js';
import { findStayForParticipant } from '../utils/stayWorkflow.js';
import { recalculateTrust } from '../utils/trustScore.js';
import { serializeReview } from '../utils/serializers.js';

const releaseDays = Number(process.env.REVIEW_RELEASE_DAYS || 14);

async function releaseExpiredReviews() {
  const expired = await Review.find({ isPublished: false, publishDeadline: { $lte: new Date() } }).select('stayId').lean();
  const stayIds = [...new Set(expired.filter((item) => item.stayId).map((item) => String(item.stayId)))];
  for (const stayId of stayIds) {
    await mongoose.connection.transaction(async (session) => {
      const reviews = await Review.find({ stayId, isPublished: false }).session(session);
      if (!reviews.length) return;
      await Review.updateMany({ stayId, isPublished: false }, { $set: { isPublished: true, publishedAt: new Date() } }, { session });
      const stay = await Stay.findById(stayId).session(session);
      if (stay) {
        await recalculateTrust(stay.tenantId, session);
        await recalculateTrust(stay.landlordId, session);
      }
    });
  }
}

export async function submitReview(req, res) {
  const { stayId, ratings, comment } = req.valid.body;
  const stay = await findStayForParticipant(stayId, req.user._id);
  if (stay.status !== 'completed') {
    throw new ApiError(400, 'Reviews are allowed only after the stay is completed');
  }

  const isTenant = stay.tenantId.equals(req.user._id);
  const targetId = isTenant ? stay.landlordId : stay.tenantId;
  let published = false;
  let reviewId;

  await mongoose.connection.transaction(async (session) => {
    // Lock the stay first. Without this, two simultaneous submissions could each
    // count only 1 review and leave both hidden forever.
    // timestamps:false so stay.updatedAt cannot hint that a review arrived.
    await Stay.updateOne({ _id: stayId }, { $inc: { reviewLock: 1 } }, { session, timestamps: false });

    const [review] = await Review.create(
      [{
        stayId, ratings, comment, targetId,
        authorId: req.user._id,
        authorRole: req.user.role,
        isPublished: false,
        publishDeadline: new Date(Date.now() + releaseDays * 86_400_000),
      }],
      { session }
    );
    reviewId = review._id;

    published = (await Review.countDocuments({ stayId }).session(session)) === 2;
    if (published) {
      await Review.updateMany({ stayId }, { $set: { isPublished: true, publishedAt: new Date() } }, { session });
      // Sequential on purpose: one session cannot run parallel operations in a transaction.
      await recalculateTrust(stay.tenantId, session);
      await recalculateTrust(stay.landlordId, session);
    }
  });

  const review = await Review.findById(reviewId).lean();
  res.status(201).json({
    success: true,
    data: {
      myReviewSubmitted: true,
      waitingForCounterparty: !published,
      review: serializeReview(review),
    },
  });
}

export async function getStayReviews(req, res) {
  const { stayId } = req.valid.params;
  await findStayForParticipant(stayId, req.user._id);
  await releaseExpiredReviews();

  // The query itself excludes other people's unpublished reviews.
  const visible = await Review.find({
    stayId,
    $or: [{ isPublished: true }, { authorId: req.user._id }],
  }).lean();

  const mine = visible.find((r) => String(r.authorId) === String(req.user._id));

  res.json({
    success: true,
    data: {
      myReviewSubmitted: Boolean(mine),
      // Stays false until you submit: we never reveal whether the other side already has.
      waitingForCounterparty: Boolean(mine && !mine.isPublished),
      reviews: visible.map(serializeReview),
    },
  });
}

export async function reportReview(req, res) {
  const review = await Review.findById(req.valid.params.id);
  if (!review) throw new ApiError(404, 'Review not found');
  if (!review.isPublished) throw new ApiError(400, 'Only published reviews can be reported');
  const participant = await findStayForParticipant(review.stayId, req.user._id);
  if (String(participant._id) !== String(review.stayId)) throw new ApiError(403, 'You cannot report this review');
  if (String(review.authorId) === String(req.user._id)) throw new ApiError(400, 'You cannot report your own review');
  review.report = { status: 'open', reason: req.valid.body.reason, reportedBy: req.user._id, reportedAt: new Date() };
  await review.save();
  res.json({ success: true, data: { message: 'Review report submitted for moderation' } });
}
