import Property from '../models/Property.js';
import Floor from '../models/Floor.js';
import Room from '../models/Room.js';
import Bed from '../models/Bed.js';
import Booking from '../models/Booking.js';
import Complaint from '../models/Complaint.js';
import RentalRecord from '../models/RentalRecord.js';
import Review from '../models/Review.js';
import Stay from '../models/Stay.js';
import { availabilitySummary } from '../utils/availability.js';

export async function dashboard(req, res) {
  const id = req.user._id;
  if (req.user.role === 'landlord') {
    const propertyIds = await Property.find({ landlordId: id }).distinct('_id');
    const [floors, rooms, beds, bookings, complaints, activeTenants, reviews] = await Promise.all([
      Floor.countDocuments({ propertyId: { $in: propertyIds }, isActive: true }),
      Room.countDocuments({ propertyId: { $in: propertyIds }, isActive: true }),
      Bed.find({ propertyId: { $in: propertyIds }, isActive: true }).select('status').lean(),
      Booking.find({ landlordId: id }).sort({ createdAt: -1 }).limit(8).populate('tenantId', 'name profilePicture').populate('propertyId', 'title').lean(),
      Complaint.find({ landlordId: id, status: { $nin: ['resolved'] } }).sort({ createdAt: -1 }).limit(8).populate('propertyId', 'title').lean(),
      RentalRecord.countDocuments({ landlordId: id, status: 'active' }),
      Review.find({ targetId: id, isPublished: true }).sort({ createdAt: -1 }).limit(5).populate('authorId', 'name role').lean(),
    ]);
    return res.json({ success: true, data: { role: 'landlord', stats: { totalProperties: propertyIds.length, totalFloors: floors, totalRooms: rooms, totalBeds: beds.length, availableBeds: beds.filter((bed) => bed.status === 'available').length, occupiedBeds: beds.filter((bed) => bed.status === 'occupied').length, pendingBookingRequests: await Booking.countDocuments({ landlordId: id, status: 'pending' }), activeTenants, openComplaints: complaints.length }, recentBookings: bookings, recentComplaints: complaints, recentReviews: reviews } });
  }
  const [bookings, rental, complaints, stays] = await Promise.all([
    Booking.find({ tenantId: id }).sort({ createdAt: -1 }).limit(8).populate('propertyId', 'title area rent deposit imageUrl').populate('landlordId', 'name role trustScore reviewCount badge profilePicture').lean(),
    RentalRecord.findOne({ tenantId: id, status: 'active' }).populate('propertyId', 'title area city rent deposit imageUrl').populate('landlordId', 'name role trustScore reviewCount badge profilePicture').lean(),
    Complaint.find({ tenantId: id }).sort({ createdAt: -1 }).limit(5).populate('propertyId', 'title').lean(),
    Stay.find({ tenantId: id }).sort({ createdAt: -1 }).limit(5).populate('propertyId', 'title area').lean(),
  ]);
  res.json({ success: true, data: { role: 'tenant', stats: { activeRental: rental ? 1 : 0, pendingBookings: bookings.filter((booking) => booking.status === 'pending').length, completedRentals: await RentalRecord.countDocuments({ tenantId: id, status: 'completed' }), openComplaints: complaints.filter((complaint) => complaint.status !== 'resolved').length }, activeRental: rental, recentBookings: bookings, recentComplaints: complaints, recentStays: stays } });
}
