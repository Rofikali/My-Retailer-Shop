# Coding Agent Instructions

## Mandatory Docker-only local execution (owner-selected, 2026-12-08)

All local agent execution and repository operations must run inside a dedicated Ubuntu 24.04 Linux container under Docker Desktop on Windows 11; PostgreSQL is a separate private Linux container. Windows host only manages Docker Desktop UI, agent attachment and browser. No host installs, Windows workspace mounts, privileged containers or unrestricted Docker socket. Verify isolation first; if absent, report BLOCKED and never fall back to host. Remote GitHub CI is independent and mandatory. Follow [Astra execution roadmap](docs/36-Astra-ERP-Completion-Roadmap.md), [Docker-only runbook](docs/37-Docker-Only-Development-Runbook.md), [Astra handoff](docs/38-Astra-Agent-Handoff.md). ENV-01 is the prerequisite for local testing, then SEC-01 first runtime task. Existing approval limits remain unchanged.

## Mandatory live milestone selector and "go ahead" contract (owner-selected, 2026-11-17)

**At the start of work in this repository**, read the short [LIVE NOW/NEXT/LATER board](next.md) and inspect current GitHub main/PR/CI, then only the relevant source/skills. [Continuation runbook](docs/33-Go-Ahead-Milestone-Runbook.md) defines the exact workflow. When the owner says **"go ahead"** in this repo context, select/resume the **highest-priority eligible next.md task** (initially SEC-01), work on one focused branch/PR with evidence, update the task status, and stop before merge. Do not randomly choose another task or redo verified merged work. If the task is blocked, record why and choose a genuinely independent READY task.

**Authority and review:** [Seven engineering levels and CA/CFO/MBA/security/management](docs/32-Seven-Level-Engineering-and-Business-Review.md) are proportional review lenses, not seven required agents. [Product destination](docs/31-ERP-Product-Portfolio-and-Delivery-Blueprint.md), [current evidence/status](docs/34-Project-Status-and-Decision-Register.md), and [milestone handoff](docs/35-Milestone-Handoff-Template.md) complement the existing PRD, HLD, LLD, ADRs and [skills](SKILLS.md). The [roadmap](docs/14-Implementation-Roadmap.md) defines phases; **next.md alone selects live work**.

**Truthful status:** READY/approved direction is not implemented; open PR/CI pass is not merged; merged is not deployed. On every new invocation reconcile against latest main SHA, open PRs, reviews and exact-head CI. Propose truth-backed next.md updates in each bounded PR; after external merge, reconcile actual merge SHA in the next authorized PR. Retain historical evidence and user work. Do not claim shell/Docker tests were run through connector-only GitHub access. Use compact change-scoped CI summaries and only failed-step excerpts; do not weaken mandatory CI.

**Authorization limits:** documentation is not a scheduler/background runner. Do not start monitoring, recurring workflows, automatic merges, deployments, production migrations/backfills/opening valuations, secret rotation, purchase/hosting changes or financial data edits without the owner's explicit approval for that operation. Preserve one-shop Nuxt/Nitro/PostgreSQL architecture and server-enforced accounting/security invariants.

---


These instructions apply to the entire repository. Read this file before changing code or documentation. Follow the more specific instructions in a nested AGENTS.md if one is added later, provided it does not weaken the invariants here.

## 1. Mission and engineering standard

RetailShop ERP is currently a single-tenant ERP for one retail shop. Its long-term product direction is a dependable retail ERP with strong sales, purchasing, inventory, accounting, controls, and management reporting. A technically valid change is not acceptable if it makes the books, stock, security boundary, or audit trail incorrect.

Work to a pragmatic Staff/Principal Engineer standard:
- Understand the business problem and existing design before editing.
- Prefer the smallest safe, maintainable change that solves the real problem.
- Optimize for correctness, security, clarity, testability, and operability before cleverness or raw speed.
- Explain trade-offs and measurable evidence; do not claim production readiness without evidence.
- Keep modules cohesive and dependencies explicit. Apply SOLID and DRY where they improve the design; do not create abstractions for hypothetical future needs.

## 2. Required reading

Before a change, read the relevant material from this set:
1. docs/00-README.md — documentation map and business invariants.
2. docs/01-PRD-BRD.md — scope and business requirements.
3. docs/02-HLD.md — architecture and technology decisions.
4. docs/03-Database-Schema-ERD.md — data model.
5. docs/04-LLD.md and docs/05-API-Design.md — module and API design.
6. docs/06-Design-Patterns.md and docs/16-Engineering-Architecture-and-Workflow.md — implementation conventions.
7. docs/08-Testing-Strategy.md, docs/10-Security-and-Data-Integrity.md, and docs/15-Testing-and-Release-Runbook.md — verification and safety.
8. docs/14-Implementation-Roadmap.md and docs/25-ADR-001-Modular-Monolith-and-Rust-Adoption.md — current priorities and architecture decision.

Read only the sections relevant to the task when the change is narrow. Do not assume a document is current if code or migrations contradict it; identify and reconcile the discrepancy.

## 3. Architecture boundaries

The approved baseline is a **modular monolith**:
- Nuxt 4, Vue 3, TypeScript, and Nitro.
- PostgreSQL with Drizzle ORM.
- app/ owns presentation and client interaction.
- server/api/ owns thin HTTP routing, authentication/authorization enforcement, and request/response boundaries.
- server/services/ owns business rules and transaction orchestration.
- server/repositories/ owns database queries.
- server/db/ owns schema, migrations, and database setup.

Rules:
- UI components must not access the database.
- API handlers must not become a second service layer.
- Keep raw Drizzle queries in repositories, following existing conventions.
- Services own multi-table transaction boundaries.
- Do not introduce microservices, Redis, queues, a second database, Rust, native extensions, or another framework without a demonstrated requirement, an ADR, and a migration/operational plan.
- Do not duplicate authoritative business state in caches or report-specific tables without a documented consistency strategy.
- Keep the current single-shop scope until multi-branch or multi-business requirements are validated. Do not add tenant complexity merely because this is an ERP.

### 3.1 Performance and new-runtime adoption

Follow docs/25-ADR-001-Modular-Monolith-and-Rust-Adoption.md and .agents/skills/architecture-performance/SKILL.md before introducing Rust, WebAssembly, native libraries, queues, caches, another database, or service extraction.

- Profile representative workloads before optimizing.
- Distinguish database/network latency from CPU-bound work.
- TypeScript remains the default application and business-rule runtime.
- Rust native code is a candidate only for a measured server-side CPU bottleneck.
- Rust/WASM is a candidate only for measured browser-side CPU work or a validated offline requirement.
- WASM and native modules are not security boundaries and must not own authoritative financial posting or authorization.
- Do not assume a .so artifact is compatible with every deployment target.
- A benchmark must include correctness parity and the total operational/maintenance cost.

## 4. Non-negotiable accounting and inventory invariants

Treat financial records as an auditable history, not editable UI rows.

- Every posted journal transaction must balance: total debits equal total credits.
- A sale, its sale lines, ledger postings, inventory movements, and relevant party-balance effects must succeed or fail atomically.
- Apply the same atomicity rule to purchases, expenses, receipts, supplier payments, and reversals.
- Posted ledger facts are append-only. Correct mistakes with explicit, traceable reversal/correction entries; never silently rewrite history.
- Reports must derive from authoritative ledger data and reconcile to the Trial Balance. Do not maintain independent totals that can drift.
- Customer and supplier subledgers must reconcile to their corresponding control accounts.
- Inventory quantity and valuation must have a documented costing policy. Do not trust a client-provided cost as the authoritative cost of goods sold.
- Validate stock availability and credit/payment allocation limits inside the transaction, with database-level protection against concurrent overselling or over-allocation where applicable.
- Store historical price/cost snapshots when a transaction is posted. Do not recompute historical facts from mutable product/customer master data.
- Use exact decimal or integer minor-unit arithmetic for money. Avoid binary floating-point calculations for financial amounts.
- Never delete or mutate posted financial events to make a report look correct.

For any accounting change, provide a hand-calculated example and show the expected journal, inventory, party-ledger, and report effects as applicable.

## 5. Security and privacy

- Treat all browser input as untrusted; validate every write on the server.
- Enforce authorization on the server for every protected route and operation. Deny by default.
- Use established authentication/session primitives. Do not invent password, token, or session cryptography.
- Protect cookies, secrets, and production configuration. Never log passwords, session tokens, credentials, or unnecessary customer data.
- Use parameterized database access; never concatenate untrusted values into SQL.
- Apply least privilege to database roles and deployment credentials.
- Consider replay, CSRF, IDOR, privilege escalation, race conditions, mass assignment, and sensitive-data exposure for relevant changes.
- Security-sensitive changes require negative tests, not only happy-path tests.
- Follow SECURITY.md for vulnerability reporting. Do not disclose exploitable details in public issues.

## 6. Clean code and maintainability

- Prefer clear names, small cohesive functions, explicit types, and predictable error handling.
- Keep business rules in domain/service code, not scattered across pages and route handlers.
- Avoid duplicated validation and duplicated accounting logic; share canonical rules at the correct layer.
- Avoid giant services, god components, hidden side effects, magic numbers, and catch-all error suppression.
- Preserve backward compatibility unless a breaking change is intentional and documented.
- Add comments to explain why a non-obvious invariant exists, not to narrate obvious code.
- Do not add dependencies without explaining why existing platform capabilities are insufficient.

## 7. Database and migration discipline

- Review schema, generated migration, repository, service, and tests together.
- Migrations must be safe for existing data and have a documented recovery/rollback approach.
- Never run destructive or production migrations without explicit user authorization.
- Do not edit an already-applied migration to change history; add a new migration.
- Add constraints and indexes at the database layer when they protect critical invariants.
- Consider lock duration, table size, backfills, nullability, uniqueness, and concurrent writes.
- Keep seed and test database behavior separate from production data.

## 8. Verification and evidence

Use the package scripts that exist in package.json; do not invent commands.

Typical checks:
- pnpm run typecheck
- pnpm run test
- pnpm run test:integration (requires the configured isolated test PostgreSQL database)
- pnpm run test:e2e (requires the app, database, and Playwright browser setup)
- pnpm run build
- pnpm run test:all (unit and integration tests; it does not include E2E)

Run the narrowest relevant checks first, then broader checks when practical. Report exact commands and actual outcomes. Distinguish not run, blocked, failed, and passed. Never convert a typecheck or mocked unit test into a claim that a real database flow or production deployment was verified.

For financial or security-sensitive changes, add regression tests for the failure mode and concurrency/authorization boundary where relevant. Review CI on the actual PR head before recommending merge.

## 9. Git and pull request workflow

- Inspect git status, current branch, and recent history before editing.
- Start from the latest main and use a focused branch unless the user explicitly directs work on an existing PR branch.
- Do not overwrite unrelated user changes, force-push, or rewrite shared history.
- Keep changes small and logically grouped.
- Open or update a PR with problem, design, risks, migration impact, tests actually run, and known limitations.
- Do not merge, deploy, rotate secrets, or change production data/settings without explicit authorization.
- After a merge, verify the resulting main commit and its CI; do not assume a merge completed because a button was clicked.

## 10. Required completion report

At completion, summarize:
1. What changed and why.
2. Business/accounting impact.
3. Security and data-integrity impact.
4. Files and migrations changed.
5. Exact tests/checks run and their outcomes.
6. Remaining risks, blocked checks, and the next recommended action.

If evidence is unavailable, say so plainly. Accuracy is more important than appearing finished.
