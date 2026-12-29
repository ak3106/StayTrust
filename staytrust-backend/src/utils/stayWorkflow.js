/**
 * Stay state machine. The ONLY place where stay.status changes.
 *   requested -> active -> completion_pending -> completed
 *   requested -> cancelled
 * Multi-document changes run in a transaction; a concurrent writer causes a
 * write conflict, the transaction retries, and the checks run again on fresh data.
 */
import mongoose from 'mongoose';
import Stay from '../models/Stay.js';
import Property from '../models/Property.js';
import { ApiError } from './ApiError.js';

const same = (a, b) => String(a) === String(b);

export const isParticipant = (stay, userId) =>
  same(stay.tenantId, userId) || same(stay.landlordId, userId);

export async function findStayForParticipant(stayId, userId, session = null) {
  const stay = await Stay.findById(stayId).session(session);
  if (!stay) throw new ApiError(404, 'Stay not found');
  if (!isParticipant(stay, userId)) throw new ApiError(403, 'You are not a participant in this stay');
  return stay;
}

const requireStatus = (stay, expected) => {
  if (stay.status !== expected) {
    throw new ApiError(400, `Invalid transition: stay is "${stay.status}", expected "${expected}"`);
  }
};

export async function acceptStay(stayId, userId) {
  await mongoose.connection.transaction(async (session) => {
    const stay = await findStayForParticipant(stayId, userId, session);
    if (!same(stay.landlordId, userId)) throw new ApiError(403, 'Only the landlord can accept');
    requireStatus(stay, 'requested');

    // Atomic claim: two requests for one property can never both become active.
    const claim = await Property.updateOne(
      { _id: stay.propertyId, landlordId: userId, isAvailable: true },
      { $set: { isAvailable: false } },
      { session }
    );
    if (claim.modifiedCount !== 1) throw new ApiError(400, 'Property is not available');

    stay.status = 'active';
    await stay.save({ session });
  });
}

export async function cancelStay(stayId, userId) {
  await findStayForParticipant(stayId, userId);
  // Status is part of the filter, so cancel cannot overwrite a concurrent accept.
  const result = await Stay.updateOne(
    { _id: stayId, status: 'requested' },
    { $set: { status: 'cancelled' } }
  );
  if (result.modifiedCount !== 1) {
    throw new ApiError(400, 'Only a "requested" stay can be cancelled');
  }
}

export async function moveOut(stayId, userId) {
  await mongoose.connection.transaction(async (session) => {
    const stay = await findStayForParticipant(stayId, userId, session);

    if (stay.status === 'active') {
      stay.status = 'completion_pending';
      stay.moveOutRequestedBy = userId;
    } else {
      requireStatus(stay, 'completion_pending');
      // Mutual handshake: the initiator can never confirm their own move-out.
      if (same(stay.moveOutRequestedBy, userId)) {
        throw new ApiError(400, 'Waiting for the other party to confirm the move-out');
      }
      stay.status = 'completed';
      stay.completedAt = new Date();
      await Property.updateOne({ _id: stay.propertyId }, { $set: { isAvailable: true } }, { session });
    }
    await stay.save({ session });
  });
}
