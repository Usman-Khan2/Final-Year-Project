# Homezy Design and Architecture

## Product direction
Homezy gives tenants, students, landlords, hostel managers, contractors, property owners, overseas Pakistanis, and administrators one responsive place for property-related discovery and records. User-submitted listings and progress reports remain clearly identified as unverified. The platform records rent payments but does not transfer money. Buying and selling land or plots is outside scope.

## Sprint 1 interface references
The images in `docs/figma/sprint-1-document-prototypes/` were extracted from the documentation's Figma UI/UX section. Registration, login, edit profile, and role dashboards are Sprint 1 references. Remaining screens support later feature planning. Preserve the reference screens' content hierarchy and interaction purpose while making the implementation responsive, accessible, and consistent with HeroUI.

## Sprint 2 interface and workflow direction

The workspace provides responsive navigation for rental discovery, hostel and bed availability, rent records, contractor profiles, and enquiries. Management forms appear for their corresponding account role. Listing discovery stays available to signed-in users, while the API remains responsible for role and record ownership enforcement. Use clear rent and availability labels, explicit enquiry states, and receipt identifiers. Identify user submitted property and portfolio imagery as user supplied; do not present it as verified.

## Sprint 3 interface and workflow direction

Construction projects show milestones, dated progress notes, user submitted photos, and recorded expenses. Project access is limited to the owner and assigned contractor. Preference results show their match reasons, while natural language discovery identifies extracted filters and the assistant links answers to current Homezy records. Notifications show a clear read state. Reporting forms and administration actions state the review outcome and access restrictions. Progress information is not independently certified by Homezy.

## Visual system
- Framework: React and TypeScript.
- Component system: HeroUI v3.
- Styling: Tailwind CSS v4, with shared semantic CSS variables for color and spacing.
- Direction: calm, trustworthy property marketplace; pale blue canvas, bright blue primary actions, dark navy text, restrained amber for notices, rounded cards, clear section spacing, and realistic local sample data.
- Layout: desktop-first dashboard shell that collapses to a mobile navigation pattern; auth pages use a focused centered layout with clear branding and a secondary visual panel where width allows.
- Accessibility: semantic landmarks and heading order, labels attached to controls, visible focus rings, keyboard-operable menus, descriptive validation, sufficient contrast, and status text/icons in addition to color.
- Images: use the supplied prototype assets as implementation references. User uploads are stored locally for this development stack and remain user supplied; do not present generated imagery, demo listings, or uploaded media as verified inventory.

## Application architecture
The repository is organized as a small monorepo with `frontend` and `backend` applications. The React client calls versioned REST endpoints in NestJS. NestJS modules own the HTTP boundary, DTO validation, authentication, authorization, business services, and persistence. PostgreSQL is the source of truth. Database access is never exposed to the browser.

## Normalized account and authorization model
- `roles` stores the allow-listed role identities.
- `permissions` stores named capabilities.
- `role_permissions` is the many-to-many relation between roles and capabilities.
- `users` stores identity, normalized unique email, password hash, role foreign key, lifecycle state, and timestamps.
- `profiles` stores optional contact/display details in a one-to-one relation with users.
- `sessions` stores hashed opaque session tokens with expiry/revocation metadata when cookie sessions are selected.

This keeps credentials separate from profile data, prevents duplicated role names, and gives each user one role as required by the current backlog. Admin assignment is controlled outside public signup. Foreign keys, uniqueness, check constraints, and indexes enforce invariants in PostgreSQL as well as the API.

## Normalized product domains
The Prisma schema keeps independent entities for property listings and images; hostels, rooms, beds, and media; enquiries; rental agreements, rent charges, and recorded rent payments; contractor profiles, categorized services, service areas, and portfolio media; construction projects, milestones, progress updates, media, and expenses; reviews; content reports; and notifications. Amenities, service categories, roles, and permissions use lookup tables. Genuine many-to-many relations use explicit junction tables. Optional polymorphic targets use foreign keys plus database checks to require exactly one target.

Rent, deposits, and project expenses use exact decimal values with currency codes. A recorded payment is a record only and never triggers a money transfer. User-submitted updates retain author and timestamp metadata. Database constraints validate monetary ranges, location coordinates, review ratings, agreement targets, and due-day ranges.

## Data and media
PostgreSQL runs from the root `docker-compose.yml` with persistent named storage. Uploaded image files use the persistent `homezy_uploads` volume, while image metadata and ownership relations remain in PostgreSQL.

## Security and privacy
Use server-side DTO validation, password hashing, secure HTTP-only same-site cookies for browser sessions, CSRF protection where needed, rate limits for authentication endpoints, role and ownership checks at the API, and generic authentication errors. Never treat a hidden button as authorization. Keep logs free of credentials and personal content. Seed only synthetic test accounts and data.
