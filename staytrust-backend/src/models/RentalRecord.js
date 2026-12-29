import mongoose from 'mongoose';

const rentalRecordSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    landlordId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    bedId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bed', required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    moveOutDate: { type: Date, default: null },
    status: { type: String, enum: ['active', 'completed'], default: 'active' },
    monthlyRent: { type: Number, required: true, min: 0 },
    depositAmount: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);
export default mongoose.model('RentalRecord', rentalRecordSchema);
