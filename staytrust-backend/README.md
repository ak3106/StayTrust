# StayTrust API

StayTrust is a two-sided rental trust platform. This service owns authentication, role authorization, property discovery, bed-level inventory, date-range booking, rental records, blind reviews, inspections, deposits, maintenance, notifications, favourites and roommate preferences.

## Run locally

Requirements: Node 20.19+ and MongoDB Atlas or a local MongoDB replica set. Transactions protect bed claims, booking confirmation and blind review publication, so a standalone local MongoDB is intentionally rejected.

```bash
npm install
Copy-Item .env.example .env
docker compose up -d
npm run seed
npm run dev
npm test
```

Start the client in a second terminal:

```bash
cd ../frontend
npm install
Copy-Item .env.example .env
npm run dev
```

`npm run seed` is a deliberate, non-production database reset. All four demo accounts use `Demo@1234`: `ramesh` and `kavita` are landlords; `aarav` and `neha` are tenants. The seed includes floors, rooms, beds, a live legacy stay and a hidden double-blind review.

## Domain rules

- Only `tenant` and `landlord` roles exist. Every sensitive route checks the role and ownership on the server.
- Availability is derived from active beds and overlapping `approved`/`confirmed` bookings. A submitted request is `pending`, not occupied.
- Approving a booking reserves the bed. Tenant confirmation occupies it. Cancellation or completion returns it to `available` unless it is placed in maintenance.
- Floors, rooms and beds are deactivated rather than deleted when rental history exists.
- A completed rental creates a Rental Passport relationship, an inspection/deposit trail and a review opportunity.
- Reviews are private until both parties submit. A lone review publishes after `REVIEW_RELEASE_DAYS` (default 14), and the missing side is represented by the review state rather than a fake score.
- Public profiles show only allowed reputation data. Phone, email, private addresses, proofs and identity documents are never serialized publicly.
- Image fields currently accept validated HTTPS URLs. This keeps the project storage-neutral; S3/Cloudinary can be connected later without changing the domain models.

## API quick reference

All responses use `{ success: true, data }` or `{ success: false, message, errors? }`. Send `Authorization: Bearer <token>` on protected routes.

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `/login`, `/forgot-password`, `/reset-password`; `GET /api/auth/me`; profile/password PATCH routes |
| Dashboard | `GET /api/dashboard` |
| Discovery | `GET /api/properties` with `search`, `city`, `locality`, `minRent`, `maxRent`, `propertyType`, `sharingType`, `availableOnly`, `sort`, `page`, `limit`; `GET /api/properties/:id` |
| Property management | `POST/PATCH /api/properties`; inventory under `/api/inventory/properties/:propertyId/*` and `/api/inventory/{beds,rooms,floors}` |
| Bookings | `POST /api/bookings`; `GET /api/bookings/my`; approve, reject, confirm, cancel and complete PATCH actions |
| Legacy stay compatibility | `/api/stays` retains the original request/move-out workflow and powers the existing double-blind review page |
| Reviews | `POST /api/reviews`, `GET /api/reviews/stay/:stayId`, `POST /api/reviews/:id/report` |
| Rental operations | `/api/rentals/inspections`, `/deposits`, `/complaints`, `/notifications`, `/favourites`, `/preferences` |
| Passport | `GET /api/users/:id/profile` returns public profile, category averages, published reviews and permitted passport history |

## Presentation workflow

1. Run the backend and frontend, then seed the demo database.
2. Sign in as `ramesh` to show the landlord dashboard, add/manage inventory and approve bookings.
3. Sign in as `aarav` or `neha` to browse, filter, save a property and request a specific bed/date range.
4. Confirm the approved booking as the tenant; the bed becomes occupied and a deposit/rental record is created.
5. Use Maintenance, Inspections and Deposits from the dashboard navigation.
6. Complete the rental and use the existing Review flow to demonstrate double-blind publication and Rental Passport updates.
