# Homezy Sprint 3 Delivery

Sprint 3 completes backlog stories PB-19 through PB-33 and integrates them with the Sprint 1 and Sprint 2 workflows. Homezy remains a React and Node.js application backed by PostgreSQL. It does not move money, certify ownership, or independently verify listings or construction records.

## Construction tracking

- A landlord can create a project, set its location and budget, select an existing contractor profile, and add ordered milestones.
- A project owner and assigned contractor can read the project, update milestone status, and record progress notes, attach uploaded photos, and record dated expenses.
- Project owners can change project status. Construction photos are stored in a private upload volume and served through an endpoint that checks project membership on every request.
- Progress notes, expenses, dates, and images are user submitted. The interface states that Homezy does not certify them.

## AI assisted discovery and answers

- Preferences rank active rental listings with a transparent weighted score and return the reasons for each match.
- Natural language search extracts a supported city, budget ceiling, property type, and recognized facilities, then queries active Homezy listings. The response includes extracted filters and explains when no results match.
- The assistant answers product scope questions from fixed Homezy facts and listing questions from current database rows. It returns source identifiers and explicitly reports when Homezy lacks enough data. It does not invent availability, claims, or recommendations.

## Notifications, reporting, and administration

- New enquiries, recorded rent payments, contractor progress updates, reviewed reports, and account status changes create in-app notifications.
- Users can read their own notifications and report one property, hostel, or contractor profile with a reason.
- Administrators can view reports and platform activity, move reports through review states, resolve reports by restricting the reported listing or contractor account, dismiss reports, search paginated accounts, and suspend or reactivate accounts.
- Admin accounts are never assigned by public registration. To bootstrap an administrator, set `ADMIN_EMAIL` and `ADMIN_INITIAL_PASSWORD` before the API's first startup. The password must have at least 14 characters. Once created, changing those variables does not replace the existing account password.

## API surface

| Area | Routes |
| --- | --- |
| Projects | `GET/POST /api/v1/construction/projects`, `GET /api/v1/construction/projects/:id`, `PATCH /api/v1/construction/projects/:id/status`, `PATCH /api/v1/construction/milestones/:id/status`, `POST /api/v1/construction/projects/:id/updates` |
| Project media | `POST /api/v1/media/private-images`, `GET /api/v1/construction/projects/:id/media/:filename` |
| Discovery | `POST /api/v1/discovery/recommendations`, `POST /api/v1/discovery/natural-search` |
| Assistant | `POST /api/v1/assistant/ask` |
| Reports | `POST /api/v1/reports`, `GET /api/v1/reports/mine` |
| Admin | `GET /api/v1/admin/reports`, `PATCH /api/v1/admin/reports/:id`, `GET /api/v1/admin/activity`, `GET /api/v1/admin/users`, `PATCH /api/v1/admin/users/:id/status` |
| Notifications | `GET /api/v1/notifications`, `PATCH /api/v1/notifications/read` |

## Database and security

The Sprint 3 migration adds a hostel foreign key to content reports and maintains an exactly-one-target database check across property, hostel, and contractor reports. Construction uses normalized project, milestone, update, media, and expense relations already present in the initial schema. Private progress files are separate from public listing uploads. Every project, report, notification, and administrative route enforces authenticated identity and role or ownership in the API.

## Deployment and verification

`docker compose up --build -d --wait` builds and starts PostgreSQL, applies migrations, and runs the React web client and Node.js API. The local URL is `http://localhost:8080`. The root `.env.example` documents local PostgreSQL and administrator bootstrap values. A Hostinger production deployment still depends on a plan that supports the Node.js API, PostgreSQL connectivity, persistent private uploads, HTTPS, and configured environment variables.

Verification commands are the package scripts: backend `npm run db:validate`, `npm run build`, `npm run lint`, and `npm test`; frontend `npm run build` and `npm run lint`. Manual checks cover the routes and role boundaries described above.

## Product backlog coverage

| Backlog range | Delivered areas |
| --- | --- |
| PB-01–04 | Registration, login, profile, and role-restricted account workspace |
| PB-05–09 | Rental listings, photos, filters, detail views, and enquiries |
| PB-10–12 | Hostels, rooms, beds, search, facilities, and user-submitted availability |
| PB-13–15 | Rent agreements, deposits, recorded payments, receipts, and tenant scoped views |
| PB-16–18 | Contractor profiles, services, portfolio, and enquiries |
| PB-19–21 | Projects, milestones, expenses, private progress media, and remote access |
| PB-22–25 | Transparent recommendations, natural language filters, grounded assistant, and explicit unavailable answers |
| PB-26–27 | In-app updates and user reports |
| PB-28–29 | Report moderation, account controls, and activity summary |
| PB-30–32 | Responsive accessible interface, server-side access controls, focused tests, and documentation |
| PB-33 | Docker deployment workflow and documented Hostinger compatibility requirements |
