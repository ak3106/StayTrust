import Stay from '../models/Stay.js';
import Property from '../models/Property.js';
import Review from '../models/Review.js';
import { ApiError } from '../utils/ApiError.js';
import { acceptStay, cancelStay, moveOut } from '../utils/stayWorkflow.js';
import { PUBLIC_USER_FIELDS, serializeStay } from '../utils/serializers.js';

// phone is loaded here, but serializeStay decides whether it ever leaves the server.
const populateStay = (query) =>
  query
    .populate('propertyId', 'title area rent deposit imageUrl')
    .populate('tenantId landlordId', `${PUBLIC_USER_FIELDS} phone`)
    .lean();

/** Only the viewer's OWN reviews are queried, so nothing about the counterparty can leak. */
async function present(stays, viewerId) {
  const mine = await Review.find({ authorId: viewerId, stayId: { $in: stays.map((s) => s._id) } })
    .select('stayId isPublished')
    .lean();
  const byStay = new Map(mine.map((r) => [String(r.stayId), r]));

  return stays.map((stay) => {
    const review = byStay.get(String(stay._id));
    let status = 'not_ready';
    if (stay.status === 'completed') {
      status = !review ? 'pending' : review.isPublished ? 'published' : 'waiting_other';
    }
    return serializeStay(stay, viewerId, status);
  });
}

async function sendStay(res, stayId, viewerId, code = 200) {
  const stay = await populateStay(Stay.findById(stayId));
  const [data] = await present([stay], viewerId);
  res.status(code).json({ success: true, data: { stay: data } });
}

export async function createStay(req, res) {
  const { propertyId, moveInDate } = req.valid.body;
  const property = await Property.findById(propertyId);
  if (!property) throw new ApiError(404, 'Property not found');
  if (!property.isAvailable) throw new ApiError(400, 'Property is not available');

  // Duplicate open stays are rejected by the partial unique index (-> 409).
  const stay = await Stay.create({
    propertyId,
    moveInDate,
    tenantId: req.user._id,
    landlordId: property.landlordId,
  });
  await sendStay(res, stay._id, req.user._id, 201);
}

export async function myStays(req, res) {
  const userId = req.user._id;
  const { status } = req.valid.query;
  const filter = { $or: [{ tenantId: userId }, { landlordId: userId }], ...(status && { status }) };
  const stays = await populateStay(Stay.find(filter).sort({ createdAt: -1 }));
  res.json({ success: true, data: { stays: await present(stays, userId) } });
}

const transition = (action) => async (req, res) => {
  await action(req.valid.params.id, req.user._id);
  await sendStay(res, req.valid.params.id, req.user._id);
};

export const accept = transition(acceptStay);
export const cancel = transition(cancelStay);
export const moveOutStay = transition(moveOut);
