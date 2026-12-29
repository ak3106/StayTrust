import { z } from 'zod';
import { RATING_KEYS, STAY_STATUSES } from '../utils/constants.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const text = (max) => z.string().trim().min(1).max(max);
const email = z.string().trim().toLowerCase().pipe(z.email());
const money = z.number().int().min(0).max(1_000_000);
const list = z.array(text(80)).max(30);

// Every body is a strictObject: unknown keys (role, trustScore, landlordId...) are rejected.
export const idParam = z.object({ id: objectId });
export const stayIdParam = z.object({ stayId: objectId });
export const bookingIdParam = z.object({ bookingId: objectId });
export const propertyIdParam = z.object({ propertyId: objectId });
export const floorIdParam = z.object({ floorId: objectId });
export const roomIdParam = z.object({ roomId: objectId });
export const bedIdParam = z.object({ bedId: objectId });
const httpUrl = z.url({ protocol: /^https?$/ });

export const registerBody = z.strictObject({
  name: text(80),
  email,
  password: z.string().min(8).max(72), // bcrypt only reads 72 bytes
  role: z.enum(['tenant', 'landlord']),
  phone: z.string().trim().regex(/^\+?\d{10,13}$/, 'Phone must be 10-13 digits'),
  profilePicture: z.union([z.literal(''), httpUrl]).optional(),
});

export const loginBody = z.strictObject({ email, password: z.string().min(1).max(72) });

const imageList = z.array(httpUrl).max(12);
const coordinateShape = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) });

export const profileUpdateBody = z
  .strictObject({
    name: text(80).optional(),
    phone: z.string().trim().regex(/^\+?\d{10,13}$/, 'Phone must be 10-13 digits').optional(),
    bio: z.string().trim().max(300).optional(),
    profilePicture: z.union([z.literal(''), httpUrl]).optional(),
  })
  .refine((body) => Object.keys(body).length > 0, 'Provide at least one profile field to update');

export const changePasswordBody = z
  .strictObject({
    currentPassword: z.string().min(1).max(72),
    newPassword: z.string().min(8).max(72),
  })
  .refine((body) => body.currentPassword !== body.newPassword, {
    path: ['newPassword'],
    message: 'New password must be different from the current password',
  });

export const forgotPasswordBody = z.strictObject({ email });

export const resetPasswordBody = z.strictObject({
  token: z.string().trim().min(32).max(256),
  password: z.string().min(8).max(72),
});

export const demoSwitchBody = z.strictObject({ user: z.enum(['ramesh', 'kavita', 'aarav', 'neha']) });

const propertyFields = {
  title: text(120),
  description: z.string().trim().max(2000),
  address: z.string().trim().max(240),
  area: text(80),
  city: z.string().trim().min(1).max(80),
  locality: z.string().trim().max(80),
  coordinates: coordinateShape.optional(),
  rent: money,
  deposit: money,
  facilities: list,
  amenities: list,
  rules: list,
  propertyType: z.enum(['pg', 'hostel', 'independent_room', 'flat']),
  listingStatus: z.enum(['draft', 'published', 'inactive']),
  images: imageList,
  imageUrl: z.url({ protocol: /^https?$/ }),
};

export const createPropertyBody = z.strictObject({
  ...propertyFields,
  description: propertyFields.description.default(''),
  address: propertyFields.address.default(''),
  city: propertyFields.city.default('Indore'),
  locality: propertyFields.locality.default(''),
  facilities: list.default([]),
  amenities: list.default([]),
  rules: list.default([]),
  propertyType: propertyFields.propertyType.default('pg'),
  listingStatus: propertyFields.listingStatus.default('published'),
  images: imageList.default([]),
  imageUrl: propertyFields.imageUrl.optional(),
});

export const updatePropertyBody = z
  .strictObject({ ...propertyFields, isAvailable: z.boolean() })
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'Provide at least one field to update');

export const propertyQuery = z.object({
  area: text(80).optional(),
  city: text(80).optional(),
  locality: text(80).optional(),
  search: text(120).optional(),
  propertyType: z.enum(['pg', 'hostel', 'independent_room', 'flat']).optional(),
  sharingType: z.enum(['single', 'double', 'multiple']).optional(),
  minRent: z.coerce.number().min(0).optional(),
  maxRent: z.coerce.number().min(0).optional(),
  minTrustScore: z.coerce.number().min(0).max(5).optional(),
  availableOnly: z.enum(['true', 'false']).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'rating']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const createStayBody = z.strictObject({ propertyId: objectId, moveInDate: z.coerce.date() });

export const stayQuery = z.object({ status: z.enum(STAY_STATUSES).optional() });
export const bookingQuery = z.object({ status: z.enum(['pending', 'approved', 'rejected', 'cancelled', 'confirmed', 'completed', 'expired']).optional(), limit: z.coerce.number().int().min(1).max(100).default(50) });

/** Ratings shape depends on the authenticated user's role, never on client input. */
export const reviewBody = (req) =>
  z.strictObject({
    stayId: objectId,
    ratings: z.strictObject(
      Object.fromEntries(RATING_KEYS[req.user.role].map((k) => [k, z.number().int().min(1).max(5)]))
    ),
    comment: z.string().trim().max(240).optional(),
  });

export const reviewReportBody = z.strictObject({ reason: text(500) });

export const floorBody = z.strictObject({ name: text(60), floorNumber: z.number().int().min(0).max(200).optional() });
export const roomBody = z.strictObject({ floorId: objectId, roomNumber: text(30), sharingType: z.enum(['single', 'double', 'multiple']), maxCapacity: z.number().int().min(1).max(20), amenities: list.default([]) });
export const bedBody = z.strictObject({ roomId: objectId, bedNumber: text(30) });
export const bedUpdateBody = z.strictObject({ status: z.enum(['available', 'maintenance']), maintenanceNote: z.string().trim().max(300).optional(), isActive: z.boolean().optional() });

const dateRange = z.strictObject({ startDate: z.coerce.date(), endDate: z.coerce.date() }).refine((value) => value.endDate > value.startDate, { path: ['endDate'], message: 'End date must be after start date' });
export const bookingBody = z.strictObject({ propertyId: objectId, floorId: objectId, roomId: objectId, bedId: objectId, startDate: z.coerce.date(), endDate: z.coerce.date(), note: z.string().trim().max(500).optional() }).refine((value) => value.endDate > value.startDate, { path: ['endDate'], message: 'End date must be after start date' });
export const bookingDecisionBody = z.strictObject({ reason: z.string().trim().max(300).optional() });

export const inspectionBody = z.strictObject({ bookingId: objectId, type: z.enum(['move_in', 'move_out']), conditionSummary: z.string().trim().max(2000).default(''), images: imageList.default([]), items: z.array(z.object({ name: text(100), condition: z.string().trim().max(300).default(''), quantity: z.number().int().min(1).default(1) })).max(100).default([]), damages: z.array(text(200)).max(50).default([]), missingItems: z.array(text(200)).max(50).default([]) });
export const inspectionConfirmBody = z.strictObject({ disputed: z.boolean().default(false), disputeReason: z.string().trim().max(500).optional() });

export const depositBody = z.strictObject({ bookingId: objectId, paymentDate: z.coerce.date().optional(), paymentProofUrl: httpUrl.optional(), notes: z.string().trim().max(500).optional() });
export const depositUpdateBody = z.strictObject({ deductions: z.array(z.object({ amount: money, reason: text(300), status: z.enum(['proposed', 'accepted', 'disputed']).optional() })).max(20).optional(), amountReturned: money.optional(), refundStatus: z.enum(['not_started', 'pending', 'partially_returned', 'returned']).optional(), disputeStatus: z.enum(['none', 'open', 'resolved']).optional(), notes: z.string().trim().max(500).optional() }).refine((body) => Object.keys(body).length > 0, 'Provide at least one deposit update');

export const complaintBody = z.strictObject({ bookingId: objectId.optional(), propertyId: objectId, roomId: objectId.optional(), bedId: objectId.optional(), category: z.enum(['plumbing', 'electricity', 'internet', 'furniture', 'cleanliness', 'security', 'other']), description: text(2000), images: imageList.default([]), priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium') });
export const complaintUpdateBody = z.strictObject({ status: z.enum(['acknowledged', 'in_progress', 'resolved']), resolutionNotes: z.string().trim().max(1000).optional() });
export const complaintReopenBody = z.strictObject({ reopenReason: text(500) });

export const preferenceBody = z.strictObject({ sleepingSchedule: z.enum(['early', 'flexible', 'late']).default('flexible'), cleanliness: z.enum(['relaxed', 'balanced', 'strict']).default('balanced'), studyEnvironment: z.enum(['quiet', 'mixed', 'social']).default('quiet'), noise: z.enum(['low', 'moderate', 'comfortable']).default('low'), smoking: z.enum(['no', 'outside_only', 'yes']).default('no'), visibleToRoommates: z.boolean().default(false) });
