export const STAY_STATUSES = ['requested', 'active', 'completion_pending', 'completed', 'cancelled'];

// Non-terminal states. These also unlock contact details between the two participants.
export const OPEN_STATUSES = ['requested', 'active', 'completion_pending'];

// Keyed by the AUTHOR's role.
export const RATING_KEYS = {
  tenant: ['depositFairness', 'maintenance', 'behavior', 'valueForMoney'],
  landlord: ['rentTimeliness', 'cleanliness', 'ruleCompliance', 'communication'],
};
