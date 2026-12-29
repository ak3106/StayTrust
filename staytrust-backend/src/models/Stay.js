import mongoose from 'mongoose';
import { STAY_STATUSES, OPEN_STATUSES } from '../utils/constants.js';

const { ObjectId } = mongoose.Schema.Types;

const staySchema = new mongoose.Schema(
  {
    propertyId: { type: ObjectId, ref: 'Property', required: true },
    tenantId: { type: ObjectId, ref: 'User', required: true, index: true },
    landlordId: { type: ObjectId, ref: 'User', required: true, index: true },
    moveInDate: { type: Date, required: true },
    status: { type: String, enum: STAY_STATUSES, default: 'requested' },
    moveOutRequestedBy: { type: ObjectId, ref: 'User', default: null },
    completedAt: { type: Date, default: null },
    // Internal write lock used to serialise review submissions. Never exposed.
    reviewLock: { type: Number, default: 0, select: false },
  },
  { timestamps: true }
);

// DB-level guarantee: one open stay per tenant + property, even under concurrent requests.
staySchema.index(
  { tenantId: 1, propertyId: 1 },
  { unique: true, partialFilterExpression: { status: { $in: OPEN_STATUSES } } }
);

export default mongoose.model('Stay', staySchema);
