STATUS: NOT DONE: 2 of 3 failing tests are caused by the shared group tab strip (apps/web/src/shell/GroupTabs.tsx, off-limits to this brief); test 1 is fixed.

Base: claude/design-joined-c at e5ba8cd2 (the commit run7 tested). Branch: claude/flowfix-w11. Commit: 2779fc05 (fix), plus this report.

## Failing tests

| # | Test (spec:line) | What the restyle changed | What I put back (file) | Desktop now | Phone now |
|---|---|---|---|---|---|
| 1 | e2e/no-dead-dashboards.spec.ts:142 hr-dashboard-and-owner-brief-have-no-dead-clicks | The dashboard panel moved `data-href` and the whole-panel press from the `<section>` onto an inner `<div>`, and the panel note lost its class. The check looks for `section[data-href]`, so it found no panel and no chart (`panel 0, chart 0`), and the count failed (23 of 25). Fix: the `<section>` is the press target again (data-href, onClick, aria-labelledby); the kit Card is its surface inside it; the note keeps its `panelNote` class. | apps/web/src/reports/dash/Panel.tsx; apps/web/src/reports/dash/dash.module.css (`.panel[data-href]` cursor and hover rules moved from `.panelBody` to `.panel`; `.panelCard`, `.panelNote` added) | PASS (exit 0, whole file: 8 passed) | Skipped by the spec's own laptop guard (not run) |
| 2 | e2e/perf-arabic.spec.ts:68 performance pages in Arabic: lines wrap inside the screen | NOT FIXED here. Cause is the group tab strip in the shell: the 21 tabs of the People group sit in one row. At 1280 px the Arabic row runs past the window's left edge (tabs at x -1549 to -1476); on the phone the row scrolls sideways inside its own box (scrollWidth 2541 in a 328 px box). The edge check exempts a scroller only when its ancestor has role "tablist", and the strip does not. | None. Checked every perf page (`#/perf-extras`, `pip`, `feedback`, `feedback/give`, `competency`, `competency/assess`, `values`, `values/manage`) at 1280 and 360 px with the shell strip excluded: 0 items past the edge, no sideways page scroll. The perf folders need no change for this test. | FAIL (exit 1), on `extras: text past the window edge` | FAIL (exit 1), same message |
| 3 | e2e/perf-competency.spec.ts:64 HR adds a competency with four levels | NOT FIXED here. After save, `getByText("Planning").first()` matches the closed "More" list of the same shell strip, the hidden link "Compensation planning" (`#/reports/comp-plan`), which comes first in the DOM; the test waits for it to be visible and it is hidden. Desktop folds 14 tabs into "More" (both English and Arabic); phone does not. | None in the perf folders (the new competency is saved correctly; the locator is the problem). | FAIL (exit 1), `expect(locator).toBeVisible()` on getByText('Planning').first() | PASS |

## Shell changes needed (outside this brief; not edited)

- apps/web/src/shell/GroupTabs.tsx, `MoreTabs`: the closed "More" list is always in the DOM with the `hidden` attribute. Render the list only while open (`{open && (...)}`), keeping aria-controls on the button. That removes the hidden "Compensation planning" match for test 3.
- apps/web/src/shell/GroupTabs.module.css and tabFit.ts: (a) in Arabic on desktop the shown tabs overflow the window's inline-start edge, so the fold does not keep the row inside the window; (b) on the phone the row is a sideways scroller inside its box, which the edge check flags. Either make the phone row fold into "More" like desktop, or otherwise keep every tab inside the window. Test 2 needs (a) and (b) fixed.
- The spec's role="tablist" exemption is not a fix for links in a nav strip; do not add the role just to pass the check.

## Other tests run (real exit codes)

- `pnpm lines` (repo root): exit 0, "line length ok (max 80)".
- `pnpm -r typecheck`: exit 0 (apps/mobile, packages/api, apps/web: Done).
- `npx vitest run tests/unit/dashboards-d3.test.ts`: exit 0, 22 passed.
- `npx vitest run tests/unit/checks-wp.test.ts tests/unit/tenant-say.test.ts tests/unit/route-guard.test.ts`: exit 0, 27 passed.
- `E2E_PORT=4191 node scripts/e2e-shard.mjs serve`: exit 0, built and served this checkout.
- `playwright test --trace off --workers=1 e2e/no-dead-dashboards.spec.ts`: exit 0 (8 passed desktop, 8 skipped phone by guard).
- `playwright test --trace off --workers=1 e2e/perf-arabic.spec.ts`: exit 1 (2 passed, 2 failed: desktop and phone on test 2; the edge-check self test passes).
- `playwright test --trace off --workers=1 e2e/perf-competency.spec.ts`: exit 1 (15 passed, 1 failed: desktop test 3; phone passes all 8).

## Not done / not run

- Screenshots (not required for a flow fix).
- Golden, leak-bank-hidden and the other shards: not run (brief: do not run whole shards). No text or figure changed, so no golden line moved.
- No spec, helper, unit test, golden file, allow-list or baseline was edited.
- Money masking, guards and refusals in Panel.tsx are unchanged; the only logic change is which element carries data-href and onClick.
