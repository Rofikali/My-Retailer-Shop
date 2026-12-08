# RetailShop ERP — Documentation Suite

**Current scope:** Single-tenant ERP for one retail shop.
**Long-term product direction:** A dependable retail ERP with stronger inventory, accounting, controls, and management reporting.
**Stack:** Nuxt 4 (TypeScript) · Nitro server routes · PostgreSQL · Drizzle ORM · Docker Compose

The product's ERP ambitions do not automatically require multi-tenant SaaS architecture. Keep the current single-shop scope until multi-branch or multi-business requirements are validated. See 11-Scaling-and-Multi-Tenant-Path.md for the separate evolution path.

## Owner execution entry points

- [36 — A-to-Z completion specification](36-Astra-ERP-Completion-Roadmap.md)
- [37 — Docker-only development runbook](37-Docker-Only-Development-Runbook.md)
- [38 — Astra agent copy/paste handoff](38-Astra-Agent-Handoff.md)

All local work must use approved Ubuntu containers under Docker Desktop; next.md remains the sole live task selector.

## Reading order

1. 01-PRD-BRD.md — what this system does and for whom
2. 02-HLD.md — architecture, tech stack decisions, deployment topology
3. 03-Database-Schema-ERD.md — the data model
4. 04-LLD.md — module/page/service breakdown, key sequence flows
5. 05-API-Design.md — endpoint contract
6. 06-Design-Patterns.md — patterns used, where, and why
7. 07-SDLC-Process.md — how work moves from idea to production
8. 08-Testing-Strategy.md
9. 09-DevOps-Deployment.md
10. 10-Security-and-Data-Integrity.md
11. 11-Scaling-and-Multi-Tenant-Path.md
12. 14-Implementation-Roadmap.md — current engineering priorities and exit criteria
13. 15-Testing-and-Release-Runbook.md
14. 16-Engineering-Architecture-and-Workflow.md — architecture and operating workflow
15. 22-Party-Ledger-Amendments.md — append-only correction rules
16. 24-Customer-Ledger-Operating-Guide.md — receipt entry and customer-ledger controls
17. 25-ADR-001-Modular-Monolith-and-Rust-Adoption.md — architecture baseline and evidence gate for Rust/WASM

## Non-negotiable business invariants

- **Posted ledger entries are append-only.** Correct mistakes with traceable reversals/corrections.
- **One business transaction must be atomic.** A sale or purchase and its ledger, stock, and party effects commit or roll back together.
- **Customer and supplier identities are stable.** Enforce uniqueness and avoid duplicate masters.
- **Inventory is movement-based and valued by a documented costing policy.**
- **Financial reports derive from authoritative ledger records** and reconcile to the trial balance.
- **Money uses exact arithmetic**, not binary floating-point calculations.
- **Security is enforced server-side.** Browser input and client-side calculations are untrusted.
- **No feature is considered complete without relevant verification evidence.**

## Architecture and runtime policy

The default is a modular monolith with one authoritative PostgreSQL database. Rust, WebAssembly, native libraries, queues, caches, and service extraction are optional tools—not goals. Adopt them only for a measured requirement with a reviewed ADR, correctness tests, deployment evidence, and a rollback plan.

## Live execution and honest delivery status

- [Root next.md](../next.md) — **only live NOW / NEXT / LATER task selector** when owner says "go ahead"; always refresh against GitHub.
- [31 Product Blueprint](31-ERP-Product-Portfolio-and-Delivery-Blueprint.md) — what the retail ERP aims to build, accounting/business scenarios and explicitly planned capabilities.
- [32 Seven-Level Engineering, CA/CFO/MBA/Security](32-Seven-Level-Engineering-and-Business-Review.md) — proportional review standards for code and business decisions.
- [33 Go-Ahead Continuation Runbook](33-Go-Ahead-Milestone-Runbook.md) — exact task selection, PR, CI, stop/resume and no automatic merge/deploy.
- [34 Project Status and Decision Register](34-Project-Status-and-Decision-Register.md) — merged/partial/blocked/unfinished evidence with SHA and CI caveats.
- [35 Milestone Handoff Template](35-Milestone-Handoff-Template.md) — reusable small-PR and accounting/security evidence format.
- [Root skill index](../SKILLS.md) — focused repeatable tasks under .agents/skills/.

**The existing PRD/HLD/LLD are architectural and historical context, not proof of every implemented control.** Main-source/CI evidence and the newer status register supersede stale "production ready" or aspirational-pattern prose. No documentation change enables a released feature, automated background agent or production migration.
