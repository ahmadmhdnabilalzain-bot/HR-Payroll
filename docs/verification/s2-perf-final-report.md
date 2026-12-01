# Stage 2 performance, final report (claude/s2-perf-2)

Head: fd1b799c. Baseline: claude/stage1-candidate (b27cea33).
Status: NOT ACCEPTED. The unit suite is not green and the gate chain did not
complete on this head.

## Size and time (perf-measure.mjs, 5 runs, CPU 4x, Home to 933,730.94)

| Measure | Stage 1 | Final head | Target |
|---|---|---|---|
| Route chunk, raw / gzip | 9,692,822 / 2,751,205 B | 4,793,996 / 1,461,820 B | - |
| JS and CSS on first load | 50 files | 93 files | - |
| First load, gzip | 3,329,321 B | 2,031,200 B (1,983.6 KiB) | 1.9 MB: not met |
| Home 4x median | 4,949 ms | 4,035 ms (4,353, 4,500, 3,773, 3,859, 4,035) | < 4,000 ms: not met |

Both are better than stage 1. The first-load overshoot is the static Arabic
catalogue (controller decision). Noise is about +/- 400 ms on this container.

## Gate counts on this head

- csp-check (roles hr, gm): zero violations (run on this head's code).
- nodead-home: 7/7 passed (exit 0).
- Full unit suite (vitest run): NOT GREEN. Run stopped at its 50-minute limit
  with 6 failing tests in 6 files and 3 first-paint files hanging to their
  30-minute limit:
  - first-paint-zarqan, first-paint-mirsal, first-paint-elnilein: timeout.
    The helper now wraps views in Suspense (matching App); still hangs.
  - no-animate.test.tsx: "renders-home" fails (1 of 5).
  - tenants-three.test.tsx: 2 of 37 fail (a hidden route answers
    not-on-for-your-company; the insurer's screens with amounts hidden).
  - arabic-shell.test.tsx: 6 of 16 fail (the language button in the top bar).
- nodead-home 7/7; nodead-clicks, nodead-dashboards, nodead-bell,
  leak-bank-hidden, leak-bank-action, core, blank x5, fail-open x5: NOT RUN on
  this head.
- Golden hr and gm: passed on an earlier head (before the Arabic revert and
  the test helper change). NOT re-run on this head.

## What changed in this branch (summary)

- Lazy module views (stage 2) with the layout skeleton while they load.
- Pay run landing static; deeper steps lazy.
- Idle prefetch of the pay run screen and the Time data.
- Command palette lazy on first open; openers in paletteHooks.ts.
- React vendor chunk (react-vendor).
- Arabic: reverted to a static import per the controller.
- Tests: warnings-render and intel-nav await their data; the bell test waits
  for the notices page's first row; the first-paint helper uses Suspense.

## Next steps

1. Fix the unit failures above. Likely cause: tests that render lazy views
   without awaiting them (no-animate, tenants-three, arabic-shell, first-paint)
   - same pattern as warnings-render and intel-nav, which pass once the data
   is awaited.
2. Re-run the gate chain on the fixed head: unit suite, nodead x4,
   leak-bank-hidden, leak-bank-action, core, blank x5, golden hr and gm,
   fail-open x5, csp-check.
3. Performance, next step: route-level split of the 4.8 MB route chunk, zod
   (about 76 KB gzip) and the demo adapter build (about 67 KB gzip) off first
   paint. Details in docs/verification/s2-perf-2026-12-01.md.
