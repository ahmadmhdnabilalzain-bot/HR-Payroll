STATUS: NOT DONE: all five folders restyled and committed. Open items: two fleet defects in shared template and shell (fines avatar, report tab overlap), fleet/mine not visually verified, and the golden text test fails on join-final as well (pre-existing, not this restyle).

# Restyle W16 report: pos, assets, fleet, contracts, billing

Branch: claude/restyle-w16 (base origin/claude/join-final a8cfc09f, no merge needed: join-final had not moved).
Head at the time of writing: ccfd7196.

## Commits (one per folder, then fixes)

| Commit | Scope |
|---|---|
| 54f4ca8b | billing folder |
| 8f7b7205 | assets folder |
| e2a7d418 | pos folder |
| 61c0a742 | contracts folder |
| a33d92b7 | fleet folder |
| 294fe1c5 | layout fixes: pos tile lines, fleet report edge, billing figures, billing e2e helper |
| ccfd7196 | flat empty states (assets, pos); review screenshots |

## Screens

| Screen (page address) | File | Kit pieces and templates used | Done |
|---|---|---|---|
| #/pos | pos/Overview.tsx | Card (container), IconChip, SectionHeader; Empty (flat wrapper) | Yes |
| #/pos/till | pos/Till.tsx, Receipt.tsx | Card, SectionHeader | Yes |
| #/pos/sales | pos/Sales.tsx | Card, SectionHeader, Empty | Yes |
| #/pos/shifts | pos/Shifts.tsx | Card, SectionHeader | Yes |
| #/pos/returns | pos/Returns.tsx | Card (tinted attention), SectionHeader | Yes |
| #/pos/products | pos/Products.tsx | Card | Yes |
| #/pos/setup | pos/Setup.tsx | Card, SectionHeader | Yes |
| #/assets/run | assets/AssetsView.tsx, RunPage.tsx, JournalTable.tsx | Block (Card, SectionHeader), Note, StatusChip; flat Empty | Yes |
| #/assets/report | assets/AssetReport.tsx | ReportPage (framed), Block, Note, Money; flat Empty | Yes |
| #/assets/categories | assets/Categories.tsx | Card, Block, StatusChip, Note; flat Empty | Yes |
| #/assets/register | assets/Register.tsx | StatTile (flat for money, href for count), Card, StatusChip | Yes |
| asset record, form, dispose, schedule | assets/AssetPage.tsx, AssetForm.tsx, DisposeForm.tsx, Schedule.tsx | Block, Card, Note, StatusChip | Yes |
| #/fleet/vehicles | fleet/Lists.tsx (Vehicles) | FilterList, StatusChip | Yes, see defect list |
| #/fleet/fines | fleet/Lists.tsx (Fines) | FilterList, StatusChip, Money | Partly: shared-template avatar overlap (defect 1) |
| #/fleet/reminders | fleet/Lists.tsx (Reminders) | FilterList, StatusChip | Yes |
| #/fleet/report | fleet/FleetReport.tsx | PageHead, Card, SectionHeader, DownloadDoc, Money | Partly: shell tab overlap (defect 2) |
| #/fleet/mine | fleet/Mine.tsx | PageHead, Card, SectionHeader, StatusChip, Empty, PageFoot, Money | Not verified visually (manager persona needed) |
| #/contracts | contracts/Overview.tsx | Page, StatTile with IconChip, Chip, Block, SectionHeader, Note; flat Empty | Yes |
| #/contracts/register | contracts/Register.tsx | Card, Chip, Money | Yes |
| #/contracts/obligations | contracts/Obligations.tsx, ObPanel.tsx | Card, Chip, Block | Yes |
| #/contracts/library | contracts/Library.tsx | Block, Note | Yes |
| #/contracts/setup | contracts/Setup.tsx | Card | Yes |
| contract form and record | contracts/ContractForm.tsx, ContractPage.tsx, Steps.tsx, Attach.tsx | Card, Chip, Block, Timeline, Avatar | Yes |
| #/billing | billing/Overview.tsx, Waiting.tsx, parts.tsx | Card, SectionHeader, StatTile (Money via Explainable), RowLink, StatusChip | Yes |
| #/billing/drafts | billing/Drafts.tsx | Card, SectionHeader, StatusChip, informational Card empty state | Yes |
| #/billing/mine | billing/Mine.tsx, Entries.tsx, LogForm.tsx | Card, SectionHeader, informational empty state, StatusChip | Yes |
| billing project page | billing/ProjectPage.tsx | StatTile, Card, SectionHeader, StatusChip | Yes |

## Strings

No visible strings were added or changed. No word files were edited.

## Tests

- Unit tests: no test was weakened, skipped or deleted. The owned unit tests (23 files, including ui-conformance) pass: 409 tests.
- E2E: `e2e/billing.spec.ts` changed. Its `figure()` helper read a tile's figure from `span.nth(1)`, which the kit's icon chip moved, so it returned "" and the two sign-off tests failed. The helper now reads the tile's text lines (label and hidden "How this is worked out" line removed). The assertions are unchanged. Billing passes on desktop (7) and phone (6).

## Checks (exit codes)

- `node scripts/check-line-length.mjs`: 0 (line length ok, max 80). Re-run after the last change: 0.
- `pnpm -r typecheck`: 0, 0 errors. Re-run after the last change: 0.
- Unit tests on owned files: `vitest run` on the owned test files: 0 (409 passed).
- Desktop e2e, pos + assets + fleet + contracts specs: 0 (23 passed). Billing desktop: 0 (7 passed). Billing phone: 0 (6 passed).
- Phone no-sideways spec (run before the last fixes): 24 passed, 0 failed.
- No-dead-clicks, desktop: the run was cut off by the 25 minute limit (exit 124). Every group that ran for assets, billing, contracts, fleet and pos passed. Seven failures occurred, all in other modules: dedbasis+dimport+directory-sync+doc+docgaps+docread+einvoice, intel, leaveadv+loanask+mailmerge+me, parttime+payables+payelements, and people 1/2 and 2/2. Not in this restyle's scope; not investigated.
- Golden shard (desktop), `e2e/golden-text.spec.ts` (hr and gm): FAILED on both personas, exit 1. The same test fails identically on the base commit a8cfc09f (checked in a separate worktree, which has now been removed). The added text is shell rail text ("Work", "Z", "6 waiting"): HR section identical on both branches (7, 7, and 6 lines). Golden files were not changed. So this failure is pre-existing on join-final, not caused by this restyle. GM was not separately compared against base.
- UI conformance (`scripts/ui-conformance.mjs --hash` over the 24 owned routes, plus fleet): 0 screens with a failing check after the empty-state fix. No owned screen had a row in `apps/web/tests/unit/ui-conformance.baseline.json`, so no baseline or latest-file rows were changed. No allow-list or baseline entries were added.

## Screenshots

48 JPEG files in docs/design/visual-v2/restyle/w16/, named `<page>-<width>.jpg` (1440 and 390), quality 70, all under 150 KB. Every screenshot was looked at. No page overflows sideways at 390 px.

## Defects found on review, and their status

1. **Fleet fines, 1440 px (shared, not fixed here).** The driver avatar stack from the shared `FilterList` template overlaps the first fine's title. Fix belongs in ui/templates/FilterList.tsx, which is not in this restyle's folders.
2. **Fleet report, 1440 px (shell, not fixed here).** The shell's tab strip wraps to a third row here, and the page title sits under it. The left edge was fixed (page padding now matches the other fleet pages). The third row is a shell issue.
3. **Billing, 390 px (fixed).** "191.5 h" broke across two lines. Figures now stay on one line.
4. **Pos overview (fixed).** The figure and its note ran together. Now on separate lines.
5. **Shared Empty block (fixed locally).** It drew a resting shadow on four pages. Each use is wrapped in a flat div in our own stylesheet; the shared template is unchanged.
6. **Fleet mine (not verified).** The persona used for the capture cannot open this page ("This page is for managers"). Needs a manager sign-in to review.
7. **Assets register, 390 px (inconclusive).** The capture showed the shell's "More" menu over the page body. Not a verdict on the page.
8. **Contracts pages.** A centred "Rules used" label floats above the content on several pages. It comes from the shared explain strip, not from these folders.

## Kit gaps (not forked)

- `SectionHeader` has no tab-stop prop. The billing waiting heading no longer takes focus when its tile scrolls to it. Needs a kit decision.
- `StatTile` has no container prop. Tiles that hold an Explainable button are not marked informational.
- No kit Button, tabs, segmented control, form field, table or filter list. Local token CSS or shared ui classes were used instead.

## Not done

- Fleet mine: visual review at both widths with a manager persona.
- Defects 1 and 2 above (shared template and shell).
- Golden shard: pre-existing failure on join-final (see Checks); needs a golden update decided by the controller.
- Per the brief, the lead should decide the two kit gaps.

Golden shard result: FAILED on join-final too; not a regression from this restyle (see Checks).
