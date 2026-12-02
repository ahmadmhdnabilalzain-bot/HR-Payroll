STATUS: NOT DONE: all nine folders are restyled and pushed, but the screenshot review is partial (5 of 34 routes looked at), the conformance rows are not updated, and the no-dead-clicks, golden-text and Arabic checks were not run.

# Restyle report, w18 (Visual v2)

Branch `claude/restyle-w18`, base `origin/claude/join-final` at `a8cfc09f`.
Commits, one per folder, pushed:

| Folder | Commit |
| --- | --- |
| ledger | b827493c |
| budgets | 51e7b4db |
| books | b3b73926 |
| payables | 26476973 |
| einvoice | 237eb6d5 |
| entities | bf307536 |
| taxreturns | ec032d18 |
| recon | 727babba |
| accountant | 18225877 |

## Screens

| Screen (page address) | File | Kit used | Done |
| --- | --- | --- | --- |
| `#/payables` | payables/PayablesView.tsx | StatTile links, Block | yes |
| `#/payables/bills` (and detail, new, edit) | payables/Bills.tsx, BillPage.tsx, BillForm.tsx | Block, Card (informational, container, flat) | yes |
| `#/payables/statement` | payables/BankCheck.tsx | Block, Card | yes |
| `#/payables/payments` (and detail, new) | payables/Payments.tsx | Block, Card | yes |
| `#/payables/suppliers` (and new, detail) | payables/Suppliers.tsx | Card, Block | yes |
| `#/books/payables` | not in this folder (rendered by books/payx) | - | no: needs its owner |
| `#/books/import` | books/einvoice/Page.tsx, Result.tsx | Card, StatusChip | yes (audit row names BooksView.tsx, which only routes) |
| `#/books/close` | books/close/Page.tsx | flat StatTile, Card | yes |
| `#/books/integrity` | books/integrity/Page.tsx | still on shared ReportPage shell | yes |
| `#/books/recurring` | books/recurring/NewRecurring.tsx, Page.tsx | Card | yes |
| `#/budgets/plan` (and overview) | budgets/BudgetsView.tsx, PlanList.tsx | StatTile links, Card, StatusChip | overview and list yes; plan detail, reason, grid and table pages not converted |
| `#/budgets/actual` | budgets/ActualPage.tsx | ReportPage `framed`, Card, SectionHeader | yes |
| `#/budgets/approval` | budgets/ApprovalPage.tsx | Card, SectionHeader, StatusChip | yes |
| `#/entities`, `/pay`, `/ledger`, `/moves`, `/profile`, `/rates`, `/recharges`, `/setup` | entities/*.tsx | Card, SectionHeader, StatTile (flat), StatusChip | yes (frame.module.css deleted) |
| `#/einvoice` | einvoice/EinvoiceView.tsx, Readiness.tsx | StatTile (flat), Card, SectionHeader | yes |
| `#/einvoice/checks` | einvoice/Checks.tsx | StatusChip, row links | yes |
| `#/einvoice/export` | einvoice/Export.tsx | Card, Notice, flat StatTile | yes |
| `#/einvoice/invoice/<id>` (not in audit list) | einvoice/InvoicePage.tsx | Tabs, Pair restyled | yes |
| `#/taxreturns/vat`, `#/taxreturns/ct` | taxreturns/VatPage.tsx, CtPage.tsx, parts | Card, SectionHeader, StatTile (flat) | yes |
| `#/pay-run/recon` | recon/Overview, Summary, Tie, LoadStep, Exceptions, and others | Card, SectionHeader, StatusChip | yes (Recon.tsx unchanged) |
| `#/accountant` | accountant/Finance.tsx, Room.tsx, Thread.tsx, ItemBody.tsx; new Facts.tsx, Tabs.tsx | Card, StatusChip, local tab strip | yes |
| `#/ledger/expense-map` | ledger/ExpenseMapPage.tsx, ClaimsToLedger.tsx, MapWaiting.tsx, MapChangeForm.tsx | Card, SectionHeader, StatusChip | yes |
| `#/ledger/journals` | ledger/JournalsPage.tsx | Card (container) | yes, but the chart stays on the old figure and table (see gaps) |
| `#/ledger/matrix` | ledger/MatrixPage.tsx | Card (informational), StatusChip | yes |
| `#/ledger/periods` | ledger/PeriodsPage.tsx | already kit | no change needed |
| `#/ledger/trial` | ledger/TrialPage.tsx, ChartPage.tsx | framed ReportPage (StatTile, Card) | yes |
| `#/ledger/accounts` | ledger/accounts.ts | data file; rendered by ChartPage | yes (via ChartPage) |

## Strings added

None. No visible text, label, figure or number changed. No word files were touched.

## Tests changed

None. The agents reported that no unit test depended on the old markup or class names.

## Gaps and things needed outside the folders

- **Shared ReportPage template** (ui/templates, not ours): the framed look is used for budgets actual and ledger trial. The ledger journals chart is a set of cards, so framing it would nest cards. It needs a ReportPage change first.
- **Kit gaps:** no tab strip component (accountant and budgets use local or segmented controls), no plain chip (entity and currency chips are token spans), no button or form-input component (books uses shared button CSS plus local input rules), no list-row component (payables fields and rows are styled in its own CSS).
- **`#/books/payables`:** rendered by books/payx, which no restyle worker owns. The audit mapping says payables, but the route belongs to books/payx.
- **Budget plan sub-pages:** plan detail, reason, grid and table still use their old private card, table and field CSS.
- **Shared classes:** ledger's `.card`, `.cardHead` and `.h2` stay because PaidCard and ClaimAccount in other folders still use them. Payables keeps a few class names that bankchan still reads, restyled on tokens.
- **Shared pieces outside our folders:** ui/templates Guide, PageHead, PageFoot and MoreMenu; ui/Status in payrun/PayStep; the chain list in payrun/flow.
- **Phone More menu:** the 390 px tax VAT screenshot shows the shell's More menu covering the page. That comes from the shell, not from this folder. It has not been checked against join-final.
- **Minor:** the accountant Thread status word sits in the section count pill, so it shows as a double capsule.

## Checks

| Check | Result |
| --- | --- |
| `pnpm -r typecheck` | exit 0 |
| `pnpm lines` | exit 0 ("line length ok (max 80)") |
| `npx vitest run` on 56 files (the nine folders, plus the style, token, type-scale, RTL, kit and wording tests) | exit 0, 693 tests passed |
| Playwright desktop, 11 page specs (books, budgets, payables, ledger, entities-moves, entities-group, einvoice-readiness, tax-returns, recon, accountant-workspace, demo-books) | exit 0: 34 passed, 1 skipped (a phone-only test) |
| Playwright phone (`phone-no-sideways`, `entities-moves`) | exit 0: 25 passed |
| Not run | `golden-text.spec.ts`, `no-dead-clicks.spec.ts` (the full sweep), Arabic / RTL, dark theme. The full e2e run would take hours at this sandbox's speed. |

The preview server ran from this checkout on port 4290 (`E2E_PORT=4290 node scripts/e2e-shard.mjs serve`).

## Screenshots

`docs/design/visual-v2/restyle/w18/<route-slug>-<1440|390>-en.jpg`, one per route at 1440 x 900 and 390 x 844, JPEG quality 70, 34 routes each. All are under 150 KB. Captured with the group view switched on for the entities routes. No page errors and no sideways scroll at either width. Reviewed by eye: `entities-pay-1440`, `ledger-expense-map-1440`, `budgets-plan-1440`, `payables-bills-390`, `taxreturns-vat-390` (More menu, see above). The other 29 routes have not been looked at individually.

## Conformance

`apps/web/tests/unit/ui-conformance.baseline.json` and `docs/verification/ui-conformance.latest.json` are not updated. The lead owns those rows.
