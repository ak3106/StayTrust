import mongoose from 'mongoose';

const roomSchema = new mongoose.Schema(
  {
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    floorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Floor', required: true, index: true },
    roomNumber: { type: String, required: true, trim: true, maxlength: 30 },
    sharingType: { type: String, enum: ['single', 'double', 'multiple'], default: 'single' },
    maxCapacity: { type: Number, required: true, min: 1, max: 20 },
    amenities: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
roomSchema.index({ floorId: 1, roomNumber: 1 }, { unique: true });
export default mongoose.model('Room', roomSchema);
