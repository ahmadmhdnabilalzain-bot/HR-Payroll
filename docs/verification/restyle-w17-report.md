STATUS: NOT DONE: helpdesk #/helpdesk/my fails the flat check (shared Empty template shadow, outside the folder); full no-dead-clicks spec not completed; Arabic and dark theme not checked for crm and sales.

# Restyle W17 report (crm, helpdesk, sales)

Branch `claude/restyle-w17`. Base: `claude/join-final` at `a8cfc09f`, then merged with `claude/join-final` at `e11d7b85` (merge commit `4d619196`). Not pushed by a worker; the integration session pushes. No pull request, no deploy.

## Folder status

| Folder | Commit on branch | Screens | Status |
|---|---|---|---|
| crm | `d8deb1f5` | 10 of 10 | Done |
| sales | `34e375d6` | 5 of 5 | Done (page components only; see limits) |
| helpdesk | `0ceb89a8` | 7 of 8 | Partial: `#/helpdesk/my` fails the flat check |

## Screens

| Screen (page address) | File | Kit templates and components | Done or not |
|---|---|---|---|
| `#/crm` | `crm/CrmView.tsx`, `crm/Overview.tsx` | StatTile, Panel | Done |
| `#/crm/activities` | `crm/Activities.tsx` | Card list, Face, StatusChip, kit Empty | Done |
| `#/crm/contacts` | `crm/Contacts.tsx` | Card list, Face | Done |
| `#/crm/leads` | `crm/Leads.tsx` | Card list, Face, StatusChip | Done |
| `#/crm/nudges` | `crm/Nudges.tsx` | Panel x4, StatusChip, kit buttons | Done |
| `#/crm/pipeline` | `crm/Pipeline.tsx` and bits | Figures (flat StatTile), Card and SectionHeader per stage, StatusChip | Done |
| `#/crm/quotes` | `crm/Quotes.tsx` | Card list, StatusChip | Done |
| `#/crm/renewals` | `crm/Renewals.tsx` | Panel, Figures x5, Card list, Face, StatusChip, kit buttons | Done |
| `#/crm/reports` | `crm/Reports.tsx` | Card href | Done |
| `#/crm/templates` | `crm/Templates.tsx` | Panel x4, Card as li, StatusChip, Empty | Done |
| `#/sales/aging` | `sales/Aging.tsx` | ReportPage (existing template) | Done |
| `#/sales/customers` | `sales/Customers.tsx` | kit Card and SectionHeader | Done |
| `#/sales/invoices` | `sales/Invoices.tsx` | kit Card and SectionHeader | Done |
| `#/sales/quotes` | `sales/Quotes.tsx` | kit Card and SectionHeader | Done |
| `#/sales/receipts` | `sales/Receipts.tsx` | kit Card and SectionHeader | Done |
| `#/helpdesk` | `helpdesk/Overview.tsx` | StatTile (7 figures and satisfaction), Card, SectionHeader | Done |
| `#/helpdesk/my` | `helpdesk/My.tsx` | Card, SectionHeader, StatusChip, Empty | Not: flat check fails (shared Empty shadow) |
| `#/helpdesk/tickets` | `helpdesk/Tickets.tsx` | Card, Avatar, StatusChip | Done |
| `#/helpdesk/intake` | `helpdesk/Intake.tsx` | Card (form, informational notice), SectionHeader | Done |
| `#/helpdesk/articles` | `helpdesk/Articles.tsx` | Card, StatusChip | Done |
| `#/helpdesk/reports` | `helpdesk/Reports.tsx`, report-bits, report-views, report-views2 | Card links and sections, StatTile | Done |
| `#/helpdesk/setup` | `helpdesk/SetupPage.tsx`, SetupQueues, SetupPolicies, SetupHours, SetupCanned | Card sections, Card container for editors | Done |
| `#/helpdesk/visits` | `helpdesk/Visits.tsx` | Card per visit, StatusChip | Done |

Not restyled (sub-routes outside the eight audited screens): `#/helpdesk/my/<id>`, `#/helpdesk/tickets/<id>`, `#/helpdesk/articles/<id>`.

## Strings

None added. No visible string changed in any folder. The sales and crm workers added no English or Arabic words.

## Tests changed

- `apps/web/tests/unit/crm-pipeline-render.test.tsx`: columns found by aria-label, since Card has no role.
- `apps/web/tests/unit/crm-setup-render.test.tsx`: bits mock gains Panel and Empty.
- `apps/web/tests/unit/helpdesk-reports-render.test.tsx`, "shows tiles that are links": finds the tile by its link target (`#/helpdesk/tickets`) instead of the removed `tile` class. Same check, same tiles.

No test was weakened, skipped or deleted. No allow-list or baseline entry was added.

## Limits and open items

1. **`#/helpdesk/my` fails the `flat` conformance check.** `ui/templates/templates.module.css` `.emptyState` has `box-shadow: var(--elev-1)`. The fix belongs in the shared template, which is outside this folder. Not overridden. The conformance `latest.json` row for this route is not updated because a failing row would break the ratchet test.
2. **Shared `Empty` shadow affects crm too.** The crm worker worked around it in `crm.module.css`.
3. **No section title on some list cards.** Crm list cards and helpdesk Tickets, Articles and My lists have no visible SectionHeader title, because adding one needs a new string. They use existing `ariaLabel` strings instead.
4. **Setup bits button look** (`crm/setup-bits.tsx` `Btn`) keeps the old look.
5. **Sales: other session's states not styled.** The credit-note second-person sign-off state and the reversed-receipt state are not in this checkout. Nothing was invented. When that session's changes land, these screens need checking for those states. The sales logic files were not edited: `reduceMoney.ts`, `state.ts`, `postings.ts`, `vat.ts`, `aging.ts`.
6. **Shell tab strip on phone.** On a 390 px phone the shell group-tab strip covers page content in the sales screenshot script. This is outside the folder and was not fixed.
7. **Kit gaps.** No table or scroll-region component (a plain `.scroll` region with `role="region"` and `tabIndex=0` is used). No in-page tab component (the helpdesk module tab bar stays a local nav, restyled with tokens). `EmptyArt` exists but is not exported from `ui/kit/index.ts`.

## E2E and checks

| Check | Result |
|---|---|
| `pnpm -r typecheck` (merged branch) | exit 0 |
| `pnpm lines` (merged branch) | exit 0 |
| `vitest run` on helpdesk, crm, sales, ui-conformance and wiring-crm-sales (26 files) | exit 0, 473 tests passed |
| crm worker: vitest crm set plus style, tokens, ui-conformance (19 files, 253 tests) | exit 0 |
| sales worker: sales unit tests (5 files, 74 tests) and style, token, density, conformance (5 files, 28 tests) | exit 0 |
| helpdesk worker: 9 helpdesk, tokens and conformance files (194 tests); 17 related files (164 tests) | exit 0 |
| crm e2e: `crm.spec` desktop | 2 passed |
| crm e2e: `crm.spec` and `phone-no-sideways` phone | 25 passed, 1 skipped |
| helpdesk e2e: `helpdesk.spec` and `phone-no-sideways`, desktop and phone | 51 passed, 1 skipped |
| no-dead-clicks self-tests, desktop (helpdesk worker) | 3 passed |
| **full `no-dead-clicks.spec.ts`** | **not completed**: stopped after 35 minutes |
| sales e2e | not run (worker used Vite dev on port 5174 for screenshots) |
| `leak-bank-hidden`, `golden` | not run |

Conformance rows: crm worker measured its ten routes and all matched the committed rows, so no rows changed. Helpdesk: 7 of 8 conforming; the `#/helpdesk/my` row was left as committed. Sales: not measured in the conformance file.

## Screenshots (1440 x 900 and 390 x 844, `docs/design/visual-v2/restyle/w17/`)

crm: `crm-{activities,contacts,leads,nudges,overview,pipeline,quotes,renewals,reports,templates}-{1440,390}.jpg`, plus `crm-renewals-ar-1440.jpg`.
helpdesk: `helpdesk-{overview,my,tickets,intake,articles,reports,setup,visits}-{1440,390}.jpg`, plus `helpdesk-ar-overview-390.jpg`.
sales: `sales-{aging,customers,invoices,quotes,receipts}-{1440,390}.jpg`.

The crm and helpdesk workers reported no horizontal scroll at 1440 or 390 px (scrollWidth minus clientWidth equal to 0). The helpdesk wide ticket table body was not seen in a screenshot; it sits in a region with `overflow-x: auto`. Dark theme was not checked for any folder. Arabic was checked for crm renewals and helpdesk overview only.

## What is needed to reach DONE

1. Fix `.emptyState` in `ui/templates/templates.module.css` to hairline only. This is shared and belongs to the shell or ui owner.
2. Finish the full `no-dead-clicks.spec.ts` run on desktop and phone.
3. Run the sales e2e and the `golden` and `leak-bank-hidden` shards.
4. Check Arabic and dark theme for crm, helpdesk and sales.
5. Check the other session's sales sign-off and reversed-receipt states once they land.
