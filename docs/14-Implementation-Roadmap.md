# ERP Engineering Roadmap

This roadmap is the ordered plan for improving My Retail Shop as a dependable retail ERP. It prioritizes financial correctness, inventory integrity, security, and operational controls before performance optimization or additional infrastructure.

**Product scope:** A full-featured ERP for retail operations. The current deployment remains single-shop/single-tenant unless a validated product requirement changes that scope. ERP depth does not automatically imply SaaS multi-tenancy.

**Architecture baseline:** See [ADR-001](25-ADR-001-Modular-Monolith-and-Rust-Adoption.md).

## Guiding order

1. Make every business transaction correct.
2. Make every important operation secure and auditable.
3. Make financial and inventory reports reconcilable.
4. Make daily operations recoverable and observable.
5. Improve management decisions with trustworthy information.
6. Optimize only measured bottlenecks.

## Phase 0 — Architecture and engineering baseline

**Purpose:** Establish consistent rules before changing runtime architecture.

- [x] Modular-monolith direction documented in the existing HLD.
- [x] Repository-wide agent instructions and focused skills merged.
- [x] ADR-001 defines the default architecture and Rust/WASM adoption gate.
- [ ] Reconcile older documentation with current code and deployment behavior.
- [ ] Confirm the current CI, database migration, backup, and restore evidence.

**Exit criteria:** Architecture documents agree with the actual repository; no unverified production-readiness claims remain.

## Phase 1 — Financial and inventory integrity (highest priority)

**Purpose:** Ensure a sale or purchase cannot leave the books, stock, or party balances inconsistent.

Audit and then remediate in small, independently testable changes. The initial static review is recorded in [Phase 1 Financial and Inventory Integrity Audit](26-Phase-1-Financial-Inventory-Integrity-Audit.md); runtime verification and remediation remain open:

1. **Inventory costing policy** — [ADR-002](27-ADR-002-Inventory-Costing-and-Warehouse-Policy.md) accepted; [ADR-003](28-ADR-003-Inventory-Valuation-Persistence-and-Concurrency.md) defines the proposed persistence and locking model.
   - [x] Read-only historical valuation preflight implemented (PR #20 and follow-up PR #21).
   - [x] Pure exact-decimal MWAC engine implemented (PR #23).
   - [x] Review/accept ADR-003 persistence and concurrency design (PR #24).
   - [x] Additive valuation-event and balance-projection schema migration with PostgreSQL constraints (PR #25).
   - [x] Implement transaction-scoped stock/valuation service and concurrency tests (PR #26).
   - [x] Enforce the shared product-row lock order and reject legacy writes to MWAC-active scopes (PR #31).
   - [ ] Review ADR-005 for an owner-approved legacy opening-valuation transition before any live MWAC posting.
   - [ ] Derive purchase receipt value and sale COGS on the server; preserve immutable line snapshots.
   - [ ] Complete opening valuation, damage/correction policies, reconciliation, and owner-approved cutover before enabling new posting behavior.
2. **Atomic transaction boundaries**
   - Verify sale, purchase, expense, receipt, supplier payment, return, and reversal flows.
   - Ensure all dependent rows commit or roll back together.
3. **Concurrent stock protection**
   - [x] Serialize legacy sales, purchases, and manual adjustments through the shared product-row lock; reject legacy writes to MWAC-active scopes (PR #31).
   - [x] Enforce aggregate stock availability under the lock for legacy outbound operations (PR #29).
   - Define and test negative-stock policy explicitly for every movement type and future posting workflow.
4. **Credit and allocation integrity**
   - Enforce customer credit limits inside the transaction.
   - Prevent receipt/payment allocations from exceeding outstanding balances under concurrency.
   - Add idempotency or duplicate-submission protection for retried financial writes.
5. **Canonical cash and payment paths**
   - Prevent cashbook entries from silently duplicating or bypassing sales, purchase, or expense source documents.
   - Make source-document linkage explicit.
6. **Exact money arithmetic**
   - [x] Calculate purchase line gross value, half-up paise rounding, discounts, and aggregate totals with BigInt (PR #27).
   - [x] Allow exact decimal-string amounts through the ledger posting boundary for workflows migrated to paise arithmetic (PR #27).
   - Audit remaining numeric conversions and calculations in sales, expenses, receipts, and adjustments.
   - Use integer minor units or exact decimal arithmetic consistently at calculation and persistence boundaries.
7. **Reconciliation**
   - Reconcile stock movement quantity/value to inventory control accounts.
   - Reconcile customer and supplier subledgers to their control accounts.
   - Reconcile cash/bank records and financial statements to the trial balance.

**Required evidence:** Hand-calculated examples; PostgreSQL integration tests; rollback tests; concurrency tests; duplicate-request tests; reconciliation assertions; migration/backfill and recovery plan where schema changes are required.

**Exit criteria:** Each critical flow has a documented invariant, a regression test, and evidence that its database effects reconcile. No open high-severity financial-integrity defect remains.

## Phase 2 — Security and access control

- Verify session expiry, rotation, revocation, and logout behavior.
- Verify server-side authentication and authorization on every protected route.
- Add negative tests for IDOR, privilege escalation, CSRF, replay, and unauthorized writes.
- Review rate limiting, password reset, secret handling, and audit logging.
- Verify database least privilege, production environment configuration, and backup access.

**Exit criteria:** Security review is evidence-backed; critical authorization and session failure cases are covered by automated tests.

## Phase 3 — Accounting and operational maturity

- Add controlled period closing and reopening policy.
- Add traceable financial reversals and correction workflows.
- Add bank/cash reconciliation and discrepancy resolution.
- Define document numbering, duplicate prevention, and audit history.
- Define returns, discounts, damaged stock, stock adjustments, and write-off policies.
- Verify backup restoration and operational recovery procedures.

**Exit criteria:** A month-end close can be completed and independently checked without editing posted history.

## Phase 4 — Management intelligence

Build decision-support features only on reconciled source data:

- Gross margin by product/category and period.
- Inventory turnover, ageing, reorder and slow-moving stock.
- Customer receivable ageing and collection trends.
- Supplier payable ageing and cash commitments.
- Cash-flow trends and operating expense ratios.
- Period-over-period profit variance with explainable drivers.

**Exit criteria:** Each KPI has a written formula, source accounts/tables, date basis, and reconciliation test.

## Phase 5 — Performance and scale

- Establish representative data volumes and baseline latency/memory measurements.
- Inspect query plans and indexes before adding caches.
- Add pagination and bounded exports for large result sets.
- Introduce background jobs/queues only for work that cannot safely or efficiently remain synchronous.
- Consider read replicas only when read workload and consistency requirements justify them.
- Consider service extraction only when independent deployment/scaling or team ownership justifies distributed-system costs.

### Rust/WASM gate

Rust is not a Phase 1 dependency. Consider Rust native code only for a demonstrated server-side CPU bottleneck. Consider WASM only for a demonstrated browser-side computation or offline requirement. Follow ADR-001 and the architecture-performance skill. Benchmark against TypeScript, include packaging and maintenance costs, and retain a trusted correctness reference.

**Exit criteria:** A performance change demonstrates material improvement on representative workloads without weakening correctness, security, or operability.

## Phase 6 — Organization, branch, or multi-business expansion (only if approved)

Before implementing multi-branch or multi-tenant support, define organization ownership, branch scope, staff membership, permissions, reporting consolidation, data isolation, migration strategy, and restore strategy. Add tenant/organization keys and PostgreSQL RLS only under a separate reviewed ADR.

**Exit criteria:** Isolation and cross-tenant negative tests prove that one business cannot access another business's data.

## Milestone execution contract

For every implementation milestone:

1. Inspect the current main branch, working tree, code, schema, migrations, and relevant skills.
2. Write business acceptance criteria before coding.
3. Implement the smallest safe change on a focused branch.
4. Add regression tests for the actual failure mode, including concurrency or authorization tests where relevant.
5. Run exact package scripts and report actual outcomes.
6. Review the diff, migration safety, security impact, and rollback/recovery path.
7. Open a focused PR; do not merge until the required CI checks pass and review is complete.
8. After merge, verify the resulting main commit and its CI.

Do not start Phase 2 or performance work merely because Phase 1 documentation exists. Phase completion requires evidence, not a checklist being written.

## Live work handoff (2026-11-17)

This document is the **long-term phase plan**, not a second source of NEXT tasks. [Root next.md](../next.md) selects the next bounded job when the owner says "go ahead"; [status/decision register](34-Project-Status-and-Decision-Register.md) distinguishes verified merged work, partial implementation, open drafts and release blockers. See [go-ahead runbook](33-Go-Ahead-Milestone-Runbook.md) and [handoff template](35-Milestone-Handoff-Template.md).

Since the older roadmap checklist was written, merged PRs #29 (serialized legacy stock/no oversell), #30 (all-writer rollout ADR), #31 (legacy/MWAC service boundary), and #27 (exact purchase amounts) have advanced **specific** controls. They did **not** complete all-writer MWAC posting, owner-approved historical opening value, credit/settlement concurrency, or exact financial reporting. PR #32 is still an **open docs-only draft** at the documented 2026-11-17 checkpoint. Security first: the currently READY next.md SEC-01 milestone addresses missing read-only write-role denial; FIN-01 then targets purchase/payable rounding parity. Reconcile with current GitHub before acting.

For the full product and management destination use [ERP product blueprint](31-ERP-Product-Portfolio-and-Delivery-Blueprint.md), the [seven-level review model](32-Seven-Level-Engineering-and-Business-Review.md), and relevant [skills](../SKILLS.md). All production migrations, live valuation transitions, merges and deployment remain separately approval-gated.
