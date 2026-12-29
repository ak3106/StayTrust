import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    landlordId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    floorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Floor', required: true },
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
    bedId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bed', required: true, index: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    rentAmount: { type: Number, required: true, min: 0 },
    depositAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'cancelled', 'confirmed', 'completed', 'expired'], default: 'pending', index: true },
    note: { type: String, trim: true, maxlength: 500, default: '' },
    rejectionReason: { type: String, trim: true, maxlength: 300, default: '' },
    approvedAt: { type: Date, default: null },
    confirmedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);
bookingSchema.index({ bedId: 1, startDate: 1, endDate: 1, status: 1 });
bookingSchema.index({ tenantId: 1, status: 1, createdAt: -1 });
export default mongoose.model('Booking', bookingSchema);
