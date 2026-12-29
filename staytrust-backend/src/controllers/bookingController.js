import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Property from '../models/Property.js';
import Floor from '../models/Floor.js';
import Room from '../models/Room.js';
import Bed from '../models/Bed.js';
import RentalRecord from '../models/RentalRecord.js';
import Deposit from '../models/Deposit.js';
import Stay from '../models/Stay.js';
import { ApiError } from '../utils/ApiError.js';
import { overlapFilter } from '../utils/availability.js';
import { notify } from '../utils/notifications.js';
import { participantBooking, same } from '../utils/access.js';

const populateBooking = (query) => query
  .populate('propertyId', 'title area city locality rent deposit imageUrl images')
  .populate('tenantId', 'name role trustScore reviewCount badge profilePicture')
  .populate('landlordId', 'name role trustScore reviewCount badge profilePicture')
  .populate('floorId', 'name floorNumber')
  .populate('roomId', 'roomNumber sharingType')
  .populate('bedId', 'bedNumber status')
  .lean();

function serialize(booking) {
  return {
    ...booking,
    property: booking.propertyId,
    tenant: booking.tenantId,
    landlord: booking.landlordId,
    floor: booking.floorId,
    room: booking.roomId,
    bed: booking.bedId,
    propertyId: booking.propertyId?._id || booking.propertyId,
    tenantId: booking.tenantId?._id || booking.tenantId,
    landlordId: booking.landlordId?._id || booking.landlordId,
  };
}

async function loadBooking(id) {
  const booking = await populateBooking(Booking.findById(id));
  if (!booking) throw new ApiError(404, 'Booking not found');
  return booking;
}

export async function createBooking(req, res) {
  const { propertyId, floorId, roomId, bedId, startDate, endDate, note } = req.valid.body;
  const [property, floor, room, bed] = await Promise.all([Property.findById(propertyId), Floor.findById(floorId), Room.findById(roomId), Bed.findById(bedId)]);
  if (!property || !floor || !room || !bed) throw new ApiError(404, 'The selected accommodation could not be found');
  if (!same(property._id, floor.propertyId) || !same(floor._id, room.floorId) || !same(room._id, bed.roomId)) throw new ApiError(400, 'The selected bed does not belong to this property');
  if (!property.isAvailable && !(await Bed.exists({ propertyId, status: 'available', isActive: true }))) throw new ApiError(400, 'This property has no available beds');
  if (!bed.isActive || bed.status === 'maintenance') throw new ApiError(400, 'This bed is under maintenance');
  const duplicate = await Booking.exists({ tenantId: req.user._id, bedId, ...overlapFilter(startDate, endDate), status: { $in: ['pending', 'approved', 'confirmed'] } });
  if (duplicate) throw new ApiError(409, 'You already have an active request for this bed and date range');
  const booking = await Booking.create({ propertyId, landlordId: property.landlordId, tenantId: req.user._id, floorId, roomId, bedId, startDate, endDate, rentAmount: property.rent, depositAmount: property.deposit, note });
  await notify(property.landlordId, 'booking_request', 'New booking request', `${req.user.name} requested bed ${bed.bedNumber} at ${property.title}.`, { bookingId: booking._id });
  res.status(201).json({ success: true, data: { booking: serialize(await loadBooking(booking._id)) } });
}

export async function myBookings(req, res) {
  const filter = req.user.role === 'tenant' ? { tenantId: req.user._id } : { landlordId: req.user._id };
  if (req.valid.query.status) filter.status = req.valid.query.status;
  const bookings = await populateBooking(Booking.find(filter).sort({ createdAt: -1 }).limit(req.valid.query.limit));
  res.json({ success: true, data: { bookings: bookings.map(serialize) } });
}

export async function approveBooking(req, res) {
  const id = req.valid.params.id;
  await mongoose.connection.transaction(async (session) => {
    const booking = await Booking.findById(id).session(session);
    if (!booking) throw new ApiError(404, 'Booking not found');
    if (!same(booking.landlordId, req.user._id)) throw new ApiError(403, 'Only the property landlord can approve this request');
    if (booking.status !== 'pending') throw new ApiError(400, 'Only pending requests can be approved');
    const conflict = await Booking.exists({ bedId: booking.bedId, _id: { $ne: booking._id }, ...overlapFilter(booking.startDate, booking.endDate) }).session(session);
    if (conflict) throw new ApiError(409, 'This bed has already been booked for overlapping dates');
    const claim = await Bed.updateOne({ _id: booking.bedId, isActive: true, status: { $in: ['available', 'pending', 'reserved'] } }, { $set: { status: 'reserved' } }, { session });
    if (claim.modifiedCount !== 1) throw new ApiError(400, 'This bed is no longer available');
    booking.status = 'approved';
    booking.approvedAt = new Date();
    await booking.save({ session });
    await notify(booking.tenantId, 'booking_approved', 'Booking approved', 'Your bed request was approved. Confirm it to secure the rental.', { bookingId: booking._id });
  });
  res.json({ success: true, data: { booking: serialize(await loadBooking(id)) } });
}

export async function rejectBooking(req, res) {
  const booking = await participantBooking(req.valid.params.id, req.user._id);
  if (!same(booking.landlordId, req.user._id)) throw new ApiError(403, 'Only the property landlord can reject this request');
  if (!['pending', 'approved'].includes(booking.status)) throw new ApiError(400, 'This booking can no longer be rejected');
  booking.status = 'rejected';
  booking.rejectionReason = req.valid.body.reason || '';
  await booking.save();
  if (booking.status === 'rejected') await Bed.updateOne({ _id: booking.bedId, status: 'reserved' }, { $set: { status: 'available' } });
  await notify(booking.tenantId, 'booking_rejected', 'Booking request declined', booking.rejectionReason || 'The landlord declined this booking request.', { bookingId: booking._id });
  res.json({ success: true, data: { booking: serialize(await loadBooking(booking._id)) } });
}

export async function confirmBooking(req, res) {
  const id = req.valid.params.id;
  await mongoose.connection.transaction(async (session) => {
    const booking = await Booking.findById(id).session(session);
    if (!booking) throw new ApiError(404, 'Booking not found');
    if (!same(booking.tenantId, req.user._id)) throw new ApiError(403, 'Only the tenant can confirm this booking');
    if (booking.status !== 'approved') throw new ApiError(400, 'Only an approved booking can be confirmed');
    const claim = await Bed.updateOne({ _id: booking.bedId, status: 'reserved', isActive: true }, { $set: { status: 'occupied' } }, { session });
    if (claim.modifiedCount !== 1) throw new ApiError(400, 'This bed is no longer reserved');
    booking.status = 'confirmed';
    booking.confirmedAt = new Date();
    await booking.save({ session });
    await RentalRecord.create([{ bookingId: booking._id, propertyId: booking.propertyId, landlordId: booking.landlordId, tenantId: booking.tenantId, bedId: booking.bedId, startDate: booking.startDate, endDate: booking.endDate, monthlyRent: booking.rentAmount, depositAmount: booking.depositAmount }], { session });
    await Deposit.create([{ bookingId: booking._id, propertyId: booking.propertyId, tenantId: booking.tenantId, landlordId: booking.landlordId, originalAmount: booking.depositAmount, pendingAmount: booking.depositAmount }], { session });
    const existingStay = await Stay.findOne({ tenantId: booking.tenantId, propertyId: booking.propertyId, status: { $in: ['requested', 'active', 'completion_pending'] } }).session(session);
    if (!existingStay) await Stay.create([{ propertyId: booking.propertyId, tenantId: booking.tenantId, landlordId: booking.landlordId, moveInDate: booking.startDate, status: 'active' }], { session });
    await notify(booking.landlordId, 'booking_confirmed', 'Booking confirmed', 'The tenant confirmed the approved booking and the bed is now occupied.', { bookingId: booking._id });
  });
  res.json({ success: true, data: { booking: serialize(await loadBooking(id)) } });
}

export async function cancelBooking(req, res) {
  const booking = await participantBooking(req.valid.params.id, req.user._id);
  if (!['pending', 'approved', 'confirmed'].includes(booking.status)) throw new ApiError(400, 'This booking cannot be cancelled');
  const previous = booking.status;
  booking.status = 'cancelled';
  await booking.save();
  if (['approved', 'confirmed'].includes(previous)) {
    await Bed.updateOne({ _id: booking.bedId, status: { $in: ['reserved', 'occupied'] } }, { $set: { status: 'available' } });
    await RentalRecord.updateOne({ bookingId: booking._id, status: 'active' }, { $set: { status: 'completed', moveOutDate: new Date() } });
    await Stay.updateOne({ propertyId: booking.propertyId, tenantId: booking.tenantId, status: { $in: ['active', 'completion_pending'] } }, { $set: { status: 'completed', completedAt: new Date() } });
  }
  const other = same(booking.tenantId, req.user._id) ? booking.landlordId : booking.tenantId;
  await notify(other, 'booking_cancelled', 'Booking cancelled', 'A booking participant cancelled this reservation.', { bookingId: booking._id });
  res.json({ success: true, data: { booking: serialize(await loadBooking(booking._id)) } });
}

export async function completeBooking(req, res) {
  const booking = await participantBooking(req.valid.params.id, req.user._id);
  if (!['confirmed'].includes(booking.status)) throw new ApiError(400, 'Only an active booking can be completed');
  booking.status = 'completed';
  booking.completedAt = new Date();
  await booking.save();
  await Bed.updateOne({ _id: booking.bedId, status: 'occupied' }, { $set: { status: 'available' } });
  await RentalRecord.updateOne({ bookingId: booking._id, status: 'active' }, { $set: { status: 'completed', moveOutDate: new Date() } });
  await Stay.updateOne({ propertyId: booking.propertyId, tenantId: booking.tenantId, status: { $in: ['active', 'completion_pending'] } }, { $set: { status: 'completed', completedAt: new Date() } });
  await notify(same(booking.tenantId, req.user._id) ? booking.landlordId : booking.tenantId, 'rental_completed', 'Move-out recorded', 'The rental was marked complete. Your two-way review is now available.', { bookingId: booking._id });
  res.json({ success: true, data: { booking: serialize(await loadBooking(booking._id)) } });
}
