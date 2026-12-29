import mongoose from 'mongoose';
import { RATING_KEYS } from '../utils/constants.js';

const { ObjectId } = mongoose.Schema.Types;

// Strict sub-schema: unknown keys are dropped (Zod already rejects them at the edge) and the
// validator below enforces the role's exact four keys. Do not use strict:'throw' here: it breaks
// Mongoose's document reset when a transaction aborts.
const score = { type: Number, min: 1, max: 5, validate: Number.isInteger };
const ratingsSchema = new mongoose.Schema(
  Object.fromEntries(Object.values(RATING_KEYS).flat().map((key) => [key, score])),
  { _id: false, strict: true }
);

const reviewSchema = new mongoose.Schema(
  {
    stayId: { type: ObjectId, ref: 'Stay', required: true },
    authorId: { type: ObjectId, ref: 'User', required: true },
    targetId: { type: ObjectId, ref: 'User', required: true },
    authorRole: { type: String, enum: ['tenant', 'landlord'], required: true },
    ratings: {
      type: ratingsSchema,
      required: true,
      validate: {
        validator(ratings) {
          const expected = RATING_KEYS[this.authorRole] ?? [];
          const given = Object.keys(ratings.toObject());
          return given.length === expected.length && expected.every((k) => given.includes(k));
        },
        message: 'Ratings do not match the author role',
      },
    },
    comment: { type: String, trim: true, maxlength: 240, default: '' },
    isPublished: { type: Boolean, default: false },
    publishDeadline: { type: Date, default: null, index: true },
    publishedAt: { type: Date, default: null },
    report: {
      status: { type: String, enum: ['none', 'open', 'reviewed', 'dismissed'], default: 'none' },
      reason: { type: String, trim: true, maxlength: 500, default: '' },
      reportedBy: { type: ObjectId, ref: 'User', default: null },
      reportedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

reviewSchema.index({ stayId: 1, authorId: 1 }, { unique: true }); // one review per party per stay
reviewSchema.index({ targetId: 1, isPublished: 1 });

export default mongoose.model('Review', reviewSchema);
