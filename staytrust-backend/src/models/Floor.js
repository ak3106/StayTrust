import mongoose from 'mongoose';

const floorSchema = new mongoose.Schema(
  {
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    floorNumber: { type: Number, min: 0, max: 200, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
floorSchema.index({ propertyId: 1, name: 1 }, { unique: true });
export default mongoose.model('Floor', floorSchema);
