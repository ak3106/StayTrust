import mongoose from 'mongoose';

const propertySchema = new mongoose.Schema(
  {
    landlordId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    address: { type: String, trim: true, maxlength: 240, default: '' },
    area: { type: String, required: true, trim: true, maxlength: 80 },
    city: { type: String, trim: true, maxlength: 80, default: 'Indore' },
    locality: { type: String, trim: true, maxlength: 80, default: '' },
    coordinates: {
      lat: { type: Number, min: -90, max: 90 },
      lng: { type: Number, min: -180, max: 180 },
    },
    rent: { type: Number, required: true, min: 0 },
    deposit: { type: Number, required: true, min: 0 },
    facilities: { type: [String], default: [] },
    amenities: { type: [String], default: [] },
    rules: { type: [String], default: [] },
    propertyType: { type: String, enum: ['pg', 'hostel', 'independent_room', 'flat'], default: 'pg' },
    verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
    listingStatus: { type: String, enum: ['draft', 'published', 'inactive'], default: 'published' },
    images: { type: [String], default: [] },
    isAvailable: { type: Boolean, default: true },
    imageUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

propertySchema.index({ city: 1, locality: 1, propertyType: 1, listingStatus: 1 });

export default mongoose.model('Property', propertySchema);
