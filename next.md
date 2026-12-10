# RetailShop ERP — LIVE NOW / NEXT / LATER

**Single canonical work selector for the owner's "go ahead".** Reconcile this compact board with current GitHub main, PRs, reviews, code and exact-head CI before choosing work. Status/history: [project status register](docs/34-Project-Status-and-Decision-Register.md). Product: [ERP blueprint](docs/31-ERP-Product-Portfolio-and-Delivery-Blueprint.md). Execution: [continuation runbook](docs/33-Go-Ahead-Milestone-Runbook.md). Phases: [roadmap](docs/14-Implementation-Roadmap.md).

**Recorded audit checkpoint, 2026-12-08:** main `cadd67533b66697406d32cca7092f3ac27840592` with successful [main CI](https://github.com/Rofikali/My-Retailer-Shop/actions/runs/44051859002) on 2026-11-17. [PR #32](https://github.com/Rofikali/My-Retailer-Shop/pull/32) opening-valuation ADR is an **open, unmerged, docs-only draft**; head `5f056349b58e3649ed193b37495458caa06fa580` passed [4/4 CI jobs](https://github.com/Rofikali/My-Retailer-Shop/actions/runs/43185286695). [PR #28](https://github.com/Rofikali/My-Retailer-Shop/pull/28) is an older draft whose locking approach has been superseded by merged #29/#31. Refresh all facts on each new session.

**Verified live checkpoint, 2026-12-10.** GitHub main is c1fd8e7c15eef9cc6ada35abb88bbe9966661370; its production container build, production build/E2E, integration tests, and unit/typecheck all passed. ENV-01 PR #35 merged at c15ccb9b0c79473f03e770e3555764f552fe72fd; FIN-01 PR #39 merged at the current main SHA. SEC-01 PR #36 is an open draft: runtime head 571742667ee92abc41738c7357d1975136d9f260 passed all five checks, with no submitted review or review comments. The checkpoint commit triggered fresh exact-head CI; recheck PR #36 before review. FIN-02 PR #37 is open with its five required checks green; GOV-01 PR #38 and INV-ADR-05 PR #32 are open drafts with their required checks green. Older PR #28 remains open with failed integration CI and a superseded locking approach.

**Governance rollout checkpoint:** [PR #33](https://github.com/Rofikali/My-Retailer-Shop/pull/33) merged on 2026-11-17 at `cadd67533b66697406d32cca7092f3ac27840592`; DOC-01 is MERGED, not released. Docker-only Astra handoff: [Astra execution roadmap](docs/36-Astra-ERP-Completion-Roadmap.md), [Docker-only runbook](docs/37-Docker-Only-Development-Runbook.md), [Astra handoff](docs/38-Astra-Agent-Handoff.md). ENV-01 is merged and locally verified; SEC-01 remains the first runtime task.

**Product goal:** dependable, low-cost, one-shop ERP for inventory, sales, purchases, customer/supplier dues, cash and double-entry reporting. Nuxt 4/Vue/TS/Nitro + PostgreSQL/Drizzle modular monolith. **Not** an audited production release, live MWAC cutover, GST e-invoicing platform, paid SaaS or authorization for infrastructure spend.

## NOW — first eligible bounded work

| Priority | Task ID / status | One job; exit test |
| --- | --- | --- |
| **P0 bootstrap** | **ENV-01 — MERGED / local verification complete** | PR #35 merged at c15ccb9b0c79473f03e770e3555764f552fe72fd. Dedicated Ubuntu 24.04 container, named workspace, PostgreSQL sidecar, frozen toolchain and safe test harness are available per Docker-only runbook; no host execution or unrestricted daemon access. |
| **P0** | **SEC-01 — PR_OPEN / draft; runtime head CI PASS** | Deny `accountant_readonly` access to **all mutating** ERP endpoints, including sales, purchases, stock, expenses, cash, receipts/payments, journals, master-data and admin changes. Inventory server routes; add explicit role checks and negative anonymous/read-only regression tests with valid owner/staff controls. Preserve current owner/staff behavior rather than inventing new permissions. One small PR; exact-head CI; **no merge**. |
| **P0, independent design review** | **INV-ADR-05 — PR_OPEN, CI PASS, review incomplete** | Review [PR #32](https://github.com/Rofikali/My-Retailer-Shop/pull/32): legacy/valued movement classification, zero-quantity opening event source, DB lock order, immutable owner approval and GL tie-out. Docs-only green CI is not design approval or migration authorization. |

**SEC-01 verification, 2026-12-09.** All 18 protected write handlers were exercised at the request-body boundary for anonymous, read-only accountant, staff and owner roles. Unit suite: 112 passed and typecheck passed locally. PR #36 now contains this work; its runtime head passed all five required checks. The board-only checkpoint commit requires fresh exact-head CI.

**Task selection:** Resume a live PR for the highest eligible task before starting a duplicate. If SEC-01 is blocked by an actual dependency or decision, record why and take the next independent READY task.

## NEXT — dependency-aware queue

| Priority | Task ID / status | Bounded outcome and evidence |
| --- | --- | --- |
| P0 | **GOV-01 — PR_OPEN / draft, CI PASS (#38)** | Reconcile docs/PR evidence; review #28 supersession and propose four required CI checks. GitHub settings changes and PR merges require separate authorization. |
| P0 | **FIN-01 — MERGED (#39, 2026-12-10)** | Fix supplier outstanding invoice line-rounding parity. Two `0.10 × ₹0.25` purchase lines must reconcile to **₹0.06** in purchase posting, GL, supplier payable and allocation. PostgreSQL regression; no historical rewrite. |
| P0 | **FIN-02 — PR_OPEN, CI PASS (#37)** | Validate customer credit limit inside serialized sale transaction; concurrent limit-breach tests and safe product lock ordering. |
| P0 | **FIN-03 — DEPENDENCY GATED** | Server-authoritative sale COGS replacing browser `costPrice`, integrated with all-writer MWAC and owner-approved opening policy. Never substitute a fake historical cost. |
| P0 | **FIN-04 — PLANNED** | Exact customer/supplier allocations, invoice row locks and concurrency/replay protections; no over-allocation. |
| P0 | **INV-03 — BLOCKED on ADR/design + safe migration** | Add explicit legacy/valued movement classification, DB writer enforcement and deferred valued-movement/event parity, real migration and direct-SQL bypass tests. No live cutover. |
| P1 | **FIN-05 — PLANNED** | Concurrency-safe document numbers and retry idempotency across sales/purchases/cash/expenses. |
| P1 | **FIN-06 — PLANNED** | Prevent manual Cash Book sales/purchase entries duplicating or bypassing authoritative sale/purchase/stock documents. |
| P1 | **FIN-07 — PLANNED** | Convert remaining sales/expenses/payments/report float arithmetic to exact paise or decimal strings. |
| P1 | **SEC-02 — PLANNED** | Session expiry, revocation, CSRF, rate limits, IDOR, broader role matrix and least privilege. |

## LATER — product and operational work

Full dependency/acceptance matrix (including REL-01/02): [Astra ERP completion roadmap](docs/36-Astra-ERP-Completion-Roadmap.md).

- **INV-04:** explicit owner-approved opening quantity/value and GL equity tie-out; immutable event, exact accounting, backup/recovery and upgrade tests. Production migration requires separate approval.
- **INV-05:** synchronized MWAC sale/purchase/damage/correction/return writers with authoritative COGS, valued event parity, reconciliation and owner-approved live cutover; never switch only purchases or only sales.
- **CTRL-01:** inventory-to-GL, debtors-to-customer, creditors-to-supplier and cash/bank reconciliations; trial balance and reporting gates.
- **OPS-01:** audit trails, period close, document correction policy, backup/restore rehearsal, incident recovery and production controls.
- **OPS-02:** return/refund/credit note, stock count, transfer and damage workflows with secure accounting treatment.
- **MGT-01:** verified margins, receivable/payable ageing, inventory turnover/slow movers/reorder alerts, budgets/actual variance and working-capital dashboards.
- **UX-01:** fast mobile retail entry, printable statements, accessible low-bandwidth flows and safe retries.
- **GROW-01:** optional computer-service income, barcode/POS, bank-specific ledger, GST **if applicable**, branch/tenant and external SaaS only after separate real requirements/owner approvals.
- **PERF-01:** measure workloads, query plans and costs before Rust, WASM, queues, Redis or microservices.

## FINISHED, INCOMPLETE and RELEASE STATE

**MERGED engineering foundations:** ADR-001 and initial audit (#17–#19); read-only valuation preflight (#20/#21); pure MWAC (#23); valuation ADR/schema/service (#24–#26); exact purchase totals (#27); product-row stock lock/no-oversell (#29); all-writer rollout ADR (#30); legacy-vs-valued service boundary (#31). Detailed evidence and caveats: [status register](docs/34-Project-Status-and-Decision-Register.md).

**INCOMPLETE:** Real sales still trust client-supplied COGS; purchases/sales use legacy stock writer; customer/supplier allocations not concurrency-safe; receipt/payable rounding mismatch; financial role authorization and session controls incomplete; production reconciliation and real restore exercise unverified. **No MWAC opening or live cutover completed.**

**PR_OPEN is NOT FINISHED:** #32 remains unmerged and needs review; #28 is older superseded draft. A green CI job means tests passed at one SHA, not merged or released.

## "go ahead" execution contract

1. Get latest `main` SHA, open/recent PRs, relevant CI and this board. Correct stale statuses against GitHub. Prefer active task PR to duplicated work.
2. Choose **one** highest-priority eligible task, use the [milestone skill](.agents/skills/milestone-continuation/SKILL.md) and read only its affected code/ADR/tests.
3. Produce task ID, business acceptance, HLD/LLD delta, accounting example (when relevant), security/negative cases, exclusions and tests; then a focused branch and PR if authorized.
4. Report exact commands and evidence: `PASS`, `FAIL`, `NOT RUN`, `BLOCKED` or `PENDING` and tested SHA. Required CI remains mandatory; successful logs need only compact summaries, failures need narrow excerpts.
5. Persist truthful status: `READY → IN_PROGRESS → PR_OPEN/CI_PENDING → READY_FOR_REVIEW → MERGED → RELEASE_CANDIDATE → RELEASED`; use `BLOCKED`, `DEFERRED` or `SUPERSEDED` separately. Record PR URL, exact CI SHA, merge SHA only after real merge, unresolved risks, and one next eligible job.
6. **Stop** before merger, deployment, production data/migration, secret rotation, payment/hosting, or irreversible actions without approval for the specific operation. No autonomous scheduling: documentation cannot wake a finished agent. A later owner "go ahead" starts the next bounded session.

**AI/CI efficiency:** short, change-scoped reads; run targeted local checks if possible; let existing mandatory GitHub CI execute its full suite once per PR head. Never claim unavailable tests passed, skip required security gates, or run monitoring without request.
