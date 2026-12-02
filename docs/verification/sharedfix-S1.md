STATUS: DONE

# Shared-pieces fixer S1: ui/templates faults from the page fixers

Branch: `claude/sharedfix-s1`, base `origin/claude/design-joined-c`
(ddb57da3). Only files under `apps/web/src/ui` were edited:
`templates/templates.module.css` (faults 1 to 3) and
`templates/guide.module.css` (fault 4). No tests, goldens or allow-lists
were touched. Screenshots were taken for review and are not committed.

## Faults

| # | Fault (as reported) | What I saw | What changed (file) | Pages looked at after (1440 x 900 and 390 x 844 unless noted) |
|---|---|---|---|---|
| 1 | FilterList: avatar / FaceWithGrade overlaps the name at 1440 | The first cell's link was a block box, so the flex gap never applied: the face ended where the name began (measured: face 169 to 205 px, name from 205 px, zero gap). On a phone the name touched the monogram. | `templates/templates.module.css`: `.rowOpen` is now a flex row with `gap: var(--space-3)` and `min-inline-size: 0`. Commit 088e9515. | `#/pay-run/fines` (1440 and 390), `#/people/requests/access` (1440), `#/people/papers/requests` (1440), `#/fleet/fines` (1440), and as same-template regression checks `#/pay-run/expenses` (1440) and `#/pay-run/settlements` (390). Not separately reviewed after the fix: `#/pay-run/loans` (screenshot taken at 1440, looked at only for layout) and `#/people/requests/travel` (screenshot taken, not reviewed). Name and face now sit side by side with a gap. |
| 2 | FilterList: fixed 216 px action column puts Open / Upload renewal / Share out of step with rows (`#/people/papers/expiring`, 1440 and 390) | Three wrapped buttons (Open, Start renewal, Share with PRO) stacked to about 150 px per row, so each row's buttons sat half over the next row. Measured button widths 71 + 127 + 125 px plus gaps: about 347 px needed for one line. | `templates/templates.module.css`: `.actRow` columns are now `minmax(0, 1fr) minmax(216px, 384px)` and `align-items: stretch`; `.rowActs` gets `align-self: center`. The action column is the same width on every row of a list and takes the width its buttons need (up to 384 px); narrower, the buttons wrap inside their column and the row grows with them. Commit e6b8584c (width set in a later commit on the same branch, see log). | `#/people/papers/expiring` (1440 and 390: buttons now on one line beside each row on desktop; phone aligned), `#/pay-run/fines` (1440), `#/people/requests/access` (1440), `#/pay-run/loans` (1440), `#/pay-run/revisions` (390). `#/pay-run/corrections` was taken at neither width and is not reviewed. |
| 3 | ReportPage: on the phone a column runs past its card and text is clipped (`#/people/growth/performance` "0 done, 4 on track"; `#/assets/report` codes squeezed) | The phone rules reflow each report row to label and value lines, but `.table` still had `min-inline-size: 560px` below 560 px, so every row was 560 px wide inside a 358 px card and its right-hand values were cut off. | `templates/templates.module.css`: in the `max-width: 560px` block, `.table { min-inline-size: 0 }` (the phone reflow now fits the box; a cell that cannot break still scrolls inside `.tableScroll`). Commit 86bc8d30. | `#/people/growth/performance` (390), `#/assets/report` (390), `#/ledger/trial` (390), `#/sales/aging` (1440). Desktop tables unchanged (the rule is inside the 560 px query). The 1440 view of the two named pages was not reviewed separately. |
| 4 | Guide: heavy black top border on the empty-state card (`#/exppolicy/breaches`, `#/intranet/pages`, `#/pay-run/gm`, `#/absence`, `#/schedule/list`) | `border-block-start: var(--rule-w, 2px) solid var(--color-text)` drew a 2 px ink rule on the top edge. | `templates/guide.module.css`: the card takes the kit card's frame, `border: 1px solid var(--card-line)` and `border-radius: var(--radius-card)`. No dark rule. Commit fb31c018. | `#/exppolicy/breaches` (1440), `#/pay-run/gm` (1440), `#/intranet/pages` (390), `#/absence` (390), `#/schedule/list` (1440, taken; not separately reviewed). |

## Trade-off to decide (fault 2)

The action column is wider than before on lists whose rows have no buttons. Because the column width is set per list, a list with
no buttons (`#/pay-run/loans`, `#/pay-run/corrections`, `#/pay-run/revisions`) now keeps an empty 384 px column at 1440, and names
and roles wrap onto two lines (for example `#/people/requests/access`, `#/pay-run/loans`). The option that avoids this is to
let the template know whether any row has buttons and only then widen the column; that is a TSX change in `FilterList.tsx`.
I did not make it in this pass.

## Checks (real exit codes)

- `pnpm -r typecheck` : exit 0 (all workspaces "Done").
- `pnpm lines` (after `rm -rf apps/web/e2e-progress`) : exit 0 ("line length ok (max 80)").
- `cd apps/web && npx vitest run` on the files that name FilterList, ReportPage, Guide, the kit and the templates:
  `tests/unit/guide-titles.test.ts`, `tests/unit/report-page-framed.test.tsx`, `tests/unit/crm-reports-render.test.tsx`,
  `tests/unit/kit-card-names.test.tsx`, `tests/unit/kit-container.test.tsx`, `tests/unit/kit-empty-art.test.tsx`,
  `tests/unit/kit-informational.test.tsx`, `tests/unit/kit-tabs.test.tsx`, `tests/unit/kit-timeline.test.tsx`,
  `tests/unit/ui-kit.test.tsx` : exit 0 (10 files, 75 tests passed).
- `tests/unit/ui-conformance.test.ts` : exit 1, 2 failed / 4 passed. This is not caused by this change: the same two
  assertions fail on the untouched base `origin/claude/design-joined-c` (checked in a clean worktree, exit 1). They concern
  Suspense use in `src/me/MyPayslips.tsx` and `src/time/extra/MyTimeCard.tsx` and a baseline entry that now passes. Those files
  are outside `apps/web/src/ui`, so I did not touch them and did not edit the baseline.
- Not run: the e2e shards (this brief covers unit tests, typecheck and lines only). The preview server was on port 4300 for the
  screenshots and was stopped afterwards.

## Not done / out of scope

- Fault 2 trade-off above (needs a decision or a TSX change in `FilterList.tsx`).
- The ui-conformance failure above (pre-existing, outside ui).
