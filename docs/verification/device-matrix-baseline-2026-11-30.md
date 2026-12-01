# Device matrix baseline (2026-11-30)

Script: `apps/web/scripts/live-smoke.mjs --plan matrix` (branch claude/gate-run5-b). Target: local build of
origin/claude/integration-wave8 at f9c6e97c, served with render.yaml's exact headers (CSP included), /* rewrite and
br/gzip compression like Render. Engines (Playwright 1.63): Chromium 1243 (Chrome/Edge/Android), Firefox 155,
WebKit 26.6 (Safari/iOS). 5682 page loads in 94 jobs, 3 workers, ~24 minutes.
Zero-error definition: console.error/warn, page errors, failed requests, HTTP >= 400, CSP violations (event and
console), no heading or blank page, horizontal overflow, unhandled rejections. `--selftest` was run on Chromium,
Firefox and WebKit and every detector fired on each.

## Headline
- **Zero console errors, console warnings, page errors, failed requests, HTTP >= 400, CSP violations, blank or heading-less
  pages and unhandled rejections on any device in any engine** (0 found).
- **Horizontal overflow on phones only** (iPhone 15 / SE / 15 Pro Max on WebKit; 0 on every desktop size in all three
  engines, on iPad gen 7, iPad Pro 11, Pixel 7, Galaxy S24 and Galaxy Tab S9). Same pages as the earlier phone baseline,
  plus ones that show on the demo path: `#/ledger/journals` and `#/stock/movements` (demo story 2.1 and 4.2) on every iPhone,
  and `#/insights/import` on iPhone SE.
- **First load is heavy**: the first screen downloads about 2.9 MB compressed (11 MB raw), almost all of it one 9.1 MB
  route chunk (2.6 MB gzip). The 4 s first-paper budget is met only without a network limit (see Performance).
- Browser settings (dark, reduced motion, forced colours): no new errors on Chromium, Firefox or WebKit; the only
  failures are the same iPhone 15 overflows.

## Matrix: device x engine x result
Full route sweep (every route, hr/gm/manager/employee/it): "chromium 1440x900" and "iPhone 15" (WebKit). Demo-script routes
(32 routes) on hr, gm, it on every other row; the "+ setting" rows run hr and gm.

| Device / profile | Engine | Route set | Page loads | Result | Overflowing routes |
|---|---|---|---|---|---|
| chromium 1440x900 | Chromium | all+demo | 1593 | PASS | 0 |
| iPhone 15 | WebKit | all+demo | 1593 | FAIL | #/setup/who-signs, #/budgets/plan, #/time-off/clock-log, #/compoff, #/desk/access, #/desk/space, #/fleet/report, #/hirepol, #/intel/exit, #/intel/room, #/it/report, #/ledger/journals, #/residency, #/sales/invoices, #/staffing, #/stock/movements, #/talent-assess/results, #/talent-payprop/table, #/notify-cards |
| chromium 1280x720 | Chromium | demo | 96 | PASS | 0 |
| chromium 1366x768 | Chromium | demo | 96 | PASS | 0 |
| chromium 1920x1080 | Chromium | demo | 96 | PASS | 0 |
| firefox 1280x720 | Firefox | demo | 96 | PASS | 0 |
| firefox 1366x768 | Firefox | demo | 96 | PASS | 0 |
| firefox 1440x900 | Firefox | demo | 96 | PASS | 0 |
| firefox 1920x1080 | Firefox | demo | 96 | PASS | 0 |
| webkit 1280x720 | WebKit | demo | 96 | PASS | 0 |
| webkit 1366x768 | WebKit | demo | 96 | PASS | 0 |
| webkit 1440x900 | WebKit | demo | 96 | PASS | 0 |
| webkit 1920x1080 | WebKit | demo | 96 | PASS | 0 |
| iPhone SE (3rd gen) | WebKit | demo | 96 | FAIL | #/ledger/journals, #/stock/movements, #/insights/import |
| iPhone 15 Pro Max | WebKit | demo | 96 | FAIL | #/ledger/journals |
| Pixel 7 | Chromium | demo | 96 | PASS | 0 |
| Galaxy S24 | Chromium | demo | 96 | PASS | 0 |
| iPad (gen 7) | WebKit | demo | 96 | PASS | 0 |
| iPad Pro 11 | WebKit | demo | 96 | PASS | 0 |
| Galaxy Tab S9 | Chromium | demo | 96 | PASS | 0 |
| chromium 1440x900 + dark | Chromium | demo | 64 | PASS | 0 |
| chromium 1440x900 + reduced-motion | Chromium | demo | 64 | PASS | 0 |
| chromium 1440x900 + forced-colors | Chromium | demo | 64 | PASS | 0 |
| firefox 1440x900 + dark | Firefox | demo | 64 | PASS | 0 |
| firefox 1440x900 + reduced-motion | Firefox | demo | 64 | PASS | 0 |
| firefox 1440x900 + forced-colors | Firefox | demo | 64 | PASS | 0 |
| webkit 1440x900 + dark | WebKit | demo | 64 | PASS | 0 |
| webkit 1440x900 + reduced-motion | WebKit | demo | 64 | PASS | 0 |
| webkit 1440x900 + forced-colors | WebKit | demo | 64 | PASS | 0 |
| iPhone 15 + dark | WebKit | demo | 64 | FAIL | #/ledger/journals, #/stock/movements |
| iPhone 15 + reduced-motion | WebKit | demo | 64 | FAIL | #/ledger/journals, #/stock/movements |
| iPhone 15 + forced-colors | WebKit | demo | 64 | FAIL | #/ledger/journals, #/stock/movements |

## Overflow findings (the only distinct messages), by route
| Route | Profiles | Overflow | Element that sticks out |
|---|---|---|---|
| `#/setup/who-signs` | iPhone 15 | 620px wide in 393px | span. 620px: The chain |
| `#/budgets/plan` | iPhone 15 | 523px wide in 393px | header._head_7x55n_17 523px: Budgets Open |
| `#/time-off/clock-log` | iPhone 15 | 445px wide in 393px | header._head_7x55n_17 445px: Attendance log Open Today's cl |
| `#/compoff` | iPhone 15 | 576px wide in 393px | header._head_7x55n_17 576px: Comp-off ledger Open Days off  |
| `#/desk/access` | iPhone 15 | 454px wide in 393px |  |
| `#/desk/space` | iPhone 15 | 416px wide in 393px | span._statValue_9mpcb_58 416px: 30%Why this figure |
| `#/fleet/report` | iPhone 15 | 655px wide in 393px | header._head_7x55n_17 655px: Fleet report 8 cars The cars,  |
| `#/hirepol` | iPhone 15 | 636px wide in 393px | span. 636px: The chain |
| `#/intel/exit` | iPhone 15 | 399px wide in 393px | header._head_7x55n_17 399px: Regulated exits 2 steps open S |
| `#/intel/room` | iPhone 15 | 408px wide in 393px | header._head_7x55n_17 408px: Data room 0 links in use Docum |
| `#/it/report` | iPhone 15 | 562px wide in 393px | header._head_7x55n_17 562px: IT requests report 8 requests  |
| `#/ledger/journals` | iPhone 15, iPhone SE (3rd gen), iPhone 15 Pro Max, iPhone 15 + dark, iPhone 15 + reduced-motion, iPhone 15 + forced-colors | 457px wide in 393px |  |
| `#/residency` | iPhone 15 | 487px wide in 393px | span. 487px: Where the company says its dat |
| `#/sales/invoices` | iPhone 15 | 446px wide in 393px | header._head_7x55n_17 446px: Sales invoices Open |
| `#/staffing` | iPhone 15 | 436px wide in 393px | header._head_7x55n_17 436px: Staffing Open Days when fewer  |
| `#/stock/movements` | iPhone 15, iPhone SE (3rd gen), iPhone 15 + dark, iPhone 15 + reduced-motion, iPhone 15 + forced-colors | 399px wide in 393px | header._head_7x55n_17 399px: Stock movements Open |
| `#/talent-assess/results` | iPhone 15 | 483px wide in 393px | th. 413px: Assessment |
| `#/talent-payprop/table` | iPhone 15 | 457px wide in 393px | input._input_xke48_96 457px:  |
| `#/notify-cards` | iPhone 15 | 403px wide in 393px | header._head_7x55n_17 403px: Chat cards Open Announce decis |
| `#/insights/import` | iPhone SE (3rd gen) | 387px wide in 375px | label. 387px: Choose a CSV file |

12 of these 20 routes are the shared PageHeader strip (`header._head_7x55n_*`): one fix clears them.

## Performance: home route, first usable page (a heading and text in main), Chromium
Budget: 4 s. Network profiles are DevTools-style (CDP) with the text assets compressed like Render.
| Condition | First usable page | Transferred | Result |
|---|---|---|---|
| chromium fast-3G (1.6 Mbps, 562 ms) + CPU 4x | 21275 ms | 2847 KB | FAIL |
| chromium slow-4G (6.4 Mbps, 150 ms) + CPU 4x | 7167 ms | 2847 KB | FAIL |
| chromium 4G (9 Mbps, 170 ms) + CPU 4x | 6232 ms | 2842 KB | FAIL |
| chromium CPU 4x only | 3015 ms | 2984 KB | PASS |
| chromium no throttle | 978 ms | 2989 KB | PASS |

Reading: CPU 4x alone passes (about 3.0 s against 1.0 s unthrottled), so the page does not blank on a slow phone
processor. Any real mobile network fails the 4 s budget because the first load needs about 2.9 MB (the `route-*.js`
chunk is 9.1 MB raw, 2.6 MB gzip, and holds every route; `index-*.js` is 0.47 MB and the first screen waits on both).
On a 3G-class link the first page takes 21 s. Splitting the route chunk per module is the fix. Firefox and WebKit cannot
be throttled from Playwright, so this is Chromium only.

## Oldest engine / syntax
The build target is es2020, safari15, chrome100, edge100, firefox100. Playwright's WebKit is 26.6, so Safari 15 itself
could not be run here. Static check instead: all 124 built JS files parse as ES2020 except `index-*.js`, which parses
as ES2022 because the entry uses **top-level await** (`let[e]=await Promise.all([...])` before `createRoot`). Top-level
await runs in Safari 15, Chrome 89+ and Firefox 89+, so it is inside the stated targets, but any browser older than
those (Safari 14, Chrome < 89) shows a blank page with a syntax error. Not exercised: Safari 15.0 to 15.5 specifics.

## How to run
```
PLAYWRIGHT_BROWSERS_PATH=/tmp/pw-extra pnpm exec playwright install firefox webkit   # then install-deps (apt)
node scripts/live-smoke.mjs --plan matrix --workers 3        # the whole matrix (about 24 min)
node scripts/live-smoke.mjs --plan perf                      # first-load timings only
node scripts/live-smoke.mjs --profiles "iPhone 15,firefox 1440x900" --roles hr --route-set demo
node scripts/live-smoke.mjs --base https://LIVE-URL --plan matrix
node scripts/live-smoke.mjs --serve-only                     # serve dist like Render for other tools
```
Chromium comes from /opt/pw-browsers; symlink it into the PLAYWRIGHT_BROWSERS_PATH folder.
