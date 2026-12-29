import mongoose from 'mongoose';
import Property from '../models/Property.js';
import Floor from '../models/Floor.js';
import Room from '../models/Room.js';
import Bed from '../models/Bed.js';
import Stay from '../models/Stay.js';
import User from '../models/User.js';
import Review from '../models/Review.js';
import { ApiError } from '../utils/ApiError.js';
import { PUBLIC_USER_FIELDS, publicReview } from '../utils/serializers.js';
import { availabilitySummary } from '../utils/availability.js';

const withLandlord = (query) => query.select('-__v').populate('landlordId', PUBLIC_USER_FIELDS).lean();
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function decorate(properties) {
  return Promise.all(properties.map(async (property) => {
    const availability = await availabilitySummary(property._id);
    return { ...property, availability, isAvailable: availability.totalBeds ? availability.availableBeds > 0 : property.isAvailable };
  }));
}

export async function listProperties(req, res) {
  const { area, city, locality, search, propertyType, sharingType, minRent, maxRent, minTrustScore, availableOnly, sort, page, limit } = req.valid.query;
  const filter = { listingStatus: { $ne: 'inactive' } };
  if (area || city || locality) {
    const terms = [area, city, locality].filter(Boolean).map((value) => new RegExp(escapeRegex(value), 'i'));
    filter.$or = terms.flatMap((term) => [{ area: term }, { city: term }, { locality: term }]);
  }
  if (search) filter.$or = [{ title: new RegExp(escapeRegex(search), 'i') }, { area: new RegExp(escapeRegex(search), 'i') }, { city: new RegExp(escapeRegex(search), 'i') }, { locality: new RegExp(escapeRegex(search), 'i') }];
  if (propertyType) filter.propertyType = propertyType;
  if (minRent !== undefined || maxRent !== undefined) filter.rent = { ...(minRent !== undefined && { $gte: minRent }), ...(maxRent !== undefined && { $lte: maxRent }) };
  if (minTrustScore !== undefined) {
    const ids = await User.find({ role: 'landlord', trustScore: { $gte: minTrustScore } }).distinct('_id');
    filter.landlordId = { $in: ids };
  }
  if (sharingType) {
    const rooms = await Room.find({ sharingType, isActive: true }).distinct('propertyId');
    filter._id = { $in: rooms };
  }
  const order = sort === 'price_asc' ? { rent: 1 } : sort === 'price_desc' ? { rent: -1 } : sort === 'rating' ? { createdAt: -1 } : { createdAt: -1 };
  const total = await Property.countDocuments(filter);
  const raw = await withLandlord(Property.find(filter).sort(order).skip((page - 1) * limit).limit(limit));
  let properties = await decorate(raw);
  if (availableOnly === 'true') properties = properties.filter((property) => property.isAvailable);
  res.json({ success: true, data: { properties, pagination: { page, limit, total, pages: Math.ceil(total / limit) } } });
}

export async function getProperty(req, res) {
  const property = await withLandlord(Property.findById(req.valid.params.id));
  if (!property) throw new ApiError(404, 'Property not found');
  const [floors, rooms, beds, availability] = await Promise.all([
    Floor.find({ propertyId: property._id, isActive: true }).sort({ floorNumber: 1 }).lean(),
    Room.find({ propertyId: property._id, isActive: true }).sort({ roomNumber: 1 }).lean(),
    Bed.find({ propertyId: property._id, isActive: true }).sort({ bedNumber: 1 }).lean(),
    availabilitySummary(property._id),
  ]);
  const reviews = await Review.find({ targetId: property.landlordId?._id, isPublished: true }).sort({ createdAt: -1 }).limit(10).populate('authorId', 'name role').lean();
  const hydrated = { ...property, availability, isAvailable: availability.totalBeds ? availability.availableBeds > 0 : property.isAvailable, floors, rooms, beds };
  res.json({ success: true, data: { property: hydrated, landlordReviews: reviews.map(publicReview) } });
}

export async function createProperty(req, res) {
  const fields = { ...req.valid.body, landlordId: req.user._id };
  if (fields.images?.length && !fields.imageUrl) fields.imageUrl = fields.images[0];
  const property = await Property.create(fields);
  res.status(201).json({ success: true, data: { property } });
}

export async function updateProperty(req, res) {
  const { id } = req.valid.params;
  const updates = req.valid.body;
  let property;
  await mongoose.connection.transaction(async (session) => {
    property = await Property.findById(id).session(session);
    if (!property) throw new ApiError(404, 'Property not found');
    if (!property.landlordId.equals(req.user._id)) throw new ApiError(403, 'You do not own this property');
    if (updates.isAvailable === true) {
      const occupied = await Stay.exists({ propertyId: id, status: { $in: ['active', 'completion_pending'] } }).session(session);
      if (occupied) throw new ApiError(400, 'Property has an ongoing legacy stay');
    }
    property.set(updates);
    if (updates.images?.length && !updates.imageUrl) property.imageUrl = updates.images[0];
    await property.save({ session });
  });
  res.json({ success: true, data: { property } });
}
