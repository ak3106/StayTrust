import mongoose from 'mongoose';

const bedSchema = new mongoose.Schema(
  {
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
    bedNumber: { type: String, required: true, trim: true, maxlength: 30 },
    status: { type: String, enum: ['available', 'pending', 'occupied', 'maintenance', 'reserved'], default: 'available' },
    isActive: { type: Boolean, default: true },
    maintenanceNote: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { timestamps: true }
);
bedSchema.index({ roomId: 1, bedNumber: 1 }, { unique: true });
export default mongoose.model('Bed', bedSchema);
