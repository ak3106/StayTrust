import Inspection from '../models/Inspection.js';
import Deposit from '../models/Deposit.js';
import Complaint from '../models/Complaint.js';
import Notification from '../models/Notification.js';
import Favourite from '../models/Favourite.js';
import RoommatePreference from '../models/RoommatePreference.js';
import Property from '../models/Property.js';
import Booking from '../models/Booking.js';
import { ApiError } from '../utils/ApiError.js';
import { participantBooking, same } from '../utils/access.js';
import { notify } from '../utils/notifications.js';

const participantInspection = async (id, userId) => {
  const inspection = await Inspection.findById(id);
  if (!inspection) throw new ApiError(404, 'Inspection not found');
  if (!same(inspection.tenantId, userId) && !same(inspection.landlordId, userId)) throw new ApiError(403, 'You are not part of this inspection');
  return inspection;
};

export async function createInspection(req, res) {
  const booking = await participantBooking(req.valid.body.bookingId, req.user._id);
  if (!['confirmed', 'completed'].includes(booking.status)) throw new ApiError(400, 'Inspection is available after a booking is confirmed');
  const inspection = await Inspection.create({ ...req.valid.body, propertyId: booking.propertyId, tenantId: booking.tenantId, landlordId: booking.landlordId, createdBy: req.user._id });
  const other = same(booking.tenantId, req.user._id) ? booking.landlordId : booking.tenantId;
  await notify(other, 'inspection_created', `${req.valid.body.type === 'move_in' ? 'Move-in' : 'Move-out'} inspection added`, 'Please review and confirm the inspection record.', { inspectionId: inspection._id, bookingId: booking._id });
  res.status(201).json({ success: true, data: { inspection } });
}

export async function listInspections(req, res) {
  const filter = req.user.role === 'tenant' ? { tenantId: req.user._id } : { landlordId: req.user._id };
  const inspections = await Inspection.find(filter).sort({ createdAt: -1 }).populate('propertyId', 'title area').lean();
  res.json({ success: true, data: { inspections } });
}

export async function confirmInspection(req, res) {
  const inspection = await participantInspection(req.valid.params.id, req.user._id);
  if (req.valid.body.disputed) {
    inspection.disputed = true;
    inspection.disputeReason = req.valid.body.disputeReason || '';
  }
  const side = req.user.role === 'tenant' ? 'tenant' : 'landlord';
  inspection.confirmations[side] = true;
  if (inspection.confirmations.tenant && inspection.confirmations.landlord && !inspection.disputed) inspection.confirmedAt = new Date();
  await inspection.save();
  res.json({ success: true, data: { inspection } });
}

export async function listDeposits(req, res) {
  const filter = req.user.role === 'tenant' ? { tenantId: req.user._id } : { landlordId: req.user._id };
  const deposits = await Deposit.find(filter).sort({ createdAt: -1 }).populate('propertyId', 'title area').lean();
  res.json({ success: true, data: { deposits } });
}

export async function createDeposit(req, res) {
  const booking = await participantBooking(req.valid.body.bookingId, req.user._id);
  if (!same(booking.landlordId, req.user._id)) throw new ApiError(403, 'Only the landlord can create a deposit record');
  if (!['confirmed', 'completed'].includes(booking.status)) throw new ApiError(400, 'Deposit records are available after booking confirmation');
  const deposit = await Deposit.findOneAndUpdate({ bookingId: booking._id }, { $set: { ...req.valid.body, propertyId: booking.propertyId, tenantId: booking.tenantId, landlordId: booking.landlordId, originalAmount: booking.depositAmount, pendingAmount: booking.depositAmount } }, { new: true, upsert: true, setDefaultsOnInsert: true });
  await notify(booking.tenantId, 'deposit_updated', 'Deposit record updated', 'A deposit record was added or updated for your rental.', { depositId: deposit._id });
  res.status(201).json({ success: true, data: { deposit } });
}

export async function updateDeposit(req, res) {
  const deposit = await Deposit.findById(req.valid.params.id);
  if (!deposit) throw new ApiError(404, 'Deposit not found');
  if (same(deposit.tenantId, req.user._id)) {
    const allowed = {};
    if (req.valid.body.disputeStatus) allowed.disputeStatus = req.valid.body.disputeStatus;
    if (req.valid.body.notes) allowed.notes = req.valid.body.notes;
    if (!Object.keys(allowed).length) throw new ApiError(403, 'Tenants can only dispute or add a note to a deposit');
    Object.assign(deposit, allowed);
  } else if (same(deposit.landlordId, req.user._id)) {
    Object.assign(deposit, req.valid.body);
    const deductions = (deposit.deductions || []).reduce((sum, item) => sum + item.amount, 0);
    deposit.pendingAmount = Math.max(0, deposit.originalAmount - deductions - (deposit.amountReturned || 0));
  } else throw new ApiError(403, 'You cannot access this deposit');
  await deposit.save();
  res.json({ success: true, data: { deposit } });
}

export async function createComplaint(req, res) {
  const { bookingId, propertyId } = req.valid.body;
  let booking = null;
  if (!bookingId) throw new ApiError(400, 'A complaint must be connected to a rental booking');
  booking = await participantBooking(bookingId, req.user._id);
  if (!same(booking.tenantId, req.user._id)) throw new ApiError(403, 'Only the tenant can raise a complaint');
  if (!['confirmed', 'completed'].includes(booking.status)) throw new ApiError(400, 'Complaints are available after booking confirmation');
  const property = await Property.findById(propertyId);
  if (!property) throw new ApiError(404, 'Property not found');
  if (booking && !same(booking.propertyId, propertyId)) throw new ApiError(400, 'Booking does not belong to this property');
  const complaint = await Complaint.create({ ...req.valid.body, tenantId: req.user._id, landlordId: booking?.landlordId || property.landlordId });
  await notify(complaint.landlordId, 'complaint_submitted', 'New maintenance complaint', `A ${complaint.priority} priority issue was submitted.`, { complaintId: complaint._id });
  res.status(201).json({ success: true, data: { complaint } });
}

export async function listComplaints(req, res) {
  const filter = req.user.role === 'tenant' ? { tenantId: req.user._id } : { landlordId: req.user._id };
  const complaints = await Complaint.find(filter).sort({ createdAt: -1 }).populate('propertyId', 'title area').lean();
  res.json({ success: true, data: { complaints } });
}

export async function updateComplaint(req, res) {
  const complaint = await Complaint.findById(req.valid.params.id);
  if (!complaint) throw new ApiError(404, 'Complaint not found');
  if (!same(complaint.landlordId, req.user._id)) throw new ApiError(403, 'Only the landlord can update complaint status');
  const { status, resolutionNotes } = req.valid.body;
  complaint.status = status;
  if (resolutionNotes !== undefined) complaint.resolutionNotes = resolutionNotes;
  if (status === 'acknowledged' && !complaint.acknowledgedAt) complaint.acknowledgedAt = new Date();
  if (status === 'resolved') complaint.resolvedAt = new Date();
  await complaint.save();
  await notify(complaint.tenantId, 'maintenance_updated', 'Maintenance complaint updated', `Your complaint is now ${status.replace('_', ' ')}.`, { complaintId: complaint._id });
  res.json({ success: true, data: { complaint } });
}

export async function reopenComplaint(req, res) {
  const complaint = await Complaint.findById(req.valid.params.id);
  if (!complaint) throw new ApiError(404, 'Complaint not found');
  if (!same(complaint.tenantId, req.user._id)) throw new ApiError(403, 'Only the tenant can reopen a complaint');
  complaint.status = 'reopened';
  complaint.reopenReason = req.valid.body.reopenReason;
  complaint.resolvedAt = null;
  await complaint.save();
  await notify(complaint.landlordId, 'maintenance_reopened', 'Complaint reopened', 'The tenant reopened a maintenance complaint.', { complaintId: complaint._id });
  res.json({ success: true, data: { complaint } });
}

export async function notifications(req, res) {
  const notifications = await Notification.find({ recipientId: req.user._id }).sort({ createdAt: -1 }).limit(50).lean();
  const unread = await Notification.countDocuments({ recipientId: req.user._id, readAt: null });
  res.json({ success: true, data: { notifications, unread } });
}

export async function readNotification(req, res) {
  const notification = await Notification.findOneAndUpdate({ _id: req.valid.params.id, recipientId: req.user._id }, { $set: { readAt: new Date() } }, { new: true });
  if (!notification) throw new ApiError(404, 'Notification not found');
  res.json({ success: true, data: { notification } });
}

export async function readAllNotifications(req, res) {
  await Notification.updateMany({ recipientId: req.user._id, readAt: null }, { $set: { readAt: new Date() } });
  res.json({ success: true, data: { message: 'Notifications marked as read' } });
}

export async function listFavourites(req, res) {
  const favourites = await Favourite.find({ tenantId: req.user._id }).sort({ createdAt: -1 }).populate({ path: 'propertyId', populate: { path: 'landlordId', select: 'name role trustScore reviewCount badge profilePicture' } }).lean();
  res.json({ success: true, data: { favourites } });
}

export async function toggleFavourite(req, res) {
  const property = await Property.findById(req.valid.params.id);
  if (!property) throw new ApiError(404, 'Property not found');
  const current = await Favourite.findOne({ tenantId: req.user._id, propertyId: property._id });
  if (current) { await current.deleteOne(); return res.json({ success: true, data: { saved: false } }); }
  await Favourite.create({ tenantId: req.user._id, propertyId: property._id });
  res.status(201).json({ success: true, data: { saved: true } });
}

export async function getPreferences(req, res) {
  const preferences = await RoommatePreference.findOne({ tenantId: req.user._id }).lean();
  res.json({ success: true, data: { preferences } });
}

export async function savePreferences(req, res) {
  if (req.user.role !== 'tenant') throw new ApiError(403, 'Roommate preferences are available to tenants');
  const preferences = await RoommatePreference.findOneAndUpdate({ tenantId: req.user._id }, { $set: req.valid.body, $setOnInsert: { tenantId: req.user._id } }, { new: true, upsert: true, setDefaultsOnInsert: true });
  res.json({ success: true, data: { preferences } });
}
