# Visual v2: shared templates roll-out report

Branch `claude/v2-templates` (based on `claude/visual-v2-foundation`).

Status: NOT READY: the after shots were not taken; the full unit suite did
not finish on the final tree; `pnpm -r typecheck` ran on the tree before the
last two template fixes; e2e shards (core, people, pay), nodead walks,
overlap check, leak-bank-hidden and the golden diff were not run; SettingsPage
is partly done (see below).

## Per template

| Template | Commit (merged) | What changed | Not done |
| --- | --- | --- | --- |
| PageHead | b505d46 | Head CSS only: 12 px crumbs, actions right-aligned, title colour | Status pill beside the title (styles live in PageHeader.module.css, outside scope); 24 px gap not checked on every page |
| SettingsPage | e3ede34 | Groups with inset lists are bordered cards; 44 px row actions | Left section list (needs in-page navigation: a behaviour decision); phone select (new control); save bar pinned to card foot (Save lives in the edit sheet); field font is 17 px, not 16 px (16 px is not a type token) |
| RecordTabs | 5c6dd8b | Record header card; tabs scroll sideways on phones, never wrap; figures and next-action as cards; history rail | Half-width cards in the 12-column grid (cards span full row; needs page changes); no 375/1280 px visual check |
| Empty, Loading, PageFoot | 9db4e59 | Empty state is a card; Loading is a card with 44 px static skeleton rows (shimmer off for this state only); PageFoot footer strip in 12 px (`--text-2xs`) | Empty state has no icon chip when no art is passed (existing test forbids an svg there); other skeletons still shimmer (kit primitive) |
| FilterList | 43485e5, a86f01e, e378332, 1722df2 | Flat kit card with header (count, search and filters in one row, primary action), footer with count and PageFoot; phone "Filter" sheet (popover); row is no longer a link: the first cell's link stretches over the row (`::after`), other cell links sit above it | Card title is plain text, so the page title appears twice (the controller's open owner decision); no 375/1280 px, Arabic or dark visual pass |

## Gates

- `pnpm lines`: passes (max line 80), last run on 1722df2.
- `pnpm -r typecheck`: exit 0 (run before the FilterList title fix e378332 and the row change 1722df2; `apps/web` `tsc --noEmit` rerun after each: exit 0).
- Unit suite, targeted: style-rules, ui-conformance and 12 list and row
  files, 194 tests passed (after 1722df2).
- Unit suite, full: NOT COMPLETE. The first full run had 4 failures, all 5 s
  timeouts in `tests/unit/labour-render.test.tsx`, caused by the duplicate
  page heading ("Site crews" matched twice). Fixed in e378332; that file then
  passes (12 of 12). Two later full runs were cut off before printing a
  summary (their logs stop with no EXIT line), so the full-suite exit code is
  not known.
- ui-conformance: passes in the targeted run.
- e2e shards (core, people, pay), desktop and phone: NOT RUN.
- nodead walks, overlap check, leak-bank-hidden: NOT RUN.
- golden hr and gm: NOT RUN. Known text changes that the golden diff will
  show: FilterList now always renders the "shown" line (`tpl.shown`) on list
  pages where it previously rendered only with a toolbar. Removed lines: not
  verified (expected 0 by design; not measured). Added lines: not measured.

## Shots

- BEFORE: 14 JPEGs in `docs/design/visual-v2/shots/v2-templates/`
  (`before-*`), each under 300 KB, from the untouched base. Pages: People
  list, Loans list, empty list, person record, loan record, Setup company
  (desktop and phone, English); People list dark; person record Arabic.
- AFTER: NOT TAKEN. The script `docs/design/visual-v2/shoot-templates.mjs`
  is ready for `after`.

## Process notes

- A preview server from the before worktree (port 4621) was still running
  after the before shots; it was stopped before the e2e step.
- One subagent made a `create_session` call with no parameters; the
  permission check denied it. Nothing was created.

## Open items (in order)

1. SettingsPage: decide on the section list, the phone select and the pinned
   save bar (each changes behaviour or needs in-page navigation).
2. FilterList: decide whether the card header shows the title (duplicate of
   the page title) or only the count.
3. Run the full unit suite to an exit code.
4. Take the after shots (`shoot-templates.mjs after`).
5. Run e2e shards core, people, pay (desktop and phone), nodead, overlap,
   leak-bank-hidden and golden hr and gm; record removed and added golden
   lines separately.
6. Status PageHead pill beside the title (needs PageHeader.module.css, out of
   the template scope).
