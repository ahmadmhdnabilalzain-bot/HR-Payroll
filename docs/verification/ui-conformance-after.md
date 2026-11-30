# UI conformance, after the long-tail pass (30 Nov 2026)

Re-audit command (any time, from the repo root; about 8 minutes):

    scripts/heavy.sh node scripts/ui-conformance.mjs --json \
      docs/verification/ui-conformance.latest.json --list

then `cd apps/web && ../../scripts/heavy.sh pnpm exec vitest run
tests/unit/ui-conformance.test.ts`. A new screen that fails a rule
must be migrated (shared PageHead, Empty, Loading/Skeleton, hairline
rules); `UI_CONFORMANCE_WRITE=1` only drops entries that now pass.

Result: 352 routed screens, 254 conform, 98 do not (before: 0 of 342).
Baseline 98 entries, each with a reason. What is left, by check:
data lines that begin "No ..." read as empty states (about 50, the
golden wording stays); amounts inside prose or table cells (13); one
word filter chips and raw chips on boards (16); two filled buttons or a
bespoke head on a few pages; a Home crumb for seat views.
Not done: Arabic for the Intel module strings (70 files of English
literals); the 360 and 768 walk; screenshots for the other areas.
Checks that passed: `pnpm lines`, `pnpm -r typecheck`, unit tests (3047),
shards ui-conformance, golden (regenerated, see
golden-regeneration-2026-11-30.md), nodead-home, -dashboards, -bell.
