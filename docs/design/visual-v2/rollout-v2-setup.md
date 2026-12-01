# Visual v2 roll-out: Setup (branch claude/v2-setup)

Branch `claude/v2-setup`, from `claude/visual-v2-foundation` (a228b51),
merged with `origin/claude/visual-v2-foundation` at b546d18 (merge 85bc603,
both sides kept). Controller rules applied: no text line removed, renamed,
split or merged; no element type changed and no wrapper added to pass a
check; a tile that links nowhere uses the flat variant (no Setup page
uses a StatTile); content does not clip.
Composition only: no shared kit, shell, rail, top bar, Home or shared
template was edited. No visible wording was added or removed in Setup.

## Pages done (composed from kit parts)

| Route | Change | Proof shots |
| --- | --- | --- |
| `#/setup` (Setup home) | each group a kit Card on the 12-column grid; rows 44 px links; status words as StatusChip; phone one column; no horizontal scroll at 390 px | desktop, phone, Arabic, dark (before and after) |
| `#/setup/rule-change` | Decision, The change and Notice blocks as kit Cards with SectionHeader titles on the grid; stage word as StatusChip; source line in the card | desktop, phone (before and after) |
| `#/setup/structure/holidays` | year list in a kit Card with SectionHeader; statuses as StatusChip | desktop, phone (before and after) |
| `#/setup/rules/...` status words | `StatusWord` renders StatusChip (official positive, secondary attention, unsourced critical, others neutral) | via the Holidays shot |
| `#/setup/privacy/run` (and Removal blocks) | `Status` in privacy/common renders StatusChip; RemovalTab and RemovalReport blocks as cards with rows 44 px | desktop, phone (before and after) |
| `#/setup/erp/erp`, `#/setup/erp/gl`, `#/setup/erp/teams` | preview blocks are kit Cards (`section`, no accessible name, as in the base) with SectionHeader; Teams articles keep their original markup (an extra card made the walk report dead tiles, so it was reverted) | gl and teams: desktop, phone (before and after) |

## Pages not done, and why

- Pages whose look comes from the shared FilterList, RecordTabs,
  SettingsPage, PageHead or ReportPage templates belong to the
  `claude/v2-templates` session (for example setup/access Users,
  Connections, Review, Data; setup/signing; setup/structure Checklists,
  Letters, Devices, SignOff, Exclusions, Documents, Kpis, Jobs; setup/rules
  RuleList, RuleSettings, RuleRecord, Screens; setup/privacy Requests,
  Register, Run list, Settings; setup/erp Erp; setup/more Connect;
  setup/migration Parallel and Fields; setup/wps-route; setup/auditor).
- Routers with no block of their own: SetupAccess, SetupPrivacy,
  SetupStructure, setup/more index, rule-change index, setup/erp index.
- setup/rules PayCalendar: its only block is MonthCalendar in ui/templates
  (shared, off-limits), so the calendar keeps its own surface.
- setup/access `Status` (setup/access/ui.tsx) is used by
  `accountant/Finance.tsx` and `reports/inspection/Remedies.tsx`, outside
  Setup. It was briefly changed to a StatusChip and then restored to the
  base, so those pages do not change look.
- Headline figures on the rule-change page sit in the shared ReportPage,
  so the rule-change page has no StatTile.
- Not checked: 375 px phone (only 390 px was shot), Arabic and dark shots
  for pages other than the Setup home.

## Kit gaps

- No 12-column grid component in the kit: each Setup page sets its own
  CSS grid (`setup/home/SetupHome.module.css`).
- The kit has no list-card primitive with a "All" action row; Setup rows
  are composed from LinkItem and Card.
- Timeline, EmptyArt and the chart kit are not used on Setup pages (no
  dated history or chart on the converted pages).

## Verification (real runs)

- `pnpm -r typecheck`: passes (exit 0).
- `pnpm lines`: passes ("line length ok"). The generated
  `apps/web/e2e-progress/` folder (git-ignored) had to be deleted before
  the gate passed, because the checker reads every .json in the tree.
- Full web unit suite (after the merge): 593 files passed, 7176 tests
  passed, 1 skipped (the skip predates this branch; no test was added,
  skipped, weakened or deleted). The ui-conformance ratchet is part of
  that suite and passed.
- e2e `setup` shard (after the merge): desktop 6 of 6 passed; phone 6 of
  6 passed.
- e2e `leak-bank-hidden`: 14 of 14 passed.
- e2e `nodead-clicks`: the full walk hit its 75-minute limit (410 passed,
  3 failed, 2509 not run). The three failures were the ERP Teams tiles
  (`#/setup/erp/teams`, pressable-looking cards with no target), fixed in
  `3c124ce`. The Setup slice of the walk (`--grep setup`) passed 72 of 72
  on desktop before the merge and again after it. The full walk was not
  rerun: it needs more time than this session had.
- e2e `golden` (hr and gm, after the merge): both fail on the text diff;
  removed lines 0 in both.
  Added lines, identical in hr and gm: "Work" and "Z" (the company monogram),
  each 10 times, from the foundation rail group label and company card
  (see `text-changes.md`). The Setup pages add no lines. The golden files
  were not edited and no allow entries were added. The controller regenerates
  the golden files.
- Not run: the e2e `ui-conformance` shard, the failopen shards, the
  remaining walks (nodead-bell, nodead-dashboards, nodead-home, blank-*,
  leak-bank-action, leak-najma, leak-mirsal, leak-elnilein).

## Proof

`docs/design/visual-v2/shots/v2-setup/`: `before-*` from the base build
(a228b51, served from a clean worktree) and `after-*` from this branch.
All 28 JPEGs are under 300 KB.

## Commits on this branch

- Setup home as kit cards on the grid
- Setup rule-change and structure blocks (checkpoint)
- Setup privacy, ERP preview and access blocks
- Keep the shared access Status unchanged
- Setup home rows wrap on phone
- ERP Teams articles keep their own card, no nested card
- Merge of origin/claude/visual-v2-foundation (85bc603)
- ERP preview block back to an unnamed section (no second region)

## Kit gap for the foundation session: local 12-column grid

Five Setup stylesheets each set their own 12-column grid with 24 px
gutters (`repeat(12, minmax(0, 1fr))`, `gap: var(--space-5)`), and a
child rule that spans the row or a fixed number of columns. The kit has
no grid primitive and no list-card primitive, so these are local copies.
Replace them with one kit primitive (a grid with 12 columns and a
`span` prop, plus a list card with rows at 44 px and an "All" header
action) in one pass.

| Class | File | Used by |
| --- | --- | --- |
| `.grid` (+ `.grid > *` full row) | `apps/web/src/setup/home/SetupHome.module.css` | `setup/home/SetupHome.tsx` |
| `.grid` (+ `.grid > *` full row) | `apps/web/src/setup/privacy/privacy.module.css` | `setup/privacy/RemovalTab.tsx` |
| `.more` (+ `.more > .panel` span 4) | `apps/web/src/setup/rule-change/rule-change.module.css` | `setup/rule-change/RuleChange.tsx` |
| `.twelve` (+ `.yearCard` full row) | `apps/web/src/setup/structure/structure.module.css` | `setup/structure/Holidays.tsx` |
| `.rest` (+ `.rest > *` full row) | `apps/web/src/setup/erp/erp.module.css` | `setup/erp/Erp.tsx` |

List rows (44 px, hairline between rows, a link or a plain row) are
local in the same files as `.list`/`.row` (SetupHome), `.rows`/`.row`
(privacy, rule-change) and `.row` (erp, structure).
