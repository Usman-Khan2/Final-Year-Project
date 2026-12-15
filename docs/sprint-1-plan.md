# Sprint 1 Development Plan — Homezy

## Sprint goal
Deliver a usable, secure account foundation: users can register and sign in, choose a supported role, manage their profile, and only reach actions allowed for that role. Build and run PostgreSQL locally in Docker so the application has a repeatable development database.

## Sprint 1 backlog scope
The documentation selects seven product backlog items (45 story points total):

| PB | Story | Points |
|---|---|---:|
| PB-01 | Register and log in | 5 |
| PB-02 | Select an account role: tenant, landlord, hostel manager, contractor, or admin | 5 |
| PB-03 | Manage profile and contact details | 3 |
| PB-04 | Restrict dashboards and actions by role | 8 |
| PB-30 | Responsive and accessible interface | 8 |
| PB-31 | Protect passwords and private data with authorization controls | 8 |
| PB-32 | Complete core workflow verification and project documentation | 8 |

PB-33 (deployment) is R1 in the workbook, but is not selected in the Sprint 1 meeting/backlog; keep it outside this sprint unless the team explicitly re-plans.

## Proposed build sequence

1. **Repository and app skeleton** — inspect/confirm the configured `main` branch, establish frontend/backend folder structure and scripts, add environment-variable examples, and document local setup. Keep secrets out of Git.
2. **Local database** — add Docker Compose for PostgreSQL with a named volume, health check, local-only port binding, and `.env.example`. Confirm the installed Docker engine before relying on it. Use migrations and seed only non-sensitive demo accounts/data.
3. **NestJS API foundation** — create modules for health, auth, users/profiles, and authorization; configure validation, consistent errors, configuration, and database access. Keep persistence behind services so the UI never accesses PostgreSQL directly.
4. **Data model and migrations** — start with `users` and `profiles` (or a single user table if the selected ORM favors it), a constrained role enum, timestamps, unique normalized email, password hash, and profile contact fields. Avoid collecting fields not required for the FYP.
5. **Authentication (PB-01, PB-31)** — implement registration, login, logout/session strategy, password hashing, input validation, and safe error responses. Pick one authentication approach before implementation and use secure cookie/session settings for the browser deployment model. Never return hashes or secrets.
6. **Role selection and authorization (PB-02, PB-04)** — persist an allow-listed role and enforce permissions on the server for every protected endpoint. UI route guards improve navigation but are not security controls. Define admin account provisioning so public registration cannot self-assign admin.
7. **Profile workflow (PB-03)** — provide authenticated profile read/update endpoints, ownership checks, validation, and clear handling of optional contact fields.
8. **React auth and profile screens (PB-30)** — implement the supplied registration, login, and edit-profile references; add role-aware navigation/dashboard placeholders, responsive layouts, keyboard access, labels, validation feedback, and status text that does not depend on color alone.
9. **Integration and closeout (PB-32)** — exercise successful and rejected flows manually, inspect authorization boundaries, update setup/API/data model documentation, capture known limitations, and review the sprint against acceptance criteria.

## Sprint acceptance checklist

- A new user can register with valid data; duplicate/invalid data is rejected clearly.
- A registered user can authenticate and end the session; private pages/API calls require authentication.
- Only the supported roles can be selected, and admin cannot be granted through ordinary public role selection.
- A user can read and update only their own profile; server-side authorization rejects cross-user access.
- Role-restricted endpoints reject unauthorized roles even when called directly, outside the UI.
- Passwords are stored only as hashes; responses and logs do not expose credentials or tokens.
- Auth, role selection, and profile flows work at mobile and desktop widths with labelled, keyboard-operable controls.
- PostgreSQL starts using the documented Docker workflow and data survives container restarts via its named volume.
- Repository documentation explains prerequisites, environment setup, migrations/seeding, and how to run each app.

## Proposed technical direction

- Frontend: React, matching the approved project documentation and supplied visual references.
- API: NestJS, following the team's requested backend direction; this is a deliberate refinement of the proposal's Express API wording because NestJS is built on the Node.js ecosystem and can expose the planned REST API.
- Database: PostgreSQL in Docker for local development; use migrations and a least-privilege app database user.
- Configuration: checked-in `.env.example`, ignored local `.env`, no committed credentials.
- Storage: local database volume for development; no external media, email, AI API, or production deployment dependency in this sprint.

## Decisions to confirm during implementation

- ORM and migration tooling (Prisma or TypeORM).
- Browser authentication model (server session or short-lived access tokens with refresh strategy).
- Monorepo layout versus separate frontend/backend folders, based on the existing repository state.
- Exact role dashboard differences and which profile fields each role needs.

## Risks and scope controls

- Treating client-side role checks as authorization would expose protected operations; every permission must be enforced in the API.
- Public self-selection of `admin` would create privilege escalation; provision administrators out of band for the prototype.
- The sprint backlog lists PB-30 and PB-31 as eight points each and PB-32 as eight points; keep the work bounded to account/security foundation and avoid pulling in listing, rent, contractor, construction, or AI features.
- Hostinger compatibility and production deployment are unresolved; local Docker development does not settle those deployment decisions.
