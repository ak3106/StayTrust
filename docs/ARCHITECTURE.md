# StayTrust architecture notes

## Collections

`User` owns the role and public reputation. `Property` belongs to a landlord and contains listing/location metadata. `Floor → Room → Bed` is the live accommodation hierarchy. `Booking` owns a date range and a selected bed. `RentalRecord` is the immutable relationship created on confirmation. `Inspection`, `Deposit` and `Complaint` reference the booking/rental relationship. `Review` references the legacy `Stay` record used by the current UI and enforces one review per participant. `Notification`, `Favourite` and `RoommatePreference` support the user experience.

## Concurrency and authorization

Approval and confirmation run inside MongoDB transactions. Approval checks for overlapping protected bookings and atomically claims a reservable bed; confirmation atomically changes `reserved → occupied`. Ownership helpers resolve the property through the hierarchy, so a landlord cannot mutate another landlord's inventory. Public serializers use allow-lists.

## Important test cases

- Unauthorized tenant access to landlord inventory returns 403.
- A second approved booking for the same bed and overlapping dates returns 409.
- A pending booking does not occupy the bed.
- An occupied or reserved bed cannot be deactivated or placed in maintenance.
- A completed rental can submit exactly one review per party.
- A lone review is not public before the configured deadline.
- Public property/profile responses contain no phone, email, password hash, WhatsApp link or payment proof.
- Maintenance can move `submitted → acknowledged → in_progress → resolved`; tenants can reopen with a reason.
- Inspection confirmation requires both tenant and landlord confirmations unless disputed.
