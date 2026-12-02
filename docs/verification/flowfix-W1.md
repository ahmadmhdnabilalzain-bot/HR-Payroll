STATUS: NOT DONE: 5 of the 11 failing runs still fail. Their cause is in apps/web/src/ui/templates (FilterList and the list row template), which this brief does not let me edit. Details are in the table.

# Flow fixer W1: report

Base: origin/claude/design-joined-c (3e7adf66). Branch: claude/flowfix-w1.
Brief: origin/claude/controller-briefs docs/briefs/FLOWFIX.md (and WORKER-RULES, RESTYLE).
Failing runs from: origin/claude/run6-s2, docs/verification/runs6/s2.md.

## Result per failing test

| # | Spec and test | Desktop | Phone | What the restyle changed | Where fixed, or why not |
|---|---|---|---|---|---|
| 1 | docread.spec.ts:95 "a picture says it could not be read" | PASS | not run (test skips phone) | The supplier check card was named "Supplier details to verify" by aria-labelledby. Its name contained the field label "Supplier", so getByLabel matched two elements. | Fixed: apps/web/src/docread/Review.tsx. The card no longer has a name; its heading stays, so the text test still passes. |
| 2 | exit-files.spec.ts:15 "exit-interviews-signatures-files-and-time-extras" | PASS (whole file also passes) | FAIL | Desktop: the "Minimum on shift" result card became a link, and its aria-labelledby name did not contain the visible text (axe label-content-name-mismatch). Phone: the "All N" segment chip sits in the Filter sheet, which is hidden on a phone. | Desktop fixed: apps/web/src/time/more/Cover.tsx (no labelledBy on the link card; its name is its visible text). Phone NOT fixed: cause in src/ui/templates/FilterList.tsx (phone filter sheet, popover). Pre-restyle: the restyle-w02 report says exit-files failed on the base build. |
| 3 | papers.spec.ts:22 "letter-requested-then-signed-by-the-general-manager" | FAIL | FAIL | Each row's first cell holds a link to the document, nested inside the row link. The row link's centre point lands on the document link, so a click opens the document viewer (#/doc/letter/...), which has no switch button. | NOT fixed. Cause in src/ui/templates/templates.module.css: the rule `.row[data-linked] .cellMain a:not(.rowOpen)` lifts the nested link above the stretched row link (line ~614). The old templates had no such rule, so this is restyle-caused. Measured: row box 265..399 x 495..571, the nested link covers y 495..534, and the centre is y 533. |
| 4 | recruiting.spec.ts:24 "HR runs a candidate from added to onboarding" | PASS (whole file: 6 passed) | PASS (whole file: 4 passed, 2 skipped) | The History panel was a section named by its card, not an aside named "History" (the test needs complementary role). | Fixed: apps/web/src/item/History.tsx. Wrapped in an aside named by its heading; the card inside has no name. |
| 5 | recruiting.spec.ts:250 "every recruiting screen is free of axe violations and of sideways scroll" | PASS | PASS | Pool page: the page section and the inner card were both named "Pool" (landmark-unique). Referrals: the card and its form were both named "Refer someone". | Fixed: apps/web/src/recruiting/Pool.tsx. Each landmark has one name. My own check of all 13 listed screens (axe and scrollWidth) at 1280 and 360 px finds no violations and no sideways scroll. |
| 6 | esign-d5.spec.ts:97 "the employee's Documents to sign and the To sign count on Home" | not in run | FAIL | The "To sign" segment is in the phone Filter sheet (src/ui/templates/FilterList.tsx). | NOT fixed; src/ui cause. Pre-restyle: restyle-w02 report says esign-d5 phone failed on the base build. |
| 7 | expiry-papers.spec.ts:20 "hr-starts-a-renewal-from-the-one-feed" | not in run | FAIL | The "Labour cards" segment is behind "Filter" on a phone (src/ui/templates/FilterList.tsx). | NOT fixed; src/ui cause. Pre-restyle: restyle-w02 report says expiry-papers phone failed on the base build. |

## Summary of what I believe predates the restyle

- exit-files phone, esign-d5 phone, expiry-papers phone: predate the restyle. restyle-w02-report.md records them failing on origin/claude/join-final (the pre-restyle base). The phone filter sheet is still the cause.
- exit-files desktop: the link-card name came from the restyle (the card did not exist as a link before). Fixed.
- papers (desktop and phone): restyle-caused. The old template had no `data-linked` nested-link rule.
- recruiting and docread: restyle-caused names (fixed).

## Owner decisions needed (src/ui, not editable under this brief)

1. src/ui/templates/FilterList.tsx and templates.module.css: on phones (max-width 760px) the segment chips live only inside the Filter popover. The old template showed them in the toolbar. Three failing specs need them visible or the test changed to open the sheet first. Decide which.
2. src/ui/templates/templates.module.css line ~614: the nested-link lift `.row[data-linked] .cellMain a:not(.rowOpen)` puts the document link over the centre of the row link. Options: move the document link out of the row's main cell, or make the centre point clear of it. Either is a template or page-layout decision.

## Proving it: runs and exit codes

- Preview server: `E2E_PORT=4330 node scripts/e2e-shard.mjs serve`; rebuilt after the edits (stop, then serve).
- Desktop and phone runs: `pnpm exec playwright test --trace off --workers=1 --project=<p> <file> -g "<title>"`.
  - docread (desktop, the picture test): exit 0, 1 passed.
  - exit-files (desktop, -g "exit-interviews"): exit 0, 1 passed.
  - exit-files (phone, -g): exit 1, the "All N" chip timeout (src/ui cause, see above).
  - recruiting (desktop and phone, -g "HR runs a candidate"): exit 0, 1 passed each.
  - recruiting (desktop and phone, -g "axe violations"): exit 0, 1 passed each.
- Whole spec files: recruiting.spec.ts desktop exit 0 (6 passed); phone exit 0 (4 passed, 2 skipped). docread.spec.ts desktop exit 0 (11 passed, 1 skipped). exit-files.spec.ts desktop exit 0 (1 passed); phone exit 1 (the same chip timeout).
- `pnpm -r typecheck`: exit 0.
- `pnpm lines` (repo root): exit 0, "line length ok (max 80)".
- Unit tests for the changed folders (docread-extract, docread-hostile, docread-rules, item-page, item-render, recruiting, shifts, time-finish): `pnpm exec vitest run`, exit 0, 8 files, 119 tests passed.
- Not run: papers, esign-d5 and expiry-papers specs (their remaining failures are in src/ui, so I did not change their folders); the golden and link-walk shards (brief says do not run them).

## Other notes

- No spec, helper, golden file, allow-list or baseline was edited.
- No figure, guard or masking rule was changed.
- Product text is unchanged; no new strings were added.
- `apps/web/src/ui` was not edited.

## Rerun after the base moved (controller note)

- Merged origin/claude/design-joined-c (c495ec1b, the released line) into the branch. No conflicts. `pnpm install --frozen-lockfile` ran; the preview server was rebuilt.
- No failing test was fixed by the merge alone. The same results as before:
  - PASS: docread picture (desktop, exit 0); exit-files desktop (exit 0); recruiting "HR runs a candidate" (desktop and phone, exit 0); recruiting "axe violations" (desktop and phone, exit 0).
  - FAIL, same causes as above: exit-files phone ("All N" chip in the phone filter sheet); papers desktop and phone (the "Demo: switch to" button is never reached because the row click opens the document viewer; nested-link rule in src/ui); esign-d5 phone ("To sign" chip); expiry-papers phone ("Labour cards" chip).
