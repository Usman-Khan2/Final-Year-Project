# Repository instructions

## Project scope
Homezy is the university FYP described in `D:\FYP`. Follow `docs/sprint-1-plan.md` for Sprint 1 scope and `DESIGN.md` for architecture and interface direction. The approved core scope covers accounts and roles, rental and hostel discovery, enquiries, rent records, contractor discovery, construction progress records, AI-assisted discovery, moderation, and administration. Do not implement land or plot sales, payment transfers, ownership certification, or claims that user-submitted information is verified.

## Architecture
- Frontend: React, TypeScript, Vite, HeroUI, Tailwind CSS.
- Backend: NestJS REST API.
- Database: PostgreSQL with migrations, normalized relations, foreign keys, unique constraints, and explicit delete behavior.
- Use the root Docker Compose service for local PostgreSQL. Preserve its named volume and health check. Docker Desktop must have a working Linux or Hyper-V engine.
- The browser communicates with the API. The API owns validation, authentication, authorization, and all database access.

## Implementation rules
- Use TypeScript strict mode and small modules organized by feature.
- Refactor shared behavior into reusable components, providers, services, and utilities instead of duplicating it.
- Use HeroUI components and Tailwind utilities consistently; keep responsive behavior, keyboard use, accessible labels, focus states, and readable contrast.
- Do not put comments in source code. Keep explanation in Markdown documentation.
- Validate all external input on the server. Enforce permissions in API guards and services; frontend visibility checks are only presentation behavior.
- Hash passwords with a modern password hashing algorithm. Never log, return, or persist plaintext passwords, session secrets, or API keys.
- Admin privileges must not be granted by public signup. Use a controlled seed or administrative process.
- Use UTC timestamps and explicit monetary precision. Store money as integer minor units or exact decimal values, never floating point.
- Keep environment-specific values in environment variables. Commit `.env.example`, never local `.env` files.
- Avoid collecting personal data that is not needed by an implemented FYP workflow.

## Commands and verification
- Use the package manager scripts declared in each app's `package.json`.
- Run formatting, linting, type checks, builds, and focused tests when changing related code.
- Never start Docker as part of local development unless the user explicitly changes that instruction.
- Review `git status` before committing and do not overwrite unrelated user changes.
