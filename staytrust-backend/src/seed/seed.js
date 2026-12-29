// Resets the database with demo data. DESTRUCTIVE: wipes users, properties, stays and reviews.
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Property from '../models/Property.js';
import Stay from '../models/Stay.js';
import Review from '../models/Review.js';
import Floor from '../models/Floor.js';
import Room from '../models/Room.js';
import Bed from '../models/Bed.js';
import Booking from '../models/Booking.js';
import RentalRecord from '../models/RentalRecord.js';
import Deposit from '../models/Deposit.js';
import Inspection from '../models/Inspection.js';
import Complaint from '../models/Complaint.js';
import Notification from '../models/Notification.js';
import Favourite from '../models/Favourite.js';
import RoommatePreference from '../models/RoommatePreference.js';
import { DEMO_USERS, DEMO_PASSWORD } from './demoUsers.js';

const daysAgo = (n) => new Date(Date.now() - n * 86_400_000);
const image = (slug) => `https://picsum.photos/seed/${slug}/800/500`;

async function seed() {
  if (process.env.NODE_ENV === 'production') throw new Error('Refusing to seed in production');
  await connectDB();
  await Promise.all([User, Property, Stay, Review, Floor, Room, Bed, Booking, RentalRecord, Deposit, Inspection, Complaint, Notification, Favourite, RoommatePreference].map((m) => m.deleteMany({})));

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const users = {};
  for (const [key, data] of Object.entries(DEMO_USERS)) {
    users[key] = await User.create({ ...data, passwordHash });
  }
  const { ramesh, kavita, aarav, neha } = users;

  const [bhawarkua, vijayNagar, lig, sapna] = await Property.create([
    {
      landlordId: ramesh._id, title: 'Verma Boys PG near Coaching Hub', area: 'Bhawarkua',
      rent: 6500, deposit: 6500, facilities: ['WiFi', 'Meals', 'RO Water', 'Study Table'],
      rules: ['Gate closes 10:30 PM', 'No smoking'], imageUrl: image('bhawarkua'),
      isAvailable: false, // occupied by the active stay
    },
    {
      landlordId: ramesh._id, title: 'Verma Residency Single Rooms', area: 'Vijay Nagar',
      rent: 8500, deposit: 10000, facilities: ['WiFi', 'AC', 'Laundry', 'Parking'],
      rules: ['No loud music after 11 PM'], imageUrl: image('vijaynagar'),
    },
    {
      landlordId: kavita._id, title: 'Joshi Girls PG', area: 'LIG',
      rent: 7000, deposit: 7000, facilities: ['WiFi', 'Meals', 'CCTV', 'Geyser'],
      rules: ['Girls only', 'Visitors till 7 PM'], imageUrl: image('lig'),
    },
    {
      landlordId: kavita._id, title: 'Joshi Student Stay', area: 'Sapna Sangeeta',
      rent: 6000, deposit: 5000, facilities: ['WiFi', 'RO Water', 'Cupboard'],
      rules: ['Maintain cleanliness'], imageUrl: image('sapna'),
    },
  ]);

  const inventory = [
    [bhawarkua, 'Ground floor', [['101', 'double', 2, ['A', 'B']]]],
    [vijayNagar, 'First floor', [['201', 'single', 1, ['A']], ['202', 'double', 2, ['A', 'B']]]],
    [lig, 'Second floor', [['301', 'multiple', 3, ['A', 'B', 'C']]]],
    [sapna, 'Ground floor', [['101', 'double', 2, ['A', 'B']]]],
  ];
  for (const [property, floorName, roomData] of inventory) {
    const floor = await Floor.create({ propertyId: property._id, name: floorName, floorNumber: 0 });
    for (const [roomNumber, sharingType, maxCapacity, bedNumbers] of roomData) {
      const room = await Room.create({ propertyId: property._id, floorId: floor._id, roomNumber, sharingType, maxCapacity });
      await Bed.create(bedNumbers.map((bedNumber) => ({ propertyId: property._id, roomId: room._id, bedNumber, status: property === bhawarkua && bedNumber === 'A' ? 'occupied' : 'available' })));
    }
  }

  const stay = (property, tenant, extra) => ({
    propertyId: property._id, tenantId: tenant._id, landlordId: property.landlordId, ...extra,
  });
  const [active, requested, completed] = await Stay.create([
    stay(bhawarkua, aarav, { status: 'active', moveInDate: daysAgo(45) }),
    stay(vijayNagar, neha, { status: 'requested', moveInDate: daysAgo(-10) }),
    stay(sapna, neha, { status: 'completed', moveInDate: daysAgo(200), completedAt: daysAgo(5) }),
  ]);

  // Kavita has already reviewed Neha. It stays hidden until Neha submits hers.
  await Review.create({
    stayId: completed._id, authorId: kavita._id, targetId: neha._id, authorRole: 'landlord',
    ratings: { rentTimeliness: 5, cleanliness: 4, ruleCompliance: 5, communication: 5 },
    comment: 'Paid on time and kept the room tidy.',
  });

  console.log(`Seeded. Password for all demo users: ${DEMO_PASSWORD}`);
  console.table(Object.fromEntries(Object.entries(DEMO_USERS).map(([k, u]) => [k, { email: u.email, role: u.role }])));
  console.log({ activeStay: String(active._id), requestedStay: String(requested._id), completedStay: String(completed._id) });
}

seed()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
