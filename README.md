# RetailShop ERP

Single-tenant internal ERP for one retail shop. Nuxt 4 (TypeScript) + Postgres (Drizzle ORM). See
[`docs/00-README.md`](docs/00-README.md) for the full PRD/HLD/LLD/ERD/Design Patterns/SDLC/Testing/DevOps/
Security doc set this codebase implements — start there before making architectural changes.

## Docker-only owner development workflow

Windows 11 hosts Docker Desktop; all local development, Git, dependencies, tests and migrations execute inside Ubuntu 24.04 development container and isolated PostgreSQL sidecar. See [Astra execution roadmap](docs/36-Astra-ERP-Completion-Roadmap.md), [Docker-only runbook](docs/37-Docker-Only-Development-Runbook.md), [Astra handoff](docs/38-Astra-Agent-Handoff.md). The existing Compose file is database-only; ENV-01 will establish/verify the development harness. Do not run the setup commands directly on Windows or treat the current Compose defaults as production.

## Status

**Live next work:** [NOW/NEXT/LATER](next.md) · [Product plan](docs/31-ERP-Product-Portfolio-and-Delivery-Blueprint.md) · [Seven engineering levels + CA/MBA/security](docs/32-Seven-Level-Engineering-and-Business-Review.md) · [Go-ahead runbook](docs/33-Go-Ahead-Milestone-Runbook.md). A docs PR or CI pass is not a production release.


Every core module is implemented, not stubbed: Cash Book, Sales, Purchases, Inventory, Expenses, Customers,
Suppliers, Admin (Users, Data Quality/Audit Log, Business Settings), all 4 financial reports, and the
Dashboard — each following the same pattern (repo → service, owning the DB transaction → API → page), with
`LedgerService` as the single append-only source of truth every one of them posts through.

**Not yet done, and worth knowing about:**
- **CI verification exists, but production readiness is not established.** On 2026-11-12, GitHub Actions
  on main at `a2ca86053f93e8db8bb746471e6ae418597746cf` passed unit/typecheck, PostgreSQL integration,
  production build/E2E and container-build jobs. This is recorded CI at that SHA, not a test of your live shop
  database, restore path, staff permissions, historical valuation, or production deployment.
  A later exact-main run on 2026-11-17 at `cadd67533b66697406d32cca7092f3ac27840592` also passed [all four jobs](https://github.com/Rofikali/My-Retailer-Shop/actions/runs/44051859002).
  See [live next.md](next.md) and [project status register](docs/34-Project-Status-and-Decision-Register.md).
- **E2E tests run in CI** — local browser installation may require network access; see
  `tests/e2e/critical-flows.spec.ts` and `docs/12-Production-Readiness.md`.
- **Journal/General Ledger pages and double-entry posting exist**, but formal approval, reconciliation, period-close and full financial workflow controls remain incomplete.

## Setup

Run only inside the approved Ubuntu development container after ENV-01; the PostgreSQL sidecar must be provisioned separately by approved Docker Desktop orchestration. The commands below describe the historical local setup and are not a license to mount the host Docker socket or install on Windows. Use the Docker-only runbook for the current safe sequence.

```bash
# 1. Install dependencies
pnpm install

# 2. Start Postgres locally
docker compose up -d

# 3. Configure environment
cp .env.example .env
# edit .env if you changed any docker-compose defaults

# 4. Generate and run the first migration
pnpm run db:generate
pnpm run db:migrate

# 5. Seed the chart of accounts + an owner user
#    Set SEED_OWNER_EMAIL and a strong SEED_OWNER_PASSWORD in .env first.
pnpm run db:seed

# 6. Run the dev server
pnpm run dev
```

Then log in at `http://localhost:3000/login`.

## Troubleshooting

**`ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION` on `pnpm install`**
pnpm v11 defaults to refusing packages published in the last 24h (`minimumReleaseAge: 1440`), as
protection against a compromised package being published and immediately pulled in. This repo ships
`pnpm-workspace.yaml` with `minimumReleaseAge: 0` to disable that for local dev — if you still hit this,
confirm that file exists at the project root and re-run `pnpm install`. Consider raising the value back up
(e.g. `1440`) once you're closer to a production deploy, for the actual supply-chain protection.

**`Error: DATABASE_URL is not set` when running `db:migrate` / `db:seed`**
Two possible causes, check both:
1. You haven't copied the env file yet: `cp .env.example .env` (do this once, before step 4 in Setup).
2. If `.env` already exists and you still get this: it's an import-order bug — `dotenv/config` must be the
   *first* import in any script that reads `process.env` at module load time (ES module imports execute
   top-to-bottom; if something that reads `process.env.DATABASE_URL` imports before `dotenv/config` runs,
   the env var isn't loaded yet). Already fixed in `migrate.ts`/`seed.ts`/`drizzle.config.ts` in this repo —
   keep this rule in mind if you add new scripts under `server/db/`.

**`vitest run` fails with `Cannot find module './.nuxt/tsconfig.json'`**
`.nuxt/tsconfig.json` is generated by Nuxt itself (on `nuxt dev`, `nuxt build`, or `nuxi prepare`) — it
doesn't exist right after a bare `pnpm install`. This repo's `postinstall` script runs `nuxt prepare`
automatically so this shouldn't happen on a fresh install — if you already ran `pnpm install` before
pulling this fix, run `pnpm install` again (or `pnpm exec nuxi prepare` directly) to generate it once.

## Testing

Three layers, matching `docs/08-Testing-Strategy.md`:

**1. Unit tests** — no dependencies, always fast, run these constantly:
```bash
pnpm run test
```
`tests/unit/ledger.service.test.ts` is the single most important test in the codebase — it verifies that
an unbalanced set of ledger lines is rejected. Everything else depends on this rule holding.
`tests/unit/validation.test.ts` covers the zod schemas (e.g. a credit sale requires a customer).

**2. Integration tests** — hit a real (isolated) Postgres, verify actual transaction/ledger behavior:
```bash
# One-time setup: create the test database
# The docker-compose init script (docker/initdb/) only runs on a FRESH volume. If
# you already have retailshop running, create the test DB manually instead:
docker compose exec postgres psql -U app -d retailshop -c "CREATE DATABASE retailshop_test;"

# Run migrations against the test DB, then execute integration tests.
# `test:integration` uses TEST_DATABASE_URL from .env and handles migration automatically.
pnpm run test:integration
```
Highlights:
- `tests/integration/reports.test.ts` — seeds a known, hand-calculated set of transactions (capital, a
  credit purchase, a credit sale, an expense) and asserts every report matches exactly, including that the
  Balance Sheet actually balances.
- `tests/integration/sales.service.test.ts` / `purchases.service.test.ts` / `cashbook.service.test.ts` /
  `expenses.service.test.ts` — verify each Unit-of-Work posts the right ledger lines and rolls back
  completely on failure.
- `tests/integration/data-integrity.test.ts` — regression tests named after the specific real bugs found
  in the original Excel workbook (duplicate customer IDs, unbalanced postings, editable ledger rows).

**3. E2E tests** — a handful of critical flows against a real running app:
```bash
pnpm exec playwright install chromium   # one-time
docker compose up -d && pnpm run db:migrate && pnpm run db:seed
pnpm run dev   # separate terminal, leave running

pnpm run test:e2e
```

Run everything except E2E in one command:
```bash
pnpm run test:all
```

## Deployment

`Dockerfile` builds a production image (multi-stage: install → build → slim runtime). Migrations are
deliberately **not** run automatically on container start (see the comment in `Dockerfile`) — run
`pnpm run db:migrate` as an explicit CI/CD step before deploying a new image, per
`docs/09-DevOps-Deployment.md`.

`.github/workflows/ci.yml` runs typecheck, unit and integration tests, a production build, and Chromium E2E
tests on every pull request. Configure the deployment platform to probe `/api/health`.

For Vercel deployment, database migration, required environment variables, and secure owner-account recovery,
follow [`docs/21-Vercel-Production-Deployment.md`](docs/21-Vercel-Production-Deployment.md).

## Project layout

See `docs/04-LLD.md §1` for the full explanation. Short version:

```
app/          Nuxt pages, components, composables, middleware (frontend)
server/api/   Nitro route handlers — thin, no business logic
server/services/     Business logic, owns DB transactions
server/repositories/ The only place raw Drizzle queries live
server/db/    Schema, migrations, seed script
```

## Before you add a second real user

Read `docs/10-Security-and-Data-Integrity.md`. The auth in this scaffold is intentionally minimal
(hand-rolled session cookies) to keep the scaffold dependency-light — swap it for Better Auth or Lucia
before this holds anything beyond your own login.
