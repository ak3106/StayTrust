import mongoose from 'mongoose';
import Floor from '../models/Floor.js';
import Room from '../models/Room.js';
import Bed from '../models/Bed.js';
import Booking from '../models/Booking.js';
import { ApiError } from '../utils/ApiError.js';
import { ownedProperty, ownedFloor, ownedRoom, ownedBed } from '../utils/access.js';

export async function structure(req, res) {
  await ownedProperty(req.valid.params.propertyId, req.user._id);
  const [floors, rooms, beds] = await Promise.all([
    Floor.find({ propertyId: req.valid.params.propertyId }).sort({ floorNumber: 1 }).lean(),
    Room.find({ propertyId: req.valid.params.propertyId }).sort({ roomNumber: 1 }).lean(),
    Bed.find({ propertyId: req.valid.params.propertyId }).sort({ bedNumber: 1 }).lean(),
  ]);
  res.json({ success: true, data: { floors, rooms, beds } });
}

export async function createFloor(req, res) {
  await ownedProperty(req.valid.params.propertyId, req.user._id);
  const floor = await Floor.create({ ...req.valid.body, propertyId: req.valid.params.propertyId });
  res.status(201).json({ success: true, data: { floor } });
}

export async function createRoom(req, res) {
  const floor = await ownedFloor(req.valid.body.floorId, req.user._id);
  if (String(floor.propertyId) !== String(req.valid.params.propertyId)) throw new ApiError(400, 'Floor does not belong to this property');
  const room = await Room.create({ ...req.valid.body, propertyId: floor.propertyId });
  res.status(201).json({ success: true, data: { room } });
}

export async function createBed(req, res) {
  const room = await ownedRoom(req.valid.body.roomId, req.user._id);
  if (String(room.propertyId) !== String(req.valid.params.propertyId)) throw new ApiError(400, 'Room does not belong to this property');
  const activeBeds = await Bed.countDocuments({ roomId: room._id, isActive: true });
  if (activeBeds >= room.maxCapacity) throw new ApiError(400, 'This room has reached its maximum bed capacity');
  const bed = await Bed.create({ ...req.valid.body, propertyId: room.propertyId });
  res.status(201).json({ status: 201, success: true, data: { bed } });
}

export async function updateBed(req, res) {
  const bed = await ownedBed(req.valid.params.bedId, req.user._id);
  const { status, maintenanceNote, isActive } = req.valid.body;
  if (status === 'maintenance') {
    const active = await Booking.exists({ bedId: bed._id, status: { $in: ['approved', 'confirmed'] }, endDate: { $gt: new Date() } });
    if (active) throw new ApiError(400, 'An active booking protects this bed from maintenance changes');
  }
  if (status === 'available' && ['reserved', 'occupied'].includes(bed.status)) {
    const active = await Booking.exists({ bedId: bed._id, status: { $in: ['approved', 'confirmed'] }, endDate: { $gt: new Date() } });
    if (active) throw new ApiError(400, 'An active booking protects this bed from being released manually');
  }
  if (isActive === false) {
    const active = await Booking.exists({ bedId: bed._id, status: { $in: ['approved', 'confirmed'] } });
    if (active) throw new ApiError(400, 'An occupied or reserved bed cannot be deactivated');
  }
  bed.set({ ...(status && { status }), ...(maintenanceNote !== undefined && { maintenanceNote }), ...(isActive !== undefined && { isActive }) });
  await bed.save();
  res.json({ success: true, data: { bed } });
}

export async function deactivateFloor(req, res) {
  const floor = await ownedFloor(req.valid.params.floorId, req.user._id);
  const occupied = await Booking.exists({ propertyId: floor.propertyId, status: { $in: ['approved', 'confirmed'] }, floorId: floor._id });
  if (occupied) throw new ApiError(400, 'A floor with active rental history cannot be deactivated');
  await Floor.updateOne({ _id: floor._id }, { $set: { isActive: false } });
  await Room.updateMany({ floorId: floor._id }, { $set: { isActive: false } });
  await Bed.updateMany({ propertyId: floor.propertyId, roomId: { $in: await Room.find({ floorId: floor._id }).distinct('_id') } }, { $set: { isActive: false } });
  res.json({ success: true, data: { message: 'Floor deactivated safely' } });
}

export async function deactivateRoom(req, res) {
  const room = await ownedRoom(req.valid.params.roomId, req.user._id);
  const occupied = await Booking.exists({ roomId: room._id, status: { $in: ['approved', 'confirmed'] } });
  if (occupied) throw new ApiError(400, 'A room with active rental history cannot be deactivated');
  await Room.updateOne({ _id: room._id }, { $set: { isActive: false } });
  await Bed.updateMany({ roomId: room._id }, { $set: { isActive: false } });
  res.json({ success: true, data: { message: 'Room deactivated safely' } });
}

export async function deactivateBed(req, res) {
  const bed = await ownedBed(req.valid.params.bedId, req.user._id);
  const occupied = await Booking.exists({ bedId: bed._id, status: { $in: ['approved', 'confirmed'] } });
  if (occupied) throw new ApiError(400, 'A bed with rental history cannot be deactivated');
  bed.isActive = false;
  await bed.save();
  res.json({ success: true, data: { message: 'Bed deactivated safely' } });
}
