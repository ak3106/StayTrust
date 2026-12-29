import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema({ name: { type: String, required: true, trim: true, maxlength: 100 }, condition: { type: String, trim: true, maxlength: 300 }, quantity: { type: Number, min: 1, default: 1 } }, { _id: false });
const inspectionSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    rentalRecordId: { type: mongoose.Schema.Types.ObjectId, ref: 'RentalRecord', default: null },
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    landlordId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['move_in', 'move_out'], required: true },
    conditionSummary: { type: String, trim: true, maxlength: 2000, default: '' },
    images: { type: [String], default: [] },
    items: { type: [itemSchema], default: [] },
    damages: { type: [String], default: [] },
    missingItems: { type: [String], default: [] },
    confirmations: { tenant: { type: Boolean, default: false }, landlord: { type: Boolean, default: false } },
    disputed: { type: Boolean, default: false },
    disputeReason: { type: String, trim: true, maxlength: 500, default: '' },
    confirmedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);
inspectionSchema.index({ bookingId: 1, type: 1 }, { unique: true });
export default mongoose.model('Inspection', inspectionSchema);
