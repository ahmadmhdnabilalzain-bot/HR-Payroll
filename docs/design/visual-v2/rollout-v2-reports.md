# Visual v2 roll-out: Reports and insights (rollout-v2-reports)

Branch `claude/v2-reports` (from `claude/visual-v2-foundation` c7f9938).
Verified against the gates below on this branch. Nothing deployed, no pull
request. Shared files were not edited (kit, shell, rail, top bar, Home,
FilterList, RecordTabs, SettingsPage, PageHead, goldens, allow-lists).

## Pages

Route counts: 41 routes in `reports-routes.json`.

### Converted in this pass (verified by shot and gate)
- ask: the title row is a kit `SectionHeader` (same id and text; the page
  title already names it, so the header stays visually hidden there).
- dashboard-hr, dashboard-exec: tiles on a 12-column grid (four across from
  900 px, two by two below, money tiles full width at 560 px and under);
  panels on the grid (full width for the items list and the change bars,
  side by side from 900 px for the others); panel titles are `SectionHeader`
  with the same ids and strings. The trend and cost panels keep `wide`: the
  change bars drop their value labels below 56 px per month, so the
  side-by-side layout had removed figures (fixed in this pass, see golden).

### Already converted before this pass (framed `ReportPage`, checked)
- summary, departments, nationality, documents, files: table in a kit Card,
  sticky header, scroll inside the card; source line in the card footer.
- trend, variance, overtime, headcount, leave: figure as a StatTile; chart
  and table in Cards.
- gratuity-liability, employer-cost, forecast, loans, it-dashboard (no pay
  on this page): framed, money through Money.
- cost-budget: department tabs scroll sideways on phone (was wrapping);
  `.links` in planning.module.css only (Compensation does not use it).
- workforce-plan: framed table done; notes block below is a Card with no
  header (gap 3).
- owner-brief, board-pack: framed table done; headline points not converted
  (gap 4).
- analysis, journal, safety-incidents: framed; filter in a Card.
- elements, sign-offs: framed tables; NOT list cards (gap 2).

### Not done in this area: owned by the templates session (`claude/v2-templates`)
These render through `PageHead`, `FilterList`, `RecordTabs` or `SettingsPage`,
so they were left as they are. Note: the first pass (earlier commits on this
branch) already edited several of them (builder, feed, statutory, checks,
inspection, pension, compensation, gratuity, audit); the templates session
should review those edits when it rebases.

catalogue, all, audit, gratuity-provision, comp-plan, anomalies, templates,
pension-contributions, dews-statement, inspection, error-remedies, builder,
feed, statutory.

## Gaps and decisions needed

1. `ReportPage` framed mode has no `SectionHeader` slot for chart and table
   cards (trend, variance, overtime, headcount, leave, dashboards). Titles
   need a decision: no existing string fits the tables, and a new visible
   string needs EN and AR plus `text-changes.md`.
2. `ReportPage` has no list mode. Elements and sign-offs stay tables, so the
   status words are not pills and the rows are not 44 px list rows. A list
   mode would be shared by about 15 pages; the owner of `ReportPage` decides.
3. `ReportPage` wraps the chart slot in a Card, so on the dashboards the
   tiles and panels sit inside one outer card (nested cards). A flag is
   needed to render the slot without that wrapper.
4. `reports/dash/Summary.tsx` draws the owner-brief and board-pack headline
   points as plain columns with h2 titles, not StatTiles or kit Cards. It
   is outside the workers' lists and was not changed.
5. `reports/dash/model.ts` (payrun RunBar, FixStep) and `dash/Sparkline.tsx`
   (home Kpis) are imported outside reports, so they were not edited.
6. Kit: the flat, non-interactive `StatTile` variant is not on the foundation
   yet (c7f9938). Tiles that link nowhere have no `href` and no hover lift,
   but do not yet use the flat variant. Re-merge when it lands.
7. Kit: no list-card or pill-row primitive for report tables (see gap 2).
8. Journal: `NextJournal` (payfx) renders outside the table card. Not my file.
9. `reports/Guard.tsx` uses four classes that `Reports.module.css` does not
   define: `guardTitle`, `guardGmOnly`, `guardHrGm`, `guardBackHome`. The
   access-denied message is unstyled. Guard is shared with excluded pages.
10. Shell (not in this area): the top bar tools and role buttons make every
    page 5 px wider than 375 px, including Home (`_tools_`, `_role_` in the
    top bar). No page in this area adds overflow at 375 px or 1280 px.

## Gates (run on this branch, real runs)

- `pnpm -r typecheck`: pass (exit 0; run twice, the second after the last
  change).
- `pnpm lines`: "line length ok (max 80)". Note: the checker walks the whole
  tree and flagged the gitignored `apps/web/e2e-progress/dist-stamp.json`
  that the e2e harness writes; I removed that generated folder, not a
  tracked file.
- Full web unit suite: 593 files passed; 7176 tests passed, 1 skipped, 0 failed.
- ui-conformance: passes within the unit suite. The baseline moved two
  Suspense sites in `Reports.tsx` up one line (70/79 to 69/78), per the brief.
- e2e shard `reports` (desktop): 85 passed, 3 skipped, 0 failed. Phone
  project not run for this shard.
- golden (`hr` and `gm`, desktop): NOT PASSING, goldens not edited.
  - removed lines: 0 on both pages (after the fix below).
  - added lines in the printed diff: `Work` and the rail letter `Z`, the
    allowed rail additions. The test prints only the first 20 differences, so
    `Money` and `Company` are not in the printed list; the controller should
    regenerate with the full list.
  - before the fix, 7 executive-dashboard figures were removed (`+1k`,
    `+373`, `+770`, `+83`, `−42`, `−63`, `−707`). Cause: the side-by-side
    trend panel narrowed the change bars below 56 px per month, which hides
    their value labels. Fix: `wide` restored on the trend and cost panels.
- e2e shard `nodead-clicks` (desktop): NOT PASSING. 413 passed, 3 failed,
  and the shard hit its 75-minute limit with 2,506 tests not run. The 3
  failures are on the employee profile (`#/people/emp-001..003`): pressable
  looking cards and list items that do nothing. They come from the
  foundation profile commit (7d772ff, `people/Profile.tsx`), not this area.
  The walk is incomplete.
- e2e shard `leak-bank-hidden`: 14 passed, 0 failed.
- Horizontal overflow at 375 px and 1280 px, 27 in-scope routes signed in
  as their role: 375 px overflows by 5 px on every route (gap 10, shell), 1280
  px has none. No overflow from pages in this area.
- Figures: no figure changed. The golden removed-line count is 0 (above).
- Money: every money value goes through `Money` (hide amounts masks it).
- Text: no visible string was added or changed in this pass; `text-changes.md`
  is untouched.

## Shots

Written to `docs/design/visual-v2/shots/v2-reports/`:
- after-<slug>-desk-light-en.jpg and after-<slug>-phone-light-en.jpg for
  all 27 in-scope routes (summary, departments, nationality, documents,
  files, ask, trend, variance, overtime, headcount, leave, dashboard-hr,
  dashboard-exec, gratuity-liability, employer-cost, workforce-plan,
  cost-budget, forecast, owner-brief, board-pack, it-dashboard, loans,
  analysis, elements, journal, sign-offs, safety-incidents).
- The main page (summary): after-summary-desk-dark-en.jpg and
  after-summary-desk-light-ar.jpg. Before shots for these two variants do
  not exist; the before set was not regenerated from the base commit.
- Before shots for the 27 routes were already in the folder.

Not checked: the 1280 px desktop walk was done only for overflow, not by eye
for every route.

## Workers

Four Haiku (medium) page workers worked on disjoint files; the controller
reviewed their hand-backs, ran the gates and made the dashboard fix. No
worker committed; the controller committed.

## Final unit suite run

593 test files passed (593); 7176 tests passed, 1 skipped, 0 failed
(`cd apps/web && npx vitest run tests/unit`, final run after the last change).
The skipped test was already skipped on the base; this branch adds no skips.
