# Wrabase

Multi-tenant transport, warehousing & delivery SaaS platform. This repo is the
standalone rewrite of Red Transport Ltd's internal Odoo system, described in
full at `C:\Users\JOE\Desktop\wrabase-docs` (architecture, service specs, data
model, API spec, legacy-module reference).

This is the **Phase 0 — Foundation** build: monorepo scaffold, the full
database schema with Row-Level Security, the Identity & Tenancy service, and
CI. Later phases (Workflow Engine, Warehousing, Fleet, Contracts & Finance,
Reporting, Platform Billing, Client Portal) build on top of this.

## Structure

```
apps/
  api/       NestJS API — Identity & Tenancy service (Phase 0)
  web/       Next.js frontend shell (WorkOS AuthKit login, protected dashboard)
  workers/   BullMQ background workers (heartbeat job proves the wiring)
packages/
  db/        Prisma schema (full data model) + RLS migrations, shared by all apps
  config/    Shared tsconfig
scripts/
  rls-smoke-test.sh   Automated cross-tenant-leak test (also runs in CI)
```

## Prerequisites

- Node.js 20+
- pnpm (`npm install -g pnpm`)
- Docker Desktop (for local Postgres + Redis)

## Local setup

```bash
pnpm install
docker compose up -d          # Postgres on :5432, Redis on :6379
pnpm db:migrate:deploy        # applies schema + RLS policies + roles
```

Copy each app's `.env.example` (or `.env.local.example` for web) to `.env` /
`.env.local` and fill in real values where noted below.

Then run whichever apps you need:

```bash
pnpm --filter @wrabase/api dev
pnpm --filter @wrabase/web dev
pnpm --filter @wrabase/workers dev
```

Or everything at once: `pnpm dev`.

## Database roles

Migrations create three Postgres roles, matching the privilege-separation
model in the architecture doc:

| Role | Used by | Privileges |
|---|---|---|
| `wrabase` | `packages/db/.env` (migrations only) | Owns all tables, superuser locally. Never used by application code. |
| `wrabase_app` | `apps/api`, `apps/workers` `.env` | No table ownership, no `BYPASSRLS`. Every tenant-scoped table enforces Row-Level Security against this role via `app.current_tenant_id`. |
| `wrabase_platform` | Assumed via `SET LOCAL ROLE` inside `withPlatformSupport()` (`packages/db/src/index.ts`) | Only role with access to platform-scoped tables (`plan`, `support_grant`, `tenant_subscription`, `usage_event`, `usage_period_aggregate`, `platform_invoice`, `collection_attempt`). |

**Never point application code at the `wrabase` role** — it bypasses RLS
entirely (this exact mistake was caught and fixed during Phase 0 build: see
the dotenv-loading note below).

## RLS verification

`scripts/rls-smoke-test.sh` seeds two tenants, confirms each can only see its
own data as `wrabase_app`, confirms a missing tenant context fails closed
(errors, not empty results), and confirms cross-tenant writes affect zero
rows. It runs automatically in CI and can be run locally:

```bash
docker cp scripts/rls-smoke-test.sh wrabase-postgres-1:/tmp/rls-smoke-test.sh
docker exec -e PGHOST=localhost wrabase-postgres-1 bash /tmp/rls-smoke-test.sh
```

## Environment variables

**`packages/db/.env`** — used only for running migrations (`prisma migrate
deploy`), connects as the `wrabase` owner role.

**`apps/api/.env`**:
| Var | Notes |
|---|---|
| `DATABASE_URL` | Connects as `wrabase_app` — the RLS-restricted role |
| `SESSION_JWT_SECRET` | Signs the session cookie; generate a real random value |
| `PLATFORM_PROVISION_KEY` | Shared secret gating `POST /tenants` and `/support-grants/*` until a real platform-admin auth system exists |
| `WORKOS_API_KEY`, `WORKOS_CLIENT_ID` | Real WorkOS AuthKit credentials — without them `/auth/login` and `/auth/callback` cannot complete a real login (everything else works without WorkOS) |
| `REDIS_URL` | Currently unused by the API itself, reserved for future queue-triggering |

**`apps/web/.env.local`** — `NEXT_PUBLIC_API_URL` only.

**`apps/workers/.env`** — `DATABASE_URL` (as `wrabase_app`) and `REDIS_URL`.

## What's real vs. what needs your input

Every piece of this — the schema, RLS policies, role separation, the
Identity & Tenancy API, the session/API-key auth, the Next.js dashboard, the
BullMQ heartbeat worker — has been run against real Postgres/Redis containers
and verified end-to-end (including in an actual browser), not just written
and assumed correct. Two real bugs were caught this way during the build
(a role-resolution ordering bug that silently bypassed RLS, and an API-key
parsing bug) — both fixed and re-verified.

The one thing that cannot be exercised without you: **a real WorkOS AuthKit
account**. `/auth/login` and `/auth/callback` are fully implemented against
the `@workos-inc/node` SDK, but need real `WORKOS_API_KEY` /
`WORKOS_CLIENT_ID` values to complete an actual login. Every other endpoint
was tested using a manually-signed session JWT standing in for a completed
WorkOS login — the code path is identical either way.

## CI

`.github/workflows/ci.yml` runs on every push/PR to `main`: install → Prisma
generate → migrate → lint → typecheck → build → RLS smoke test, against real
Postgres/Redis service containers.

## Open decisions

See §12 of the architecture doc (`wrabase-docs/architecture/`) — several
product decisions (external portal scope, payouts, accounting integration,
currency defaults, the Fleet/Shipment-Tracking service placement) are still
flagged there awaiting your confirmation before later phases build on top of
them.
