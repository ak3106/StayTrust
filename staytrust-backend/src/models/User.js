import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false }, // never loaded by default
    role: { type: String, enum: ['tenant', 'landlord'], required: true, immutable: true },
    phone: { type: String, required: true },
    profilePicture: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, maxlength: 300, default: '' },
    passwordChangedAt: { type: Date, default: null },
    passwordVersion: { type: Number, default: 0, min: 0 },
    trustScore: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    badge: {
      type: String,
      default() {
        return this.role === 'landlord' ? 'New Host' : 'New Tenant';
      },
    },
  },
  { timestamps: true }
);

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.passwordChangedAt;
    delete ret.passwordVersion;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('User', userSchema);
