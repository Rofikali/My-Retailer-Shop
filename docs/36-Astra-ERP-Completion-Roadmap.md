# RetailShop ERP — A-to-Z completion specification

Owner direction, 2026-12-08: all local work runs in Ubuntu Linux containers managed by Docker Desktop on Windows 11. Retain single-shop Nuxt/Vue/TypeScript/Nitro + PostgreSQL/Drizzle modular monolith. This is a delivery specification, not evidence of implementation or a release. [next.md](../next.md) remains the sole live task selector; use the roadmap below to refine it in each milestone. See [Docker runbook](37-Docker-Only-Development-Runbook.md) and [agent handoff](38-Astra-Agent-Handoff.md).

## Baseline and risk

Verified main before this documentation change: `cadd67533b66697406d32cca7092f3ac27840592`, [PR #33 merged](https://github.com/Rofikali/My-Retailer-Shop/pull/33) and [main CI 4/4 passed](https://github.com/Rofikali/My-Retailer-Shop/actions/runs/44051859002) on 2026-11-17. Snapshot: 252 tracked files, 25 Vue pages, 50 API files, 20 POST/PATCH/PUT/DELETE handlers (including auth), 14 SQL migrations, 18 test files, 35 docs in docs/. No GitHub releases returned, main protection disabled and no rulesets returned at audit. Tag enumeration unavailable. Full write-route review, independent local tests, live database and security assessment not performed. Reconcile at session start. #28 is superseded by #29/#31, #32 is open draft design with prior green CI, not an approved opening valuation.

Evidence: sales and party payment API require authentication but lack explicit write-role checks; sales cost is client input, credit limit is checked before transaction; supplier payable sums unrounded lines despite exact purchase posting; payment allocation reads lack proven serialization; purchase document numbering reads latest document; custom signed user-ID token lacks signed expiry and per-session revocation; valuation engine exists but live writers are legacy. See [status register](34-Project-Status-and-Decision-Register.md) and relevant code, not scores or assumptions.

## Work packages and acceptance

Each package can use multiple focused PRs; no artificial PR count. Do not wait on a blocked package when an independent eligible package exists. Preserve existing data and review exact dependency state.

| ID / dependency | Deliverable | Minimum acceptance |
| --- | --- | --- |
| ENV-01 (bootstrap) | Container-only harness, isolated DB, reproducible setup, test-only secrets, safe ports, named volumes | Linux / Ubuntu proof, clean clone, frozen install, migrations and tests in containers; no host mounts/socket; document actual versions and failures |
| SEC-01 (first runtime task) | Central write authorization for all ERP mutators; inventory all routes, distinguish auth operations | Valid owner/staff permitted under existing policy; anonymous 401 and readonly 403 on every protected write with valid payload, zero DB side effects; admin owner-only; negative tests |
| GOV-01 (parallel after baseline) | Reconcile stale docs, #28 supersession and #32 review; propose four required CI contexts, no force push, no deletion | Exact-head CI evidence, owner-approved GitHub settings changes only; confirm current PR status, no stale status claims |
| FIN-01 (independent) | Shared exact per-line purchase total for document, GL, supplier payable/allocations | Two 0.10 × ₹0.25 lines = ₹0.06 in all paths; historical discrepancies reported not silently rewritten |
| FIN-02 (independent) | Customer credit check inside serialized transaction, deterministic lock order | Outstanding ₹8,000 with limit ₹10,000 and two concurrent ₹1,500 sales: at most one succeeds; rollback and deadlock regression |
| FIN-04 (after FIN-01) | Exact customer/supplier allocations, locked invoices, replay protection | Concurrent settlement cannot exceed invoice or receipt/payment; wrong party denied, partial and full settle correctly; documented advances policy |
| FIN-05 | Atomic document counters and request idempotency | Parallel unique document numbers; duplicate same request yields one effect; conflicting payload rejected; retry/rollback tests |
| FIN-06 | Cash Book source-document boundaries | Manual cash entries cannot duplicate stock/revenue/payable posting; correction workflow remains traceable |
| FIN-07 | Remaining monetary arithmetic: sales, expenses, receipts, payments, reports, reversals | Exact paise/decimal throughout; explicit rounding/tax policy, regression on fractional quantities, zero amounts, discounts, limits and historical data |
| SEC-02 (after SEC-01) | Production-grade auth/session lifecycle, expiry, revocation, CSRF, throttling, IDOR, role matrix and secret handling | Signed expiry or server-side sessions; logout/revoke/password changes invalidate as specified; cross-origin and replay tests; no user/secret leakage; evaluate Better Auth compatibility rather than assume dependency means integration |
| INV-ADR-05 (#32) | Review opening policy with zero-quantity source, lock order, explicit legacy classification and approval | Document invariant review, resolve conflicts, no fabricated historical costs; owner approves policy before activation |
| INV-03 (after ADR) | DB enforcement and safe migration; immutable valued events, parity, deterministic locks | Fresh and legacy upgrade fixtures, direct SQL bypass rejection, concurrent writers, rollback; no production migration |
| INV-04 (after INV-03) | Opening quantity/value and GL/equity reconciliation, immutable approval provenance | Owner-approved values required; test zero qty/value, legacy data, duplicate opening, rollback and balance tie-out; synthetic data only until owner authorizes real opening |
| FIN-03 / INV-05 (after INV-04 design and exact money) | Coordinated MWAC purchase, sale, damage, adjustment, returns/corrections; server COGS and all-writer invariant | 50×₹60 + 50×₹80 = 100×₹70; sell 20×₹90: COGS ₹1,400, gross profit ₹400, remaining 80 units/₹5,600; no oversell, partial rollout, drift or mixed legacy writes; atomically reconcile source, movement, valuation and GL |
| CTRL-01 (after financial and inventory core) | GL control-account reconciliation, AR/AP, stock/valuation, cash/bank, trial balance and audit exceptions | All test datasets reconcile to exact paise; exception report and fail-closed acceptance, independent accountant review before real financial reliance |
| OPS-01 | Period close, reversal policy, audit events, backup/restore, incident response, least-privilege DB, monitoring | Closed periods protected; restore isolated backup to new DB and verify counts/totals; RPO/RTO targets owner-approved; tested recovery runbook |
| OPS-02 | Return/refund, credit note, damage/count/transfer and correction workflows | Reference original document, value/cash/party effects atomic, no negative stock or historical rewrite |
| MGT-01 (after CTRL-01) | Receivables/payables ageing, stock turnover/reorder, margin, budgets, working capital | Hand-calculated fixtures; distinguish cash, credit, income, loan, capital, expense and inventory |
| UX-01 | Mobile-first accessible entry, print/export, search/pagination and error/retry states | Browser workflows for cash and credit sales/purchases, receipt/payment, corrections, inventory and reports; keyboard, low-bandwidth and accessibility checks |
| PERF-01 | Measure database and application workload | Representative synthetic dataset, query plans/indexes, latency/throughput baseline; no Rust/C/WASM/Redis/microservices without measured need and ADR |
| GROW-01 (optional, separate requirements) | Grocery vs computers vs service income dimensions, fixed assets/depreciation, loans/interest, bank/UPI, POS/barcode, GST if applicable | Business policy approved, source and control account tie-out; no tax compliance claims without applicability review; SaaS/multi-tenant deferred |
| REL-01 (all mandatory gates) | Reproducible release candidate and local owner acceptance | Exact SHA, full local and CI tests, dependency/SBOM/container review, migration/restore, security and accounting evidence, documented licensing, no P0/P1 release-blocking defects |
| REL-02 (explicit separate authorization) | Controlled production migration, deployment, tag/release, smoke checks and rollback | Owner approves actual environment, costs, real data/opening balances, legal/licensing policy and exact candidate; verify deployment and reconciliation; record tag/SHA and rollback procedure |

## Cross-cutting controls

- Sales/purchase/stock/payment/ledger transactions commit together or roll back; ledger and history remain append-only. No invented balances, silent backfills, destructive resets or direct production SQL.
- Exact money in minor units or decimals; explicit rounding policy per source document; validate overflow, negative/zero values and fractional quantities.
- Keep authentication and posting authoritative on server. Test all roles, data access, CSRF and replay; sanitize logs and public PR data.
- Document HLD/LLD/API/ERD/ADR changes as warranted, plus next.md, README, AGENTS/SKILLS only when their guidance changes. Use existing skills; do not manufacture approvals or certifications.
- L1 correctness, L2 APIs/tests, L3 transactions, L4 cross-module invariants, L5 architecture, L6 security/SRE/recovery, L7 product/financial risk; CA/CFO, MBA, CISSP, CCIE and Linux are review perspectives, not professional attestations.
- Product milestones: secure single-shop accounting first; management features next; optional expansion last. No C/Rust/WASM addition unless separate evidence and owner-approved ADR. No commercial, legal, tax, or production claim from green CI alone.

## Release evidence

One evidence record per task: ID/status, base/head SHA, exact commands + exit codes, CI run URL and job results, changed files, review findings and resolutions, accounting examples, migrations, negative tests, remaining risks, rollback and next eligible task. Local testing evidence cannot be substituted by remote CI and vice versa. Never mark BLOCKED as complete. No automatic monitoring or deployment. Follow authorization limits in AGENTS.md and runbook.
