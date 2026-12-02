# Stage 2 performance: final report (session s2-perf-2, 1 December 2026)

Branch: claude/s2-perf-2. Code head: **f9e3ebe** (last code commit; this
report is committed after it). Baseline: claude/stage1-candidate (b27cea3).
Measured with `apps/web/scripts/perf-measure.mjs --runs 5 --cpu 4` on the
built head: a fresh Chromium context per run, HR signed in, CDP CPU throttle
4x, Home timed until 933,730.94 is visible. First load = every JS and CSS file
the first Home load fetched, gzip level 9.

## Size and time

| Measure | Stage 1 | Final | Target | Met? |
|---|---|---|---|---|
| First load, gzip | 3,329,321 B | **2,068,720 B** (2,020.2 KiB), 98 files | about 1.8 MB (user) / 1.9 MB (handover) | **No**: 0.17 MB above 1.9 MB, 0.27 MB above 1.8 MB |
| First load, raw | not recorded | 6,861,413 B | | |
| Home at 4x CPU, median | 4,949 ms | **4,033 ms** (runs 4,235, 4,033, 3,996, 4,089, 3,981) | < 4,000 ms | **No**, by 33 ms; noise on this container is about +/- 400 ms |
| Route chunk, raw / gzip | 9,692,822 / 2,751,205 B | 4,793,955 / 1,461,835 B | | the user's "3.5 MB" figure does not match this build |

Page errors across the five runs: 0.

Why the first load is above target: Arabic is a static import (controller
decision, round 2; lazy Arabic was 1,739,442 B and was reverted). The command
palette is also static again (about 10.5 KB gzip, see commit 3cb334a). The
Time data loads at boot (about 3.9 KB gzip, commit 8bcc7f5), because the rail
counts read it and a late load left them stale.

## Gates (final head; each run on the build of its commit)

| Gate | Command | Exit | Count / note |
|---|---|---|---|
| Typecheck | `pnpm -r typecheck` | 0 | 0 errors |
| Line length | `pnpm lines` | 0 | ok (max 80) |
| CSP | `node scripts/csp-check.mjs` | 0 | zero violations (hr, gm; 17 routes each) |
| Unit suite | `npx vitest run tests/unit` (all files together) | 0 | 588 files passed; 7,137 tests passed, 1 skipped (no skip added by this branch) |
| nodead-home | `e2e-shard.mjs nodead-home` | 0 | 7 of 7 (desktop) |
| nodead-bell | `e2e-shard.mjs nodead-bell` | **1** | 6 passed, 1 failed: "it-bell-and-notices" (a sheet stays open and blocks the next bell click). See open items |
| nodead-dashboards | `e2e-shard.mjs nodead-dashboards` | 0 | 8 passed |
| nodead-clicks | `e2e-shard.mjs nodead-clicks --timeout=600` | 0 | 1,461 passed (3.8 h; the shard's default 75 min is too short on this machine) |
| leak-bank-hidden | `e2e-shard.mjs leak-bank-hidden` | 0 | 14 passed |
| leak-bank-action | `e2e-shard.mjs leak-bank-action` | 0 | 14 passed |
| core | `e2e-shard.mjs core` | **1** | 214 passed, 1 failed: "asks, hides amounts, and Escape stays signed in" (session reminder). See open items |
| golden hr and gm | `e2e-shard.mjs golden` | 0 | 2 of 2 (hr and gm unchanged; no golden file edited, no allow entry added) |
| blank, ratchet | `e2e-shard.mjs blank-ratchet --timeout=180` | 0 | 252 passed |
| blank, bank / najma / mirsal / elnilein | `e2e-shard.mjs blank-<tenant>` | 0 / 0 / 0 / 0 | 77 / 76 / 75 / 75 passed |
| fail-open | `e2e-shard.mjs failopen` (all sub-shards) | 0 | every sub-shard passed |
| Module-state audit | in the unit suite | 0 | no entry added |

Shard runs were sequential, one Playwright process at a time, `--workers=1
--trace off`, preview on port 4173 from this checkout's build.

## Changes in this session

- Command palette back to a static import; its openers stay with it
  (`paletteHooks.ts` removed). The lazy palette dropped keys typed straight
  after Ctrl+K, and `DensityApply` (inside the palette) was not restored after
  a reload.
- Time data loads at boot (main.tsx); the idle prefetch no longer loads it.
  The rail counts are computed once per data change, so the late load left
  them stale (Operations read 4 on Home where the stage-1 build reads 7); this
  made the golden walk differ.
- Test harness, not assertions: `tests/helpers/views.ts` loads every lazy
  view before a test draws it; the first-paint helper and the arabic-shell,
  tenants-three and no-animate tests render inside an awaited `act`, and the
  first-paint helper wraps the view in Suspense as App does. Without the
  awaited act, a page whose code is still arriving never resumes in jsdom.
- `e2e/sign-in-access.spec.ts`: the "Request access or a role change" button is
  looked up inside `main`. The open tab takes the page heading as its name, so
  the same words were also on a tab button after the page drew. Same action,
  same assertion, narrower locator.

## Open items (not fixed)

1. **core / session reminder.** `SessionReminder.tsx`'s `unmask` reads
   `hide.current`, a value set during render; when the warning ends in the same
   batch as the mask toggle, the mask is not undone, so "amounts hidden" stays
   on after Escape. It is a race in code that stage 1 also has: the candidate
   failed the same spec once in two standalone runs. Not fixed here: the fix
   needs a reducer action (for example "restore amounts only if hidden"), which
   needs an audit-coverage entry. Recommended as the next item.
2. **nodead-bell / IT.** The IT bell test fails in some full-file and shard runs
   (a notification sheet stays open and covers the bell). Standalone, it passed
   3 of 3 on this build and 3 of 3 on the candidate; the full file failed on the
   candidate too (manager once; IT and employee once). Flaky on both builds; not
   root-caused.
3. **Home time** is 33 ms over the 4,000 ms target (within noise). The first
   load is 0.17 MB over 1.9 MB. Both targets are not met.
4. The branch made two standalone runs while a shard was running (sign-in spec
   during the golden shard). Those results are not used as gate counts.

## Next performance step (route-level split), measured costs

Measured on this head (gzip, first load):
- Route chunk: 1,461,835 B (4,793,955 raw). Split by area (people, pay steps,
  operations, reports, setup, books, hiring), with route-level dynamic imports,
  so Home imports only what it renders.
- zod, in the company chunk: 75,937 B gzip (241,166 raw). Move it behind first
  use.
- Demo data adapter: 67,596 B gzip (196,713 raw). Keep only what Home draws on
  first paint; the rest behind idle.
- Also first load: index 84,975 B, react-vendor 67,418 B, route CSS 43,576 B.

Not measured: the saving from each split. Estimate from the file sizes above:
zod and the adapter together are about 143 KB gzip, which would take the first
load to about 1.93 MB if both moved off first paint.

## Not done

- Route-level split of the route chunk (above).
- zod and the demo adapter off first paint (above).
- English catalogues split per area (blocked by the en barrel in src/i18n/t.ts).
- The session reminder race (open item 1) and the IT bell flake (open item 2).
