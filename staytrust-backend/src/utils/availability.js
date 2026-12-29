import Bed from '../models/Bed.js';
import Booking from '../models/Booking.js';

export const PROTECTED_BOOKING_STATUSES = ['approved', 'confirmed'];

export function overlapFilter(startDate, endDate) {
  return { startDate: { $lt: endDate }, endDate: { $gt: startDate }, status: { $in: PROTECTED_BOOKING_STATUSES } };
}

export async function availableBedIds(propertyId, startDate = new Date(), endDate = new Date(Date.now() + 365 * 86_400_000)) {
  const beds = await Bed.find({ propertyId, isActive: true, status: { $ne: 'maintenance' } }).select('_id').lean();
  if (!beds.length) return [];
  const occupied = await Booking.find({ bedId: { $in: beds.map((bed) => bed._id) }, ...overlapFilter(startDate, endDate) }).distinct('bedId');
  const occupiedSet = new Set(occupied.map(String));
  return beds.filter((bed) => !occupiedSet.has(String(bed._id))).map((bed) => bed._id);
}

export async function availabilitySummary(propertyId) {
  const beds = await Bed.find({ propertyId, isActive: true }).select('status').lean();
  return {
    totalBeds: beds.length,
    availableBeds: beds.filter((bed) => bed.status === 'available').length,
    pendingBeds: beds.filter((bed) => bed.status === 'pending').length,
    reservedBeds: beds.filter((bed) => bed.status === 'reserved').length,
    occupiedBeds: beds.filter((bed) => bed.status === 'occupied').length,
    maintenanceBeds: beds.filter((bed) => bed.status === 'maintenance').length,
  };
}
