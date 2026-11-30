# Live smoke baseline (2026-11-30)

Script: `apps/web/scripts/live-smoke.mjs` (branch claude/gate-run5-b, no product code changed).
Target: local build of origin/claude/integration-wave8 at f9c6e97c, served by the script with the exact
headers and /* rewrite of render.yaml (CSP included). Roles hr, gm, manager, employee, it; desktop 1440x900
and phone 390x844 on every route of the seat (hr 543, gm 537, manager 182, employee 108, it 127), tablet
820x1180 on a 60-route spread per role. 3294 page loads, 3 parallel workers, 12.5 minutes.

## Result: 38 findings, all of one kind
| Category | Count |
|---|---|
| console.error | 0 |
| console.warn | 0 |
| uncaught page errors | 0 |
| failed requests | 0 |
| HTTP responses >= 400 | 0 |
| Content-Security-Policy violations (event and console) | 0 |
| no heading / blank body | 0 |
| unhandled promise rejections | 0 |
| **horizontal page overflow** | **38** (phone 37, tablet 1, desktop 0) |

Detector proof: `--selftest` injects a console.error, console.warn, unhandled rejection, uncaught error,
a blocked inline script and a blocked request into every page; the script exits 1 and lists each category
(CSP event and console line included). A clean category above therefore means none happened, not that it
was not watched. Exit code of the baseline run: 1 (because of the overflow below).

Per role and size: hr/phone 15, gm/phone 16, manager/phone 3, it/phone 3, hr/tablet 1.

## The 16 routes that overflow sideways (re-checked with the culprit element named)
Phone figures are from 390px; tablet figures from a re-check of the same routes at 820px (the full run
only samples 60 tablet routes, so it found 1 of the tablet overflows below).

| Route | Seen as (full run) | Phone | Tablet | Element that sticks out |
|---|---|---|---|---|
| `#/setup/who-signs` | hr/phone, gm/phone, hr/tablet | 614px wide in 390px | 1062px wide in 820px | span. 614px: The chain |
| `#/budgets/plan` | hr/phone, gm/phone | 519px wide in 390px | - | header._head_7x55n_17 519px: Budgets Open |
| `#/compoff` | hr/phone, manager/phone, gm/phone | 576px wide in 390px | - | header._head_7x55n_17 576px: Comp-off ledger Open Days off  |
| `#/desk/access` | hr/phone, gm/phone, it/phone | 435px wide in 390px | - | button._btn_tczxv_4 435px: Mark Business applications, in |
| `#/fleet/report` | hr/phone, gm/phone | 655px wide in 390px | 887px wide in 820px | header._head_7x55n_17 655px: Fleet report 8 cars The cars,  |
| `#/hirepol` | hr/phone, gm/phone | 630px wide in 390px | 1062px wide in 820px | span. 630px: The chain |
| `#/intel/exit` | hr/phone, gm/phone | 393px wide in 390px | - | header._head_7x55n_17 393px: Regulated exits 2 steps open S |
| `#/intel/room` | hr/phone, gm/phone | 402px wide in 390px | - | header._head_7x55n_17 402px: Data room 0 links in use Docum |
| `#/it/report` | hr/phone, gm/phone, it/phone | 562px wide in 390px | - | header._head_7x55n_17 562px: IT requests report 8 requests  |
| `#/ledger/journals` | hr/phone, gm/phone | 457px wide in 390px | - |  |
| `#/residency` | hr/phone, it/phone, gm/phone | 481px wide in 390px | - | span. 481px: Where the company says its dat |
| `#/notify-cards` | gm/phone | 397px wide in 390px | - | header._head_7x55n_17 397px: Chat cards Open Announce decis |
| `#/sales/invoices` | hr/phone, gm/phone | 442px wide in 390px | - | header._head_7x55n_17 442px: Sales invoices Open |
| `#/staffing` | hr/phone, manager/phone, gm/phone | 436px wide in 390px | - | header._head_7x55n_17 436px: Staffing Open Days when fewer  |
| `#/talent-assess/results` | hr/phone, manager/phone, gm/phone | 483px wide in 390px | - | table._table_1e26n_122 483px: Candidate Interviews Scorecard |
| `#/talent-payprop/table` | hr/phone, gm/phone | 438px wide in 390px | 837px wide in 820px | input._input_xke48_96 438px:  |

Reading: 10 of 16 are the page header strip (`header._head_7x55n_*`, the shared PageHeader with its "Open"
tab list), so one fix in that component clears them. The others: `#/setup/who-signs` and `#/hirepol` (a
"The chain" span, 614 and 630px on phone, 1062px on tablet), `#/residency` (a span), `#/desk/access` (a
button), `#/talent-assess/results` (a table), `#/talent-payprop/table` (an input), `#/ledger/journals`
(no single element named).

## First distinct messages
There are no console, page-error, request, HTTP or CSP messages to list: the only distinct finding is the
horizontal overflow, one per route as in the table above.

## How to run it
```
pnpm exec vite build                                  # apps/web
node scripts/live-smoke.mjs                           # serves dist like Render, sweeps every route
node scripts/live-smoke.mjs --base https://LIVE-URL   # the live site
node scripts/live-smoke.mjs --routes '#/hirepol,#/compoff' --viewports phone   # re-check findings
node scripts/live-smoke.mjs --selftest --limit 2 --roles hr --viewports desktop  # prove the detectors
```
Output: `e2e-progress/live-smoke.json` (every finding with role, size, route, message, source) and a
summary. Exit 1 on any finding.

## Not covered
Routes that need an id not in the route list; actions inside pages (buttons, forms); the opening film;
other tenants (najma, mirsal, elnilein); real network behaviour of the live host (404s on assets, headers
added by the host) until the script is pointed at the live URL with --base.
