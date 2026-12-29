import User from '../models/User.js';
import Review from '../models/Review.js';
import { ApiError } from '../utils/ApiError.js';
import { categoryAverages } from '../utils/trustScore.js';
import { PUBLIC_USER_FIELDS, publicUser, publicReview } from '../utils/serializers.js';
import Property from '../models/Property.js';
import RentalRecord from '../models/RentalRecord.js';
import Stay from '../models/Stay.js';

export async function getProfile(req, res) {
  const user = await User.findById(req.valid.params.id).select(PUBLIC_USER_FIELDS).lean();
  if (!user) throw new ApiError(404, 'User not found');

  const reviews = await Review.find({ targetId: user._id, isPublished: true })
    .sort({ createdAt: -1 })
    .populate('authorId', 'name role')
    .lean();

  const [properties, rentalRecords, legacyCompleted] = await Promise.all([
    user.role === 'landlord' ? Property.find({ landlordId: user._id, listingStatus: { $ne: 'inactive' } }).select('title city locality propertyType verificationStatus images imageUrl').lean() : [],
    RentalRecord.find({ $or: [{ tenantId: user._id }, { landlordId: user._id }] }).select('propertyId startDate endDate moveOutDate status monthlyRent').populate('propertyId', 'title city locality').sort({ startDate: -1 }).limit(20).lean(),
    Stay.countDocuments({ $or: [{ tenantId: user._id }, { landlordId: user._id }], status: 'completed' }),
  ]);
  const completedRentalCount = rentalRecords.filter((item) => item.status === 'completed').length + (rentalRecords.length ? 0 : legacyCompleted);

  res.json({
    success: true,
    data: {
      profile: publicUser(user),
      categoryAverages: categoryAverages(user.role, reviews),
      reviews: reviews.map(publicReview),
      passport: {
        completedRentalCount,
        verifiedReviewCount: reviews.length,
        hasSufficientHistory: reviews.length > 0,
        historyMessage: reviews.length ? 'Based on verified rental reviews' : 'Insufficient rental history for a trust score',
        managedProperties: user.role === 'landlord' ? properties : undefined,
        rentalHistory: rentalRecords.map((item) => ({ property: item.propertyId, startDate: item.startDate, endDate: item.endDate, moveOutDate: item.moveOutDate, status: item.status })),
      },
    },
  });
}
