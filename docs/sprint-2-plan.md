# Sprint 2: Property, Hostel, Rent, and Contractor Workflows

## Source and goal

Sprint 2 follows sections 4.5.1 through 4.5.8 in the FYP product documentation linked from `D:\FYP\Link to documentation (Sprint 2).docx`. The sprint goal is to deliver the core listing, discovery, enquiry, rent record, receipt, and contractor workflows selected as PB-05 through PB-18.

## Scope

| Product backlog | Delivered workflow |
| --- | --- |
| PB-05, PB-06 | Landlords create, edit, publish, and deactivate rental listings with location, rent, facilities, and uploaded photos. |
| PB-07, PB-08 | Signed-in users browse active listings and combine location, budget, property type, and facility filters. |
| PB-09 | Users send property enquiries; only the recipient can update enquiry status. |
| PB-10, PB-12 | Hostel managers create and edit hostels, rooms, beds, facility details, and bed availability. |
| PB-11 | Users find available hostel rooms and beds by city, budget, and facilities. |
| PB-13, PB-14 | Landlords create rent records, add rent charges, record externally received payments, and issue a linked digital receipt. |
| PB-15 | Tenants can only read rent records and receipts linked to their own account. |
| PB-16, PB-17 | Users browse contractor services and contractors maintain their profile, service categories, and portfolio photos. |
| PB-18 | Users send contractor enquiries; only the recipient can update enquiry status. |

## Architecture and data rules

- The browser calls versioned NestJS endpoints. The API validates inputs, applies role and ownership checks, and owns all Prisma access.
- Existing normalized tables are reused for properties, images, locations, amenities, hostels, rooms, beds, enquiries, rental agreements, rent charges, rent payments, contractor profiles, services, and portfolio items.
- A `receipts` table gives each receipt one unique payment relation. Rent payments remain user-entered records; Homezy does not move money.
- Database checks constrain positive rent, charge, and payment amounts; valid rent due days; valid room capacity; and exactly one target per enquiry and tenancy.
- Monetary input is decimal text and is persisted with PostgreSQL `DECIMAL(14,2)`. No monetary arithmetic uses JavaScript floating-point values.
- Uploaded listing and portfolio images are limited to JPEG, PNG, or WebP, checked by file type, limited to 5 MB each, and stored in the persistent local uploads volume. HTTPS image references remain accepted. Homezy does not assert that an image, listing, contractor, or submitted update is verified.
- Public signup cannot create administrators. Listing and record mutations require the appropriate landlord, hostel manager, or contractor role and enforce ownership in the API.

## API surface

All routes below require a Homezy session.

| Method and route | Purpose |
| --- | --- |
| `GET /api/v1/properties` | Browse and filter active listings; landlords also see their own archived listings. |
| `GET /api/v1/properties/:id` | Read an active listing. |
| `POST /api/v1/properties`, `PUT /api/v1/properties/:id`, `PATCH /api/v1/properties/:id/status` | Create, edit, activate, or deactivate an owned rental listing. |
| `POST /api/v1/properties/:id/enquiries` | Enquire about an active property. |
| `GET /api/v1/hostels`, `GET /api/v1/hostels/:id` | Discover hostel, room, bed, and availability data. |
| `POST /api/v1/hostels`, `PUT /api/v1/hostels/:id`, `POST /api/v1/hostels/:id/rooms` | Create and maintain an owned hostel and its rooms. |
| `PATCH /api/v1/hostel-beds/:id/availability` | Change availability on a bed in an owned hostel. |
| `POST /api/v1/hostels/:id/enquiries` | Ask a hostel manager about an active hostel. |
| `GET /api/v1/rent/agreements`, `POST /api/v1/rent/agreements` | Read rent records in the current landlord or tenant scope, or create a tenancy. |
| `POST /api/v1/rent/charges`, `POST /api/v1/rent/payments` | Add a charge, record a payment, and issue a receipt. |
| `GET /api/v1/contractor-categories`, `GET /api/v1/contractors` | Browse service categories and contractor profiles. |
| `POST /api/v1/media/images` | Upload one JPEG, PNG, or WebP image up to 5 MB for a listing, hostel, or contractor portfolio. |
| `GET /api/v1/contractors/me`, `PUT /api/v1/contractors/me` | Read or maintain the current contractor profile. |
| `POST /api/v1/contractors/:id/enquiries` | Contact a contractor. |
| `GET /api/v1/enquiries`, `PATCH /api/v1/enquiries/:id/status` | Read sent and received enquiries; recipients update their status. |

## Verification checklist

- [x] Database schema and additive migration define the Sprint 2 relations and constraints.
- [x] API DTO validation rejects unknown fields, invalid amounts, malformed dates, and invalid role operations.
- [x] Property and contractor enquiries are attached to exactly one target and a recipient.
- [x] Bed assignment is transactional and rejects a bed that is no longer available.
- [x] Rent payment recording rejects amounts beyond the remaining charge balance and creates a unique linked receipt.
- [x] Tenant rent queries are restricted to records linked to that tenant.
- [x] Workspace screens cover browsing, filters, listing and room management, availability, rent records, receipts, contractor profiles, and enquiries.
- [x] Apply the additive migration to the existing PostgreSQL volume and confirm API, web, and database health checks.
- [x] Exercise property filters, listing status and enquiries, hostel rooms and bed availability, contractor discovery, rent charges and receipts, tenant rent visibility, overpayment rejection, role rejection, and proxy configuration through the running API.
- [x] Verify image upload and static image serving with a valid PNG; reject a text file with HTTP 400.
- [x] Confirm contractor, enquiry, and rent API responses omit password hash fields.

## Explicit boundaries

Homezy does not offer land or plot sales, payment transfers, ownership certification, verification guarantees, or independently verified construction claims. Uploaded images are supplied by users and are not proof of a listing or contractor's authenticity.
