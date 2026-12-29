import Property from '../models/Property.js';
import Floor from '../models/Floor.js';
import Room from '../models/Room.js';
import Bed from '../models/Bed.js';
import Booking from '../models/Booking.js';
import RentalRecord from '../models/RentalRecord.js';
import { ApiError } from './ApiError.js';

export const same = (a, b) => String(a) === String(b);

export async function ownedProperty(propertyId, userId, session = null) {
  const property = await Property.findById(propertyId).session(session);
  if (!property) throw new ApiError(404, 'Property not found');
  if (!same(property.landlordId, userId)) throw new ApiError(403, 'You do not own this property');
  return property;
}

export async function ownedFloor(floorId, userId, session = null) {
  const floor = await Floor.findById(floorId).session(session);
  if (!floor) throw new ApiError(404, 'Floor not found');
  await ownedProperty(floor.propertyId, userId, session);
  return floor;
}

export async function ownedRoom(roomId, userId, session = null) {
  const room = await Room.findById(roomId).session(session);
  if (!room) throw new ApiError(404, 'Room not found');
  await ownedProperty(room.propertyId, userId, session);
  return room;
}

export async function ownedBed(bedId, userId, session = null) {
  const bed = await Bed.findById(bedId).session(session);
  if (!bed) throw new ApiError(404, 'Bed not found');
  await ownedProperty(bed.propertyId, userId, session);
  return bed;
}

export async function participantBooking(bookingId, userId, session = null) {
  const booking = await Booking.findById(bookingId).session(session);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (!same(booking.tenantId, userId) && !same(booking.landlordId, userId)) throw new ApiError(403, 'You are not part of this booking');
  return booking;
}

export async function activeRentalForUser(userId) {
  return RentalRecord.findOne({ $or: [{ tenantId: userId }, { landlordId: userId }], status: 'active' });
}
