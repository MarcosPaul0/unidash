# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project overview

**UniDash** is a web system that supports academic management of undergraduate courses at public institutions. It consolidates academic data (students, teachers, internships, completion works, complementary activities, etc.) into interactive dashboards with institutional indicators.

The product domain, UI text, and docs are in **Brazilian Portuguese**; code identifiers are in English.

## Tech stack

- **Monorepo:** pnpm workspaces (`pnpm@10`) + Turborepo, Node.js >= 22
- **API (`apps/api`, `@repo/api`):** NestJS 11, Prisma 6 (PostgreSQL), zod, JWT/Passport, Vitest (+ SWC)
- **Web (`apps/web`, `@repo/web`):** Next.js 15 (App Router, Turbopack), React 19, Tailwind CSS 4, Radix UI, react-hook-form + zod, Zustand, Recharts
- **Shared (`packages/shared`, `@repo/shared`):** constants, zod DTOs and response types used by both api and web

## Commands

Run from the repo root:

```bash
pnpm install          # install deps + generate Prisma Client
pnpm dev              # api + web + @repo/shared watch build
pnpm dev:api          # API only
pnpm dev:web          # web only
pnpm build
pnpm lint
pnpm test             # unit tests (Vitest)
pnpm test:e2e         # API e2e tests
pnpm check-types
pnpm test:cov         # unit tests + 80% coverage thresholds
pnpm duplication      # jscpd, max 16% duplicated lines (.jscpd.json)
pnpm audit:prod       # fails on critical advisories in production deps
pnpm test:gate        # tests of the PR quality gate itself
```

PRs to `develop` and `main` must pass the quality gate (`.github/workflows/quality-gate.yml`), which runs all of the above plus a secret scan.

Single package: `pnpm --filter @repo/api <script>` (e.g. `pnpm --filter @repo/api test -- <pattern>`).

Prisma (inside `apps/api`): `pnpm prisma migrate dev`, `pnpm prisma generate`.

Docker: each app has its own `docker-compose.yml` (build context is the monorepo root). Copy `.env.example` to `.env` in `apps/api` and `apps/web` first. API runs on `http://localhost:3333`, web on `http://localhost:3000`.

## Architecture

- **API** follows Clean Architecture / DDD: `core` (base classes, `Either`), `domain` (entities, abstract repositories, use cases), `infra` (NestJS controllers, Prisma repositories/mappers, auth, env). Use cases return `Either<Error, Result>` and depend only on abstract contracts; unit tests use in-memory repositories and factories from `test/`.
- **Web** uses the App Router with `(public)` and `(private)` route groups; API calls go through `services/<resource>/` (`.cs.service.ts` for client, `.ssr.service.ts` for server).
- **Shared contracts:** request validation schemas (zod DTOs) and response types live in `@repo/shared` — add/change them there, never duplicate in an app. Rebuild `@repo/shared` (or keep `pnpm dev` running) so api/web pick up changes.

## Conventions

- Import aliases: `@/*` → `apps/api/src/*`; `@unidash/*` → `apps/web/src/*`; internal packages via `@repo/*`.
- API files use kebab-case; web components use PascalCase folders with `index.tsx`; web routes/services use camelCase.
- Every new use case needs a `.spec.ts`; every new controller needs a `.controller.e2e-spec.ts`.
- Never edit applied Prisma migrations; create a new one.
- Never commit `.env` files.

## Rules

- **Folder structure:** see [.claude/rules/folder-structure.md](.claude/rules/folder-structure.md) for the detailed layout of every app/package and where new files belong.
