# RetailShop ERP — Project Status, Risk and Decision Register

## 2026-12-09 governance and inventory review

PR #34 merged at `c0fcfa16b54e4b834498381ef69b72d6863aa691`. All four jobs passed on that main commit. The branch API reported protection disabled. Proposed main protections are required PR review, successful checks for **Unit and typecheck**, **Integration tests**, **Production build and E2E**, and **Production container build**, with force pushes and branch deletion disabled. Applying these settings requires the owner's separate approval. [Main CI](https://github.com/Rofikali/My-Retailer-Shop/actions/runs/48053091428)

PR #28 remains a draft at `0d53147` with failed CI and zero submitted reviews. The merged writer-boundary and stock-locking changes in #29 and #31 supersede its implementation. Keep the earlier PR as historical evidence pending the owner's disposition. [PR #28](https://github.com/Rofikali/My-Retailer-Shop/pull/28)

PR #32 remains a draft at `5f05634` with passing CI and zero submitted reviews. Two issues need resolution before adopting its opening policy. [PR #32](https://github.com/Rofikali/My-Retailer-Shop/pull/32)

- **Movement reports.** A zero-quantity opening preserves summed quantity, but `InventoryRepo` counts every opening as a manual movement and uses its date and remarks for latest activity. Choose a dedicated opening source or explicitly define and test its inclusion in those reports.
- **GL reconciliation.** Legacy purchases already debit inventory and legacy sales credit it. Posting the entire opening carrying value again can duplicate inventory and equity. For example, an existing ₹100 inventory debit and a ₹100 verified carrying value already reconcile; a second ₹100 debit would report ₹200. Reconcile the existing control balance and the scope allocation before approving any adjustment, including treatment of a zero difference and the offset account.

The database design should enforce one immutable approval per scope and an idempotent source reference. Test activation against a concurrent legacy writer with product-before-balance locking, rollback on a missing valued event, and a retry after commit. The design review leaves opening balances and live activation pending explicit owner approval.

**Checkpoint:** 2026-11-17 static source + GitHub evidence. Main `a2ca86053f93e8db8bb746471e6ae418597746cf` passed [4/4 CI](https://github.com/Rofikali/My-Retailer-Shop/actions/runs/43183781578). This is **not** a live production-database, restoration, security-penetration or deployed-system audit. Recheck GitHub before using these facts.

**One task selector:** [next.md](../next.md). This register keeps evidence and unresolved questions, not a competing NOW/NEXT queue. [ERP blueprint](31-ERP-Product-Portfolio-and-Delivery-Blueprint.md) defines the desired product; [roadmap](14-Implementation-Roadmap.md) defines phases.

## 2026-12-08 audit addendum

Main `cadd67533b66697406d32cca7092f3ac27840592` is the verified #33 merge commit; [CI 4/4](https://github.com/Rofikali/My-Retailer-Shop/actions/runs/44051859002) on 2026-11-17. #28 and #32 remain open drafts; #28 superseded, #32 needs review. No releases returned; tags endpoint unavailable. Main branch protection disabled and no rulesets returned at audit. No live data audit, exhaustive write-route audit or local test execution. Owner requires Docker-only local work; ENV-01 harness is READY, not implemented; see [completion roadmap](36-Astra-ERP-Completion-Roadmap.md), [Docker runbook](37-Docker-Only-Development-Runbook.md) and [Astra prompt](38-Astra-Agent-Handoff.md). Prior checkpoint retained below as history. No authorization to deploy or modify real financial data implied.

## Status definitions

- **MERGED:** source implementation or document on main, with verified PR/merge evidence; not automatically a released feature.
- **IMPLEMENTED / RECORDED CI:** code exists and recorded checks passed at an identified commit; not production proof.
- **INCOMPLETE/PARTIAL:** important layer exists but full end-to-end invariant is unsatisfied.
- **READY:** enough specification to do one bounded PR without inventing major business policy.
- **IN_PROGRESS / PR_OPEN / CI_PENDING / READY_FOR_REVIEW:** separate stages; green PR is still **unmerged**.
- **BLOCKED:** prerequisite, permission, policy, migration design or evidence missing.
- **PLANNED / LATER / DEFERRED / SUPERSEDED:** future, intentionally delayed or replaced work.
- **RELEASED:** actual verified authorized live release, not inferred from CI.

## Finished engineering foundations (MERGED, not production release)

| Module / milestone | Recorded evidence | Remaining limitation |
| --- | --- | --- |
| ERP pages/APIs/accounting baseline | `app/pages`, `server/api`, services/repositories, PostgreSQL, Playwright and integration suites; latest main CI pass | Financial, role and reconciliation gaps remain |
| Architecture baseline, audit, MWAC policy | [#17](https://github.com/Rofikali/My-Retailer-Shop/pull/17), [#18](https://github.com/Rofikali/My-Retailer-Shop/pull/18), [#19](https://github.com/Rofikali/My-Retailer-Shop/pull/19) | Architecture/policy accepted, not end-to-end valuation |
| Read-only historical stock preflight | [#20](https://github.com/Rofikali/My-Retailer-Shop/pull/20), [#21](https://github.com/Rofikali/My-Retailer-Shop/pull/21) | Deliberately does not authorize cutover |
| Pure BigInt MWAC costing | [#23](https://github.com/Rofikali/My-Retailer-Shop/pull/23) | Not the cost source in existing sales |
| Valuation persistence design/schema/service | [#24](https://github.com/Rofikali/My-Retailer-Shop/pull/24), [#25](https://github.com/Rofikali/My-Retailer-Shop/pull/25), [#26](https://github.com/Rofikali/My-Retailer-Shop/pull/26) | Domain valuation receive/issue exists; live sale/purchase/GL not integrated |
| Exact purchase line calculation | [#27](https://github.com/Rofikali/My-Retailer-Shop/pull/27) | Supplier payable view still computes a different rounding total |
| Serialized legacy stock writes | [#29](https://github.com/Rofikali/My-Retailer-Shop/pull/29) | No-oversell test exists; direct DB bypass boundary not complete |
| All-writer ADR and legacy boundary | [#30](https://github.com/Rofikali/My-Retailer-Shop/pull/30), [#31](https://github.com/Rofikali/My-Retailer-Shop/pull/31) | No owner-approved opening/production change |

## Incomplete and high-impact source-backed findings

| Risk / ID | Source evidence at main | Required remediation |
| --- | --- | --- |
| SEC-01 read-only write permissions | Schema has `accountant_readonly`; financial writes including `server/api/sales/index.post.ts`, `purchases/index.post.ts`, `expenses/index.post.ts`, `inventory/adjust.post.ts`, `cash-txns/index.post.ts` and `party-ledger/payments.post.ts` use `requireUser` without explicit role gate | Inventory all mutation paths; deny read-only; negative tests. No blanket claim of a proven exploit without running security tests |
| FIN-01 supplier amount parity | `server/domain/money/purchase.ts` per-line half-up calculation differs from `server/repositories/supplier-payables.repo.ts` SQL unrounded sum | Tie out canonical purchase total/GL/party ledger/outstanding and allocations for fractional cases |
| FIN-02 credit limit | `server/services/sales.service.ts` tests limit before transaction | Check under lock within same transaction; two simultaneous sales test |
| FIN-03 untrusted COGS | `server/utils/validation/sale.ts` accepts browser `costPrice`, and sale service posts COGS from it | Server derives authoritative cost via safe valued inventory path, never via current mutable master cost |
| FIN-04 receipts/payments | `customer-receivables.service.ts` and `supplier-payables.service.ts` read outstanding and insert allocations with no evident locking, use Number arithmetic | Exactly rounded paise, invoice row locks, concurrent over-allocation and retry tests |
| FIN-05 numbering | `SalesRepo.nextInvoiceNo()` and `PurchasesRepo.nextPurchaseNo()` last row + 1 outside transaction | DB-safe counters/unique constraints/idempotency |
| FIN-06 cash bypass | `CashBookService` maps manual `sales` and `purchase` categories directly to GL with no stock/source document | Separate strictly permitted adjustment from sale/purchase canonical flow |
| FIN-07 legacy valuation/float | `InventoryService.listWithStock()` estimates stock value from `products.costPrice`; manual damage/opening uses mutable cost, reports use Number | Owner-reviewed valuation policy and exact accounting/report arithmetic |
| SEC-02 session | `server/utils/session.ts` HMAC-signed user ID with no independent time-based expiry; `login-rate-limit.ts` keeps process-local map | Session expiry/rotation/revocation, CSRF, abuse-limit and role tests |
| OPS-01 release | GitHub reports main unprotected at audit; README incorrectly describes code as never executed; no direct backup restore proof | Branch rules, docs correction, recovery/release drill |

**No finance/security defect is deemed remediated merely because a related design PR exists.** For rounding, confirmed logic mismatch is source-backed, not a claim that production books currently contain a bad row.

## Open, blocked, superseded, and not built

| Item | Status | Accurate interpretation |
| --- | --- | --- |
| [PR #32](https://github.com/Rofikali/My-Retailer-Shop/pull/32) | **OPEN DRAFT, 4/4 CI PASS**, head `5f056349b58e3649ed193b37495458caa06fa580` | ADR-005 opening valuation, explicit movement classification and trigger/lock design, **docs-only**, not merged or production migration |
| [PR #28](https://github.com/Rofikali/My-Retailer-Shop/pull/28) | OPEN DRAFT, older locking direction | Superseded by merged #29/#31 product-row serialization; review before close, never blindly merge |
| INV-03 | BLOCKED until accepted design and safe migration generation | Classify legacy/valued movements, reject unvalued direct DB writes to active scope, enforce event parity, test migration. Journal includes 0013; last committed generated snapshot observed was 0010; reconcile tooling before next migration |
| INV-04/05 | PLANNED/BLOCKED | No approved historical opening value, no full valued sale/purchase/damage/correction writer, no reconciled production cutover |
| Full production safety | NOT VERIFIED | No real production DB reconciliation, all-role security/abuse suite, backup-restore evidence, release approval |
| Multi-shop SaaS, GST integration, Rust/WASM, queue/event broker | DEFERRED/OPTIONAL | Not an implemented or currently approved product requirement |

## Binding design and finance decisions

1. **Current scope:** one shop, one deployable Nuxt/Nitro app, one PostgreSQL ledger source; modular monolith. See [ADR-001](25-ADR-001-Modular-Monolith-and-Rust-Adoption.md).
2. **Stock valuation:** moving weighted-average per product/warehouse, exact paise. Historic quantity is known; historic carrying value is **not** derived from current product master cost. See [ADR-002](27-ADR-002-Inventory-Costing-and-Warehouse-Policy.md), [ADR-003](28-ADR-003-Inventory-Valuation-Persistence-and-Concurrency.md).
3. **Atomicity:** sales, purchases, GL, stock movements, valuation, party allocations and snapshots must share one transaction; keep common product-row then valuation-balance lock order. See [ADR-004](29-ADR-004-MWAC-Live-Posting-Rollout-Gate.md).
4. **Security:** server-side deny-by-default for writes and negative role tests; browser state is never authority for cost/permissions.
5. **Accounting:** exact money, immutable posted history, source-linked reversals, reconciled subledgers and explicit operator policy for owner capital/drawings, returns, tax and period close.
6. **Expansion:** branch/tenant, SaaS billing, external APIs, GST compliance or new runtime requires a separately scoped decision and security/finance assessment.

## Updating evidence without losing history

Every bounded session cross-checks GitHub main SHA, PR states, changed files, exact-head CI and code. Record `task_id`, `decision_state`, `implementation_sha`, `tested_sha`, `ci_url`, `pr_url`, `merge_sha`, `release_evidence`, `open_risks` and `next_action` distinctly. Update [next.md](../next.md) in a branch for current selector truth; after an external merge, the **next authorized PR** reconciles real merge SHA and advances next task. No silent rewrite of historical claims or fabricated CI. Keep successful logs outside agent context and inspect failures narrowly.
