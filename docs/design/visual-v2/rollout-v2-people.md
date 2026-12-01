STATUS: NOT READY: the postings table still drops "Draft Not posted yet." from the golden walk (hr and gm), and the full dead-click sweep never finished, so People dead-click results are not complete.

Commit (code, before this report): dcb72b9. This report is the next commit on claude/v2-people.

Gates on dcb72b9 unless marked:
- pnpm -r typecheck: exit 0. pnpm lines: exit 0 ("line length ok").
- People-area unit tests (69 files, 867 tests, vitest filter across people, appraisal, intel, recruiting, postings, mail-merge, requests, talent, safety, hiring, expiry, papers, team, exit, moves, referrals, esign, verify, docread, planning, warnings, kit, ui-conformance): exit 0.
- Full unit suite on 733c7db: 593 of 593 files, 7176 passed, 1 skipped, exit 0.
- Golden walk (desktop, write pass into a scratch folder, 733c7db): exit 0. Diff against the committed golden: hr removed 1 ("Draft Not posted yet. Post"), added 20 (avatar initials, "Work", "Z", "Not posted yet. Post"); gm removed 1 ("Draft Not posted yet. -"), added 17. Golden files not edited.
- e2e people shard (desktop and phone) on dcb72b9: exit 0, 287 passed, 71 skipped.
- e2e core shard on 733c7db: exit 0, 215 passed, 13 skipped.
- nodead-bell on 733c7db: exit 0, 7 passed. nodead-dashboards: exit 0, 8 passed. leak-bank-action: exit 0, 14 passed (all on 733c7db).
- Dead-click, filtered to the People, intel and recruiting surface tests on dcb72b9: 2 passed, 0 failed.
- Dead-click full sweep (nodead-clicks): NOT COMPLETE. The earlier run hit its 75-minute limit (16 failed, 397 passed, 2509 not run). The controller stopped it. Groups failing in that run, in my area: hr [people 1/2], hr [people 2/2], gm [people 1/2], gm [people 2/2], manager [people], it [people]; also hr, gm, employee and manager groups for intel and mailmerge. Element detail was not captured.
- leak-bank-hidden: not rerun on the final head (passed on an earlier head).

Still open:
1. Postings (people.rec-postings, PostingRows.tsx): the table innerText loses "Draft Not posted yet. Post" (hr) and "Draft Not posted yet. -" (gm). Restoring it means the cells must read as one line, which changes the table markup. Owner decision needed.
2. Dead-click sweep for People routes: the People groups above fail and need element detail before they can be fixed.
3. Routes not done: documents-all, the directory table and department lists (shared FilterList), requisitions/offers/board/vacancies (the composition is in moves/ and not finished), staff-requests, letters, waiting-hr, signatures, signing profiles and links, warnings, compliance, calendar, emiratisation, pension (FilterList or ReportPage templates; left to the templates session), the org chart and the team sub-pages (RecordTabs). The profile is excluded.

---

# Visual v2 roll-out: People (rollout-v2-people)

Branch `claude/v2-people`, cut from `claude/visual-v2-foundation`
(a228b51). Composition only, on the kit. No pull request.

## Pages done (composition on the kit; words and figures unchanged)

- Papers and documents: expiring, gov-letters, visas, documents,
  doc-intake, doc-expiry, letter-codes, letter-check, pro-cases, docread.
- Moves and exits: joiners, leavers (list and record pages still shared
  templates), transfers, end, exit, signing-link, referrals.
- Directory and team: everyone (list pane is a Card; rows get monogram
  Avatars; the table and department lists are shared FilterList), payslip
  months block, grades, new-employee "what's next" block.
- Requests: profile-changes, travel, helpdesk, letter-library,
  letter-batches.
- Hiring: hiring-budget (four StatTiles, meter and basis in a Card),
  hiring-requests (record tabs, form sections as Cards).
- Recruiting: recruiting (hub), rec-board, rec-interviews, rec-offers
  (status chips and avatars; the list itself is FilterList), rec-reports,
  rec-postings, rec-pool-match.
- Appraisal: calibration; cycle overview, reviews, setup, reports and
  outcomes tabs (Panels); the employee review tabs in Cards.
- Growth, talent, safety: skills, training, surveys, insurance,
  incidents, iloe, policies.
- Intelligence (People section): all 26 intel.* and ip.* routes
  (people, workforce, ops, governance, pay dependants and lattice).

## Pages NOT done, and why

- people.documents-all: `docs/DocPage.tsx` also serves me.documents-all,
  outside this area.
- people.table and people.department (directory lists): shared FilterList
  template (ui/templates), which templates session owns.
- people.org (OrgChart, 383 lines): not restyled; time ran short.
- Team overview, positions, sites, cost centres: RecordTabs (templates
  session).
- people.requisitions, people.offers, people.board, people.vacancies:
  their components live in people/moves/, which no cluster owned.
  Status chips reach them through moves/Dot.tsx, but nothing else changed.
- people.staff-requests, people.letters, people.waiting-hr,
  people.signatures: components in people/papers, people/expiry and
  people/files, outside every cluster's file set.
- people.signing-profiles, people.signing-links: FilterList only.
- people.comp-plan, people.workforce-plan: reports/planning (section
  "reports"), not owned.
- people.warnings, people.compliance, people.calendar,
  people.emiratisation, people.pension: components in people/papers, not
  owned by any cluster.
- Appraisal cycle page frame (cycle nav, headline stats, actions): RecordTabs.
- The profile page (people/Profile.tsx): owned by another session.
- Pages whose look is the shared FilterList, RecordTabs, SettingsPage or
  PageHead templates: left to the templates session (controller ruling).

## Kit gaps

- Card takes no aria-label, so `<section aria-label>` names became
  `aria-labelledby` the visible title (see golden lines below).
- No list-row or avatar-row primitive; rows are composed per page.
- FilterList (shared) draws its table without a Card frame.
- RecordTabs and KeyValues draw their own stats and rows (no StatTile).
- Directory row status is a word revealed on hover (ui/Row); a pill
  needs ui/Row, outside this area.
- ProgressBar has no ink or grey tone; the budget meter keeps its own.
- RequestForm still uses ui/Icon (undo, x, alert), not in the kit icons.
- Timeline and EmptyArt are not used in this area.

## Gates (exact, from real runs)

- `pnpm -r typecheck`: exit 0 at checkpoint 1; `npx tsc --noEmit` in
  apps/web: exit 0 after the final changes.
- `pnpm lines`: "line length ok (max 80)" after the generated
  apps/web/e2e-progress folder was removed (it is git-ignored).
- Full web unit suite (`npx vitest run tests/unit`): 592 of 592 files
  passed, 7171 tests passed, 1 skipped. This run was before the last
  mail-merge heading fix; the mail-merge, ratchet and intel-ops files were
  rerun after it: 3 files, 43 tests passed.
- ui-conformance ratchet (tests/unit/ui-conformance.test.ts): 6 of 6
  passed after one baseline line moved (people/referrals/index.tsx:12
  to :13, the same Suspense site; the fallback is unchanged).
- e2e people shard (desktop and phone): 274 passed, 13 failed, 71
  skipped. The same 13 phone tests fail on the untouched base build
  (a228b51) when run against it: they are not caused by this roll-out
  (docread, entities-moves, expiry-papers x3, labour-rules, learning x2,
  open-document x2, papers, part-time, recruiting).
- e2e leak-bank-hidden: passed. e2e nodead-home: passed.
- NOT RUN: nodead-clicks, nodead-bell, nodead-dashboards, leak-bank-action,
  the core shard, devices, failopen.
- golden (desktop, both roles): FAILS, as listed below. Golden files
  not edited.

## Golden text (e2e/golden, unique lines; from the walk at d873eb6)

Lines in the committed golden but not in the new walk are "removed";
lines in the new walk but not in the golden are "added". Counts: hr
added 30, removed 25; gm added 24, removed 16. The text-changes log
explains "Work", "Money", "Company" and the monogram "Z" (rail, from the
foundation).

### hr: removed (only in the committed golden)
```
30 days 8
60 days 6
90 days 6
Draft Not posted yet. Post
Expired 4
Later 103
Open 4
Overdue 1
[aria-label] Completion by department, Branches and operations review, Q4 2026
[aria-label] Cycle progress, Branches and operations review, Q4 2026
[aria-label] Development plan
[aria-label] Flagged for a closer look
[aria-label] Grade progression
[aria-label] Late
[aria-label] Lock and sign-off
[aria-label] Pay review
[aria-label] Progress
[aria-label] Rating distribution, Branches and operations review, Q4 2026
[aria-label] Ratings
[aria-label] Ratings against the target
[aria-label] Reasons for leaving
[aria-label] Reminder rule
[aria-label] Stages
new Reviewer
open Reviewer
```
### hr: added (only in the new walk)
```
103
AR
DO
FC
IY
JB
LB
ME
NM
Not posted yet. Post
OH
PL
RB
RK
Reviewer
SQ
TA
TB
TM
WZ
Work
Z
[aria-label] 0
[aria-label] 1
[aria-label] 2 of 26
[aria-label] 3 of 26
[aria-label] 4 of 26
[aria-label] 6 of 26
[aria-label] 9 of 26
new
```

### gm: removed (only in the committed golden)
```
Draft Not posted yet. -
[aria-label] Completion by department, Branches and operations review, Q4 2026
[aria-label] Cycle progress, Branches and operations review, Q4 2026
[aria-label] Development plan
[aria-label] Flagged for a closer look
[aria-label] Grade progression
[aria-label] Late
[aria-label] Lock and sign-off
[aria-label] Pay review
[aria-label] Progress
[aria-label] Rating distribution, Branches and operations review, Q4 2026
[aria-label] Ratings
[aria-label] Ratings against the target
[aria-label] Reasons for leaving
[aria-label] Reminder rule
[aria-label] Stages
```
### gm: added (only in the new walk)
```
AR
DO
FC
IY
LB
ME
NM
Not posted yet. -
OH
PL
RB
SQ
TA
TB
WZ
Work
Z
[aria-label] 0
[aria-label] 1
[aria-label] 2 of 26
[aria-label] 3 of 26
[aria-label] 4 of 26
[aria-label] 6 of 26
[aria-label] 9 of 26
```

Causes, in the order they appear:
- Rail group labels and company monogram (foundation, text-changes.md).
- Avatar initials for people rows (new glyphs, as the kit intends).
- Lines that now join a neighbour or split differently on screen (for
  example "Later 103", "Expired 4", "Open 4", "new Reviewer",
  "Draft Not posted yet. Post"): wording unchanged, line breaks moved.
- aria-label values replaced by visible titles in appraisal (calibration,
  cycle overview), intel exit and hiring figures (see Kit gaps).
- A layout regression found and fixed: the one-on-one "Prepare the brief"
  link and "Schedule this one-to-one" control had joined one line; the
  grid is restored (commit d873eb6).

## Proof

- Before shots, from the untouched base build (worktree of a228b51):
  `docs/design/visual-v2/shots/v2-people/before-*.jpg` (254 files, under
  300 KB each) and `routes.json` (126 routes, 0 broken).
- After shots, from the current build: `after-*.jpg` (254 files, 0
  failed, largest 118 KB). Desktop light EN and phone light EN for every
  route; directory dark EN and light AR.
- Capture script: `docs/design/visual-v2/shoot-people.mjs`.

## Incidents

- Two worker sub-agents each made one stray `create_session` call; both
  were denied and created nothing.
- The kernel killed one process for lack of memory during parallel
  typecheck and unit runs; nothing was lost (the work was committed).
