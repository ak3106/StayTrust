import mongoose from 'mongoose';

const deductionSchema = new mongoose.Schema({ amount: { type: Number, required: true, min: 0 }, reason: { type: String, required: true, trim: true, maxlength: 300 }, status: { type: String, enum: ['proposed', 'accepted', 'disputed'], default: 'proposed' } }, { _id: true });
const depositSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    landlordId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    originalAmount: { type: Number, required: true, min: 0 },
    paymentDate: { type: Date, default: null },
    paymentProofUrl: { type: String, trim: true, default: '' },
    deductions: { type: [deductionSchema], default: [] },
    amountReturned: { type: Number, min: 0, default: 0 },
    pendingAmount: { type: Number, min: 0, default: 0 },
    refundStatus: { type: String, enum: ['not_started', 'pending', 'partially_returned', 'returned'], default: 'not_started' },
    disputeStatus: { type: String, enum: ['none', 'open', 'resolved'], default: 'none' },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
);
export default mongoose.model('Deposit', depositSchema);
