import mongoose from 'mongoose';

const roommatePreferenceSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    sleepingSchedule: { type: String, enum: ['early', 'flexible', 'late'], default: 'flexible' },
    cleanliness: { type: String, enum: ['relaxed', 'balanced', 'strict'], default: 'balanced' },
    studyEnvironment: { type: String, enum: ['quiet', 'mixed', 'social'], default: 'quiet' },
    noise: { type: String, enum: ['low', 'moderate', 'comfortable'], default: 'low' },
    smoking: { type: String, enum: ['no', 'outside_only', 'yes'], default: 'no' },
    visibleToRoommates: { type: Boolean, default: false },
  },
  { timestamps: true }
);
export default mongoose.model('RoommatePreference', roommatePreferenceSchema);
