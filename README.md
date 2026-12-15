# Homezy

Homezy is the UMT final-year project for rental and hostel discovery, rent records, contractor discovery, construction updates, and AI-assisted discovery. It does not transfer money, sell land or plots, certify ownership, or independently verify user-submitted listings and progress.

## Apps

- `frontend`: React, TypeScript, Vite, HeroUI v3, and Tailwind CSS v4.
- `backend`: NestJS REST API with Prisma and PostgreSQL.
- `backend/prisma/schema.prisma`: normalized relational model for accounts and the planned product domains.
- `docker-compose.yml`: PostgreSQL development service. Compose is configured; Docker Desktop currently cannot start its engine because this Windows account lacks the elevation needed to install/update WSL.
- `docs/figma/sprint-1-document-prototypes`: prototype images extracted from the FYP documentation.
- `docs/sprint-1-plan.md`: Sprint 1 backlog and delivery plan.
- `AGENTS.md` and `DESIGN.md`: project implementation and design rules.

## Local development

Install Node.js and configure Docker Desktop with a working WSL 2 or Hyper-V backend. This computer currently has an outdated inbox WSL build and no WSL distribution; Docker Desktop cannot start until WSL is installed or updated with administrator privileges. Copy `.env.example` to `.env`, then set `POSTGRES_PASSWORD`. Copy `backend/.env.example` to `backend/.env` and set the same password in `DATABASE_URL`. Keep both `.env` files local; they are ignored by Git.

Start PostgreSQL from the repository root:

```powershell
docker compose up -d --wait
```

In one terminal:

```powershell
cd backend
npm install
npm run db:deploy
npm run start:dev
```

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Vite proxies `/api` requests to `http://localhost:3000`. PostgreSQL migrations are prepared in `backend/prisma/migrations`; the Compose database must be healthy before applying them or starting the API. Stop the database with `docker compose down`; the named volume keeps development data. The application creates role and permission lookup rows at API startup. Public signup cannot assign the administrator role.

## Current application workflows

- Responsive account registration with tenant, landlord, hostel manager, and contractor roles.
- Login and sign out using opaque, revocable, HTTP-only session cookies.
- Profile view and updates scoped to the authenticated account.
- Authenticated dashboard shell with role label and clear feature placeholders.
- PostgreSQL relational schema for property listings, hostels, rent records, contractors, construction projects, reviews, reports, and notifications.

The API currently implements the Sprint 1 account workflows. Other domain tables are normalized schema foundations for subsequent feature sprints and do not yet have complete CRUD endpoints.
