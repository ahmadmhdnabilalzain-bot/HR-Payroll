# Gate B final run, stage 1 (2026-12-01)

Pin: origin/claude/stage1-candidate at 94c36648. Script: `apps/web/scripts/live-smoke.mjs` (unchanged from the matrix
baseline). Local build served with render.yaml's exact headers, /* rewrite and br/gzip like Render. Chromium, Firefox 155,
WebKit 26.6. 4 workers. 5758 page loads in the matrix plus 1835 in the tablet sweep.

## Headline
- **Zero errors of every other kind on every device and engine**: no console errors/warnings, page errors, failed requests,
  HTTP >= 400, CSP violations, blank or heading-less pages, unhandled rejections.
- **Overflow on the demo-path routes: zero on every device** (all iPhones, Pixel 7, Galaxy S24, iPads, Tab S9, four desktop sizes,
  three engines, dark, reduced motion, forced colours). Baseline before this branch: 20 routes overflowed on iPhones.
- **Remaining overflow (outside the demo script), all 3 phone routes and 5 tablet routes:** below.
- **Perf**: unchanged; first load is still about 2.9 MB compressed. 4 s budget fails on any real network (below).
- Headline figures all read correctly from the screen (below).

## 1. Full route sweep: iPhone 15 (WebKit) and Chromium 1440x900, all 5 roles
Chromium 1440x900: 0 findings on 1,631 routes loads. iPhone 15 (393px): 5 findings on 3 routes.

| Route | Profiles | Overflow | Element |
|---|---|---|---|
| `#/setup/who-signs` | iPhone 15 | 395px wide in 393px |  |
| `#/time-off/clock-log` | iPhone 15 | 397px wide in 393px |  |
| `#/hirepol` | iPhone 15 | 411px wide in 393px |  |

## 2. Tablet: Chromium 820x1180 (60 routes per role) and iPad Pro 11 (every route, hr and gm 549 and 555 routes)
| Route | Profiles | Overflow | Element |
|---|---|---|---|
| `#/setup/who-signs` | iPad Pro 11 | 872px wide in 834px |  |
| `#/people/appraisal/apr-cyc-2026-q4-emp-007` | iPad Pro 11, tablet | 913px wide in 834px | dl._asideFigures_gxcge_758 913px: Waiting on Fatima Al Ketbi Sin |
| `#/desk/space` | iPad Pro 11 | 837px wide in 834px | span._statValue_9yiq1_59 837px: 26.5Why this figure |
| `#/hirepol` | iPad Pro 11 | 872px wide in 834px |  |
| `#/ledger/expense-map` | iPad Pro 11 | 996px wide in 834px | table._table_1h47i_175 996px: Category Account VAT code Rece |

## 3. Demo-path routes and settings: device x engine x result
| Profile | Engine | Route set | Page loads | Result |
|---|---|---|---|---|
| chromium 1440x900 | Chromium | all+demo | 1631 | PASS |
| iPhone 15 | WebKit | all+demo | 1631 | FAIL #/setup/who-signs, #/time-off/clock-log, #/hirepol |
| chromium 1280x720 | Chromium | demo | 96 | PASS |
| chromium 1366x768 | Chromium | demo | 96 | PASS |
| chromium 1920x1080 | Chromium | demo | 96 | PASS |
| firefox 1280x720 | Firefox | demo | 96 | PASS |
| firefox 1366x768 | Firefox | demo | 96 | PASS |
| firefox 1440x900 | Firefox | demo | 96 | PASS |
| firefox 1920x1080 | Firefox | demo | 96 | PASS |
| webkit 1280x720 | WebKit | demo | 96 | PASS |
| webkit 1366x768 | WebKit | demo | 96 | PASS |
| webkit 1440x900 | WebKit | demo | 96 | PASS |
| webkit 1920x1080 | WebKit | demo | 96 | PASS |
| iPhone SE (3rd gen) | WebKit | demo | 96 | PASS |
| iPhone 15 Pro Max | WebKit | demo | 96 | PASS |
| Pixel 7 | Chromium | demo | 96 | PASS |
| Galaxy S24 | Chromium | demo | 96 | PASS |
| iPad (gen 7) | WebKit | demo | 96 | PASS |
| iPad Pro 11 | WebKit | demo | 96 | PASS |
| Galaxy Tab S9 | Chromium | demo | 96 | PASS |
| chromium 1440x900 + dark | Chromium | demo | 64 | PASS |
| chromium 1440x900 + reduced-motion | Chromium | demo | 64 | PASS |
| chromium 1440x900 + forced-colors | Chromium | demo | 64 | PASS |
| firefox 1440x900 + dark | Firefox | demo | 64 | PASS |
| firefox 1440x900 + reduced-motion | Firefox | demo | 64 | PASS |
| firefox 1440x900 + forced-colors | Firefox | demo | 64 | PASS |
| webkit 1440x900 + dark | WebKit | demo | 64 | PASS |
| webkit 1440x900 + reduced-motion | WebKit | demo | 64 | PASS |
| webkit 1440x900 + forced-colors | WebKit | demo | 64 | PASS |
| iPhone 15 + dark | WebKit | demo | 64 | PASS |
| iPhone 15 + reduced-motion | WebKit | demo | 64 | PASS |
| iPhone 15 + forced-colors | WebKit | demo | 64 | PASS |

## 4. Performance, home route (Chromium, budget 4 s)
| Condition | First usable page | Transferred | Result |
|---|---|---|---|
| chromium fast-3G (1.6 Mbps, 562 ms) + CPU 4x | 22335 ms | 2926 KB | FAIL |
| chromium slow-4G (6.4 Mbps, 150 ms) + CPU 4x | 8205 ms | 2920 KB | FAIL |
| chromium 4G (9 Mbps, 170 ms) + CPU 4x | 7195 ms | 2926 KB | FAIL |
| chromium CPU 4x only | 3720 ms | 3062 KB | PASS |
| chromium no throttle | 1126 ms | 3068 KB | PASS |

CPU 4x alone is inside the budget; any real mobile network is not, because the first screen needs about 2.9 MB
(one route chunk holds every route: 9.1 MB raw).

## 5. Headline figures read from the screen (demo walk, HR/GM, desktop 1440x900, Appendix A skipped)
- PASS default story on GM exec dashboard (before fixes)
- PASS Home net pay: expected 933,730.94
- PASS Home salary file before fix: expected 908,430.94
- PASS Home held out: expected 25,300.00
- PASS Home Oct vs Sep (U+2212): expected −AED 19,669.06
- PASS HR waiting for a decision 4: expected 4
- PASS Why: gross: expected 938,680.94
- PASS Why: deductions: expected 4,950.00
- PASS Why: salary file (30): expected 908,430.94
- PASS Why: held out: expected 25,300.00
- PASS Home after fix: file: expected 933,730.94
- PASS leaver settlement: expected 191,702.27
- PASS hiring first-year budget: expected 1,395,284.67
- PASS hiring committed: expected 340,659.67
- PASS hiring offered: expected 759,600.00
- PASS hiring left: expected 295,025.00
- PASS exec dashboard net pay: expected 933,730.94
- PASS exec dashboard gross: expected 938,680.94
- PASS exec dashboard Oct vs Sep: expected −AED 19,669.06

Demo script drift on this candidate (the product reads differently from `docs/sales/01-demo-script-20min.md`):
- 2.1 Trial balance: missing /938,680\.94/ (page reads: Payroll journal Gratuity liability Cost and budget Payroll forecast Data ro
- FIGURE 2.3 expected Matched 30 of 37: found: Matched 31 of 38
- 4.2 Stock items: missing /5,100\.00/ (page reads: Payroll journal Gratuity liability Cost and budget Payroll forecast Data room
Journals now read "Journals posted 20" and the trial balance totals AED 1,222,095.94 (the script says 1 and 938,680.94);
the stock items page no longer shows 5,100.00. Appendix A (purchase chain) could not be completed with the script's
steps on this candidate: "Sign off" on the requisition and "Ask suppliers for quotes" were not found, so the purchase chain
needs a rewrite of its steps before the salesman uses it.
