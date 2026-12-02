STATUS: NOT DONE: 2 of 6 fixed; 4 need a decision (clock-geofence spec and product disagree; see rows 2-5)

Flow fixer W2. Branch claude/flowfix-w2, base origin/claude/design-joined-c (3e7adf66 at start).
Runner report: docs/verification/runs6/s3.md on claude/run6-s3 (commit tested 8df67a34, an ancestor of the base).
Server: `node scripts/e2e-shard.mjs serve` on E2E_PORT=4182 (built from this checkout). Stopped at the end.

## Per failing test

| # | Test (spec:line) | What the restyle changed | What was put back (file) | Desktop | Phone |
|---|---|---|---|---|---|
| 1 | attendance-pay.spec.ts:42 back from long leave: record a return | The "Long leave starts at" field was inside a `<section>` labelled by the same heading text, so `getByLabel` matched the section and the number field (2 elements). | `apps/web/src/resume/Page.tsx`: the policy card is a plain container (no `as="section"`, no `labelledBy`). The heading stays; the number field keeps its label. | PASS | PASS |
| 2 | clock-geofence.spec.ts:54 switch-off-keeps-the-default-clock-in-story | NOT FIXED. The employee's first-use sheet no longer shows "Provisional wording. Not reviewed by counsel." This was a deliberate change, commit 4779e2aa9 ("counsel note moved to Setup"), recorded in docs/design/visual-v2/text-changes.md rows 28 and 40. The unit test apps/web/tests/unit/clock-notice-sheet.test.tsx asserts the counsel note is never shown in any capture mode. The spec was not updated for this and still expects the line and an "Agree and continue" button. | Nothing. Putting the line back would reverse that decision and break the unit test. Needs the owner or controller to say which is right. | FAIL (Provisional wording not found) | FAIL (same) |
| 3 | clock-geofence.spec.ts:67 geofence-180m-outside-is-refused-when-company-refusal-is-on | NOT FIXED, and not caused by the restyle. The refusal toggle has always been on the Feature switches row of the geofence feature (old look and current: `FeatureRow.tsx`, data-testid geo-refuse, same wording "Refuse outside the site: off (turn on)"). `WorkSites.tsx` says the refusal "is switched on the feature's Setup row". The spec expects the toggle on #/time-off/work-sites, which is the design of branch origin/claude/c5-geofence-alt. Adding a second toggle would be a new control, not a put-back. | Nothing. | FAIL (geo-refuse not found on work-sites) | FAIL (same) |
| 4 | clock-geofence.spec.ts:92 a-reason-rule-asks-for-a-reason-before-the-clock-in | NOT FIXED, and not caused by the restyle. The per-site rule select ("Rule for Head office": block / ask for a reason / allow and flag) exists only on origin/claude/c5-geofence-alt. Neither the old look (release-candidate-3) nor this branch has it. The clock sheet asks for an away reason only when geofence is off (`needAway = !geoOn && ...` in `Sheets.tsx`, same in the old look). | Nothing. | FAIL (selectOption 'Rule for Head office' timed out) | FAIL (same) |
| 5 | clock-geofence.spec.ts:131 the-register-filters-outside-the-site-with-a-count | NOT FIXED, same cause as row 4. The spec selects "Allow and flag for HR" on the same missing per-site rule select before clocking in. | Nothing. | FAIL (same) | FAIL (same) |
| 6 | planning-wp25.spec.ts:9 propose, sign off as a batch, see it in salary revisions, then the budget and forecast | The pools section heading in the compensation screen was `SectionHeader level={3}` directly under the page h1, so heading levels skipped (axe `heading-order`). | `apps/web/src/reports/planning/Compensation.tsx`: `SectionHeader level={2}` (the kit only changes the tag, not the look). | PASS (4 of 4 runs after the fix; see note) | PASS |

Note on row 6, desktop: the first two desktop runs after the fix failed on axe `color-contrast` (3.75 to 4.13:1) on the rolling money figures ("AED", ".00") inside the pools card. The figures are drawn by `apps/web/src/ui/Rolling.tsx` and `apps/web/src/ui/Money.module.css`. Those are in apps/web/src/ui, which this brief does not allow me to edit, so this is reported, not fixed. The next four desktop runs (the full spec file once, and the single test three times) passed, so it looks intermittent (the figure is mid-roll at scan time). Owner of apps/web/src/ui should check the muted colour token used for `.cur` and `.frac` in Money.module.css against 4.5:1 on white.

## Checks (real exit codes)

- `pnpm -r typecheck`: exit 0
- `pnpm lines` (repo root): exit 0 ("line length ok (max 80)")
- `pnpm vitest run tests/unit/resume.test.ts tests/unit/attpay-render.test.tsx tests/unit/boundaries.test.ts` (apps/web): exit 0, 3 files, 19 tests
- `pnpm vitest run tests/unit/planning-wp25.test.ts` (apps/web): exit 0, 2 tests
- `e2e/attendance-pay.spec.ts` full file: desktop exit 0 (3 passed); phone exit 0 (3 passed)
- `e2e/planning-wp25.spec.ts` full file: desktop exit 0 (2 passed); phone exit 0 (2 passed)
- `e2e/clock-geofence.spec.ts` full file: desktop exit 1 (1 passed, 4 failed: rows 2-5); phone exit 1 (1 passed, 4 failed: rows 2-5). The passing test is work-sites-page-is-reachable-by-hr-only.

All runs used `--trace off --workers=1` on this checkout's build.

## Not changed, and why

- No spec, helper, golden file, allow-list, baseline or unit test was edited.
- No file under apps/web/src/ui, shell, nav, demo, theme or i18n was edited. The contrast finding in row 6 is in ui and is reported above.
- The golden walk was not run (out of scope for this brief). The two edits change markup only: no visible text changed, so the golden text files should not move. Please confirm with the golden shard.

## Decisions needed (controller)

1. Row 2: restore the counsel line ("Provisional wording. Not reviewed by counsel. Questions for counsel: ...") on the employee's first-use sheet? The owner's restyle decision (commit 4779e2aa9) removed it and moved it to Setup; the unit test asserts it stays off. If the owner wants it back, the unit test and `clock.spec.ts` line 199 must change with it.
2. Rows 3-5: which geofence design is the product? The spec wants the c5-geofence-alt design (refusal toggle on the work-sites page, per-site rule with ask-for-a-reason). The product on this branch (and the old look) has one rule for every site, refusal on the Feature switches row, and no reason prompt. Pick one, then either the spec or the product changes. I did not build the per-site rule, because it is a feature, not a restyle fix.
