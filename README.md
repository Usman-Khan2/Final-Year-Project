# Homezy

Homezy is the UMT final-year project for rental and hostel discovery, rent records, contractor discovery, construction updates, and AI-assisted discovery. It does not transfer money, sell land or plots, certify ownership, or independently verify user-submitted listings and progress.

## Apps

- `frontend`: React, TypeScript, Vite, HeroUI v3, and Tailwind CSS v4.
- `backend`: NestJS REST API with Prisma and PostgreSQL.
- `backend/prisma/schema.prisma`: normalized relational model for accounts and the planned product domains.
- `docker-compose.yml`: PostgreSQL, migration, NestJS API, and Nginx-served frontend services.
- `docs/figma/sprint-1-document-prototypes`: prototype images extracted from the FYP documentation.
- `docs/sprint-1-plan.md`: Sprint 1 backlog and delivery plan.
- `docs/sprint-2-plan.md`: Sprint 2 scope, API surface, data rules, and verification status for PB-05 through PB-18.
- `docs/sprint-3-plan.md`: Sprint 3 delivery and full PB-01 through PB-33 coverage.
- `docs/product-backlog-status.xlsx`: updated copy of the complete backlog with PB-01 through PB-33 marked done and assigned to Sprints 1–3.
- `AGENTS.md` and `DESIGN.md`: project implementation and design rules.

## Run with Docker

Install Docker Desktop and start its Linux or Hyper-V engine. Copy `.env.example` to `.env` and set a strong local `POSTGRES_PASSWORD`. Keep `.env` local; it is ignored by Git. Start the complete stack from the repository root:

```powershell
docker compose up --build -d --wait
```

Open the application at `http://localhost:8080`. The frontend routes `/api` requests to the API container. PostgreSQL is available on `localhost:5432` for local database tools, and its named volume persists across container restarts. The migration service applies Prisma migrations before the API starts.

Stop the stack with `docker compose down`. The named database volume remains intact. Use `docker compose down -v` only when you intend to delete all local database data.

## Run apps directly for development

Copy `backend/.env.example` to `backend/.env` and set its `DATABASE_URL` password to match the root `.env`. Start PostgreSQL with `docker compose up -d postgres`, then in one terminal:

```powershell
cd backend
npm install
npm run db:deploy
npm run start:dev
```

In a second terminal, start the Vite frontend:

```powershell
cd frontend
npm install
npm run dev
```

Vite proxies `/api` requests to `http://localhost:3000`. The application creates role and permission lookup rows at API startup. Public signup cannot assign the administrator role.

## Current application workflows

- Responsive account registration with tenant, landlord, hostel manager, and contractor roles.
- Login and sign out using opaque, revocable, HTTP-only session cookies.
- Profile view and updates scoped to the authenticated account.
- Responsive workspace for rental property discovery and management, hostel and bed availability, rent records and receipts, contractor discovery and profiles, and enquiries.
- Role and ownership checks for landlord, hostel manager, contractor, and tenant workflows.
- Authenticated photo uploads for properties, hostels, and contractor portfolios. Docker stores files in the persistent `homezy_uploads` volume.
- Construction projects, ordered milestones, role-scoped progress notes, private project media, and expense records.
- Transparent preference ranking, database-backed natural language search, and a grounded assistant with source IDs and explicit unavailable responses.
- In-app notifications for enquiries, recorded payments, construction updates, report reviews, and account status changes.
- User reporting for property, hostel, and contractor content, with administrator moderation, account controls, and platform activity summaries.
- Controlled one-time administrator bootstrap through local environment variables; public signup cannot grant admin access.

See `docs/sprint-2-plan.md` and `docs/sprint-3-plan.md` for API routes and workflow details. Uploaded or HTTPS linked images are supplied by users; Homezy does not independently verify their content.
