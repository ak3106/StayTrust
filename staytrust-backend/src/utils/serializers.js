// Allow-list serializers: a field is private unless it is named here.
import { OPEN_STATUSES } from './constants.js';
import { isParticipant } from './stayWorkflow.js';

export const PUBLIC_USER_FIELDS = 'name role trustScore reviewCount badge profilePicture bio';

export const publicUser = ({ _id, name, role, trustScore, reviewCount, badge, profilePicture, bio }) => ({
  _id,
  name,
  role,
  trustScore: reviewCount > 0 ? trustScore : null,
  reviewCount,
  badge,
  profilePicture,
  bio,
});

const contactOf = (user) => {
  const digits = user.phone.replace(/\D/g, '');
  return {
    name: user.name,
    phone: user.phone,
    whatsapp: `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`,
  };
};

/** `stay` must have propertyId, tenantId and landlordId populated. */
export function serializeStay(stay, viewerId, reviewStatus) {
  const { tenantId: tenant, landlordId: landlord, propertyId: property } = stay;
  const ids = { tenantId: tenant._id, landlordId: landlord._id };

  const out = {
    _id: stay._id,
    status: stay.status,
    moveInDate: stay.moveInDate,
    moveOutRequestedBy: stay.moveOutRequestedBy,
    completedAt: stay.completedAt,
    createdAt: stay.createdAt,
    property: property && {
      _id: property._id, title: property.title, area: property.area,
      rent: property.rent, deposit: property.deposit, imageUrl: property.imageUrl,
    },
    tenant: publicUser(tenant),
    landlord: publicUser(landlord),
    reviewStatus,
  };

  // CONTACT UNLOCK: open stay AND participant. The viewer receives the counterparty's contact.
  if (OPEN_STATUSES.includes(stay.status) && isParticipant(ids, viewerId)) {
    out.contactInfo = contactOf(String(tenant._id) === String(viewerId) ? landlord : tenant);
  }
  return out;
}

export const serializeReview = (r) => ({
  _id: r._id, stayId: r.stayId, authorId: r.authorId, targetId: r.targetId,
  authorRole: r.authorRole, ratings: r.ratings, comment: r.comment,
  isPublished: r.isPublished, createdAt: r.createdAt,
});

/** Public view of a published review (authorId populated with name and role). */
export const publicReview = (r) => ({
  _id: r._id,
  author: r.authorId && { _id: r.authorId._id, name: r.authorId.name, role: r.authorId.role },
  ratings: r.ratings,
  comment: r.comment,
  createdAt: r.createdAt,
});
