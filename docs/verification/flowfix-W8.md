STATUS: DONE

# Flow fixer W8: ui-conformance "D template: <role> screens keep the checklist"

- Branch: claude/flowfix-w8
- Base: origin/claude/design-joined-c at 3e7adf66, then merged origin/claude/design-joined-c at c495ec1b (the controller's note said the base moved; merged with no conflicts, rebuilt, re-ran everything below). Merge commit 9b245be2.
- Shard: ui-conformance, spec e2e/ui-conformance.spec.ts:56. The spec measures only the desktop project (1440 x 900); on phone it is skipped by design (`test.skip(info.project.name !== "desktop")`), so phone is "skipped", not run.
- Baseline and allow-lists: not edited (tests/unit/ui-conformance.baseline.json untouched). No spec or helper edited.

## Failing entries (desktop) and what the restyle had changed

Entry counts are the failing items in the test's `worse` array. The runner report said hr 18, employee 5, and so on; those numbers count the Playwright diff lines including the `Array [` and `]` wrappers. The real counts are hr 16, employee 3, sales_manager 3, sales_rep 3, service_agent 3, service_manager 3.

| Entry (role, page) | What the restyle had changed | What was put back (file) |
|---|---|---|
| hr: `#/: sidetab span` (Home, pay-run hero bar) | The ready segment of the pay bar carried a 3 px side border. | Border removed; `src/home/PayRunHero.module.css` |
| hr: `#/bankchan: sidetab p` (salary file note) | `.note` had a 3 px attention side border. | Border removed; `src/bankchan/bankchan.module.css` |
| hr: `#/pay-run/corrections`, `#/pay-run/gate/what-if`, `#/paypolicy: sidetab p` (no-manual-edits line) | `.goes` (shared by NoManualEdits and GoesIntoLine) had a 2 px info side border. | Border removed; `src/hrflags/flags.module.css` |
| hr: `#/ledger/feed: buttons raw button "Explain…"` (x10) | Explain was a raw `<button>` with its own class, not the shared button vocabulary. | Now the shared `Button variant="quiet"` (44 px, same label and aria-label); `src/bankfeed/FeedPage.tsx`, its dead CSS removed from `src/bankfeed/feed-page.module.css` |
| hr, employee, sales_manager, sales_rep, service_agent, service_manager: `flat shadow on div` (record heads, cards on RecordTabs pages: appraisal, calibration, nine-box, outcomes, reports, team overview and sites, setup jobs and KPIs, my profile, my appraisal) | The shared RecordTabs card surfaces (`.recordHead`, `.past`, `.asideFigures`, `.asideBlock`) kept `--elev-1`; a flat card has no shadow. | Shadow removed; `src/ui/templates/templates.module.css` (shared piece, see below) |
| hr, employee, sales_manager, sales_rep, service_agent, service_manager: `sidetab li` (my appraisal history timeline) | The RecordTabs timeline drew its rail as a 2 px side border on each item. | Rail is now a 2 px hairline pseudo-element (the kit Timeline does the same), the content keeps the same 2 px indent; `src/ui/templates/templates.module.css` (shared piece) |

## Shared piece (src/ui/templates) and the check on other pages

The cause is shared (every RecordTabs page, every role), so the fix is in `src/ui/templates/templates.module.css`, which the brief allows for this task only. Before and after on the base build (port 4802) and on this build (port 4801), at 1440 x 900 and 390 x 844, on the pages that use the same piece:

- `#/me/appraisal` (uses the timeline and the head card), 1440: viewed, before and after. The head card's resting shadow is gone and the layout is unchanged.
- `#/people/team/overview` (head card), 390: viewed, before and after. Identical apart from the removed shadow.
- `#/me/profile` and `#/setup/structure/jobs`, 1440 and 390: screenshots taken before and after; the same change applies. I did not look at each pair closely; say so if you want them checked.

Screenshots are in the scratchpad, not committed.

## Results after the fixes (merged build, desktop)

| Test | Result |
|---|---|
| `D template: hr screens keep the checklist` (desktop) | passed (4.6 min) |
| `D template: employee screens keep the checklist` (desktop) | passed |
| `D template: sales_manager screens keep the checklist` (desktop) | passed |
| `D template: sales_rep screens keep the checklist` (desktop) | passed |
| `D template: service_agent screens keep the checklist` (desktop) | passed |
| `D template: service_manager screens keep the checklist` (desktop) | passed |
| `e2e/ui-conformance.spec.ts` whole file (desktop, all 9 role tests, incl. branch_manager, it, gm) | 9 passed, exit 0 |
| Phone project | skipped by the spec (desktop-only, 1440 measure) |

## Real exit codes (merged build, 9b245be2 + fixes)

- `pnpm -r typecheck`: 0
- `pnpm lines` (from repo root): 0
- `npx vitest run` for bankchan-render, bankfeed-rules, hrflags-render, hrflags, kit-timeline, home-board, builder-feed, setup-record: 0 (8 files, 100 tests)
- Playwright per role and whole file: 0 each (after the merge rebuild)

Baseline before the fixes (the same checklist, pre-merge build): hr exit 1 (16 entries), employee/sales_manager/sales_rep/service_agent/service_manager exit 1 (3 entries each).

## Not done / notes

- Not run: the `golden`, `leak-bank-hidden` and link-walk shards, per the brief's "do not run whole shards".
- The unit tests run cover the touched folders only. No unit test asserted the removed borders, shadows or the Explain button's class, so nothing was changed in unit tests.
- The `Explain` control now uses the kit quiet button, so its look changes slightly (underline style, same 44 px tap target).
- Side-tab accent borders were removed, not re-drawn as pseudo-elements, because the design program (docs/design/2026-11-30-ui-program.md) says side-tab accents are removed.
