# Blank pages: measured, filled, ratcheted (29 Nov 2026)

Owner's rule (LEDGER 24v): wherever the client browses they see something.
Every reachable page is populated, deliberately clear (listed, with a
reason) or a bug. This note is the measurement, what was done about it,
and what is left. Branch work of the agent worktree; nothing pushed.

## Result in numbers

Walk: all 14 seats of the demo bank (Zarqan), 1,875 route visits (1,596 from
the leak-route lists plus 279 profile tabs: 31 people times 9 tabs), and 781
filter chips and tabs pressed on them. A visit is "bare" by the one rule in
`e2e/blank-probe.ts` (below).

| | Before (HEAD `e2e…`) | After |
|---|---|---|
| Bare route or chip, seat by seat | 170 (58 routes) | 107, every one on the allow-list (28 entries, with reasons) |
| Fixed by data or by a code fix | | 63 (6 routes, and 5 of the 9 seats on Access request) |
| Profile tabs bare (HR, 279 tabs) | 27 | 2 (a leaver's papers and equipment, listed) |
| Bell with items, all 14 seats | 14 of 14 | 14 of 14 (each seat gained 1 to 3 items from the history) |
| Lists of 1 or 2 rows (not ratcheted) | 232 | 276, of which 76 are profile tabs; see "Still thin" |

Walls (a seat may not open the page: "outside your view", "not on for
your company", "not found") are not blank pages and are counted apart: 111
visits.

The 63 that are fixed, by route: IT requests (HR, GM, IT), My requests (10
seats), My documents (8), Change my details (7), HR requests (5), a person's
Leave requests tab (25 tabs). Details below.

## How it was measured

* `apps/web/e2e/blank-pages.spec.ts`, report mode (`BLANK_OUT=<dir>`), reads
  the same route lists as the golden text and the leak scan
  (`e2e/leak-routes.d`), signs in as each of the 14 seats, and for each
  route records rows, text length, empty-state lines, zero figures, charts
  and marks. It presses every filter chip and tab on the page
  (`aria-label="Filter"` groups and tab lists only; toggles are left alone
  so the walk changes no state) and records the page again.
  `node scripts/blank-report.mjs <dir>` turns the JSON into the by-module
  list. The walk and the ratchet are one spec (`BLANK_OUT` unset = ratchet).
* The shared empty-state component: there is none. Empty states are ad hoc
  (`.empty` classes in 17 CSS modules and 130 files with their own "Nothing"
  or "No ..." sentence). So the probe keys on three signals together: no
  rows (`[data-row]`, table rows, list items), no chart, and an empty-state
  line (class `empty`, `clear`, or a "Nothing/No ..." sentence), plus the
  size of the page's own words without the head and the area tabs.
* The rule (`isBare`): a page is bare when it has no rows and no chart and
  either hardly any words (under 80 characters) or an empty-state line with
  under 300 characters of body. A full page with one empty section ("No
  deductions this month" on a payslip with 1,100 characters) is not bare;
  those are listed as "section" in the report and are not ratcheted. A chip
  is bare when pressing it leaves no rows and an empty-state line, or when
  its own count is 0.
* The probe waits until the page has been the same for three reads, the
  address is the one asked, and no request is in flight. (A first version
  read half-loaded pages and flagged four false blanks; fixed before any
  number here.)
* Calibration against what the owner named: "rule change" and "access
  requests" were meant to stay all-clear. Both are populated pages in this
  build (`#/setup/rule-change` has 3 rows and a source note; access requests
  show their open rows first), so neither is on the allow-list;
  the probe was checked on a known-empty page (IT requests, which it flagged
  before the fill and did not after).
* Profile tabs: `#/people/emp-NNN/<tab>` for the 31 people and 9 tabs. An
  unknown tab address opens the Overview, so the spec also reads which tab is
  marked current and fails if two addresses give the same tab (none did).
* Time windows ("this week", "next 30 days"): no screen reads the machine's
  date. `tests/unit/no-wall-clock.test.ts` fails if `Date.now()` or
  `new Date()` with no argument appears anywhere in `apps/web/src` (it does
  not today), so every window reads the demo's own today (27 Oct 2026) and
  the walk gives the same rows on any day. The chips named for a window
  (`This week`, `Next 30 days`, `Today`, `Overdue`) are pressed like the
  others. A walk under a second fake date was not run: the unit test is the
  proof that it would not differ.
* Memory: this machine kills browsers that grow (OOM kills seen in `dmesg`
  from other agents' runs). One page for a whole seat crashed ("Target
  crashed") for the large seats, so every long walk is now cut per section,
  one fresh page each (`e2e/shards.ts`). The blank-page walk is 125 tests
  (14 seats times their sections, 14 bell checks, 4 profile groups); each
  ran on its own page.

## Findings by module (before the fill) and what was done

"fill" means data added in a new demo-data file or the history seed;
"bug" means a code fix; "allow" means deliberately clear, with the reason in
`apps/web/e2e/blank-allow.ts`.

| Module | Route (seats) | Finding | Done |
|---|---|---|---|
| it | `#/it/requests` (HR, GM, IT) | Empty queue. | fill: 6 finished or declined IT requests (two with a device handed over) and 2 waiting at IT's step (see "History seed") |
| me | `#/me/documents` (8) | "No documents on file" although the profile lists the person's passport and ID: the page read 4 sample rows, the profile reads the one expiry feed. | bug: the page now reads the expiry feed too (`src/me/MyDocuments.tsx`) |
| me | `#/me/hr-requests` (5), `#/me/change-details` (7) | Nothing sent. | fill: a closed change, solved question, flown ticket for each seat person |
| me | `#/me/requests` (10) | No leave. | fill: decided past leave (`fill-leave.ts`) |
| people | profile tab Leave requests (25 people) | "No leave requests from X yet." | fill: one taken break for every active person |
| people | `#/people/emp-014/documents`, `/equipment` | A leaver holds nothing. | allow |
| me | `#/me/clock` (11), `#/me/report-incident` (11), `#/me/access-request` (4), `#/me/profile [E-signature]` (10) | All-clear states of a person's own lists. | allow |
| fleet | `#/fleet/mine` (8) | No traffic fine. | allow |
| fleet | `#/fleet/vehicles`, `#/fleet/fines` (branch manager) | The retail department's only car is disposed. | allow |
| intel | `#/intel/knowledge` (9) | Leaver notes are private to the chain and HR. | allow |
| intel | `#/intel/merge` (HR), `#/intel/merge-shared` (GM), `#/pay-run/more/sandbox` (HR, GM) | What-if drafts are made by the user. | allow |
| intel | housing, PPE, field modules | The page says "not on for your company" (a wall). | none needed |
| intel | `#/intel/concerns` (auditor) | "Not yours to open" (a wall; the probe now knows the wording). | none needed |
| time-off | `#/time-off/more/encash` (8), `/leave-for` (HR), `/clock-log` (3), `/overtime` and `/crew` (branch manager) | Money requests and pay inputs, and today's clock-ins. | allow (see "Constraints") |
| people | `#/people/papers/pro` (4) | A PRO case starts when HR shares a paper. | allow |
| people | `#/people/esign/link` (all 14) | The page a signing link opens, with no link. | allow |
| people | `#/people/papers/expiring`, `/gov-letters`, `/waiting` (GM) | The GM reads a one-line summary of HR's queue. | allow |
| people | `#/people/hiring/requests`, `/recruiting/board`, `/recruiting/interviews` (branch manager, manager) | Their own requests; none raised. | allow |
| reports | `#/reports/inspection/room` (4), `#/setup/auditor [View log]` (3) | No outside auditor was invited. | allow |
| pay-run | `#/pay-run/settlements/emp-001..003` | "Not found": only the leaver has a settlement; the route list names three other people. | none needed (wall) |

Not-blank but thin, and counts that read zero, are listed below.

## What was added

All additive, fictional, roster people only (the 15 people the 14 seats stand
for, plus every other active person for leave). Nothing is open, pending or in
the future, except the two IT requests noted.

New demo-data files (the barrel is untouched; imported as
`@payroll/demo-data/<file>`):

* `fill-seats.ts`: the 15 seat people (5 personas, 9 seat holders and the
  team manager), by roster id.
* `fill-requests.ts`: 14 changes of details done, 15 help-desk questions
  solved, 8 air tickets flown, 9 access requests done (for people who hold a
  role above Employee: the request that gave it). Merged in
  `apps/web/src/demo/data/requests.ts`.
* `fill-leave.ts`: decided annual leave (1 declined), every date in 2025,
  exactly 52 weeks before the date written, so it keeps its weekday. 2025 on
  purpose: the 2026 balances (read in two places, the screens and the
  liability and encashment pages) do not move, and no one is on leave on a
  day of October's attendance. The persona employee keeps only a declined
  request, so "22½ days left" stays what the Home spec pins. Merged in
  `apps/web/src/demo/data/people.ts`.
* `fill-papers.ts`: 3 completed visa and ID cases, 3 closed warnings (verbal
  or written, no deduction). Merged in `apps/web/src/demo/data/papers.ts`.

History seed (`apps/web/src/demo/history-seed.ts`): the request catalogue and
the IT queue are state, not data, so the demo now starts with 20 requests made
with the app's own actions (`ask-new`, `ask-mark`, `it-log`), the same ones a
click sends: 17 letters and IT requests finished, 1 declined for budget, 2
waiting at IT's own step ("For IT: 3" for the IT seat). No salary letter and
no NOC (those make paper jobs for the courier desk). Skipped when the tenant
has no such module. The audit trail is not written to (it starts at the first
click, as before).

Code fixes (three, all found by the walks):

* `#/me/documents` reads the one expiry feed, as the profile does.
* `#/it/assets`: rows that came from a request opened it; the rest did
  nothing. With a few more devices in the data the dead-click walk flagged 51
  of them. Every row now opens: the request, or else the holder's equipment
  tab (`src/it/Assets.tsx`).
* A profile history line with nothing to open is marked `data-static`
  (information only), as the dead-click walk's own rule allows
  (`src/people/Profile.tsx`).

Specs that assumed an empty start were changed: `asks-bb1` (the new request is
not `ask-1`; it reads the address of the page that opened), `sweep-people`
(the same, by the manager's inbox link), `it-requests` ("For IT: 3", and the
catalogue card is the first "New equipment" link), `papers.test` (3 or more
visas, 2 or more warnings). The persona employee keeps "22½ days left".

## Constraints, checked

* Headline numbers unchanged and asserted: net 933,730.94, gross 938,680.94,
  file 908,430.94 with 25,300.00 held (`recon`, `clock` and the new
  `fill.test.ts` in demo-data); October against September and the leaver's
  settlement 191,702.27 sit in the same untouched tests. HR "Waiting for a
  decision" is still 4 (`history-seed.test.ts` compares the waiting count of
  all five roles before and after the seed).
* Balances: because the fill leave is dated 2025, no person's 2026 "days
left" changed (the golden shows it).
* No pay input: no overtime claim, bonus, expense, fine, encashment, loan or
  commission row was added. That is why the overtime, expenses, fines,
  corrections and revision lists stay thin and the encashment page stays clear.
* IT sees no pay: no letter with a salary was seeded; IT requests show a class
  (A, B, C) and no amount to anyone outside the money roles, as before.
* Hide amounts: no amount is written into a string (names, texts and dates
  only); the hidden walk is in the e2e list below.
* British spelling, 80-character lines (`pnpm lines`), type tokens untouched
  (no CSS was added).
* Nothing is said about El Nilein; all names are the existing fictional bank's.
* Tenants: the insurer and the contractor have their own people under the
  same ids (`workforce.ts`), so every fill and the history seed apply only
  when all 15 seat ids are the bank's people (`isBankRoster`; a test builds
  both other workforces and finds no fill), and the seed is also skipped for a
  tenant without the asks or IT module.
* Not touched: `packages/api`, the engine, tenant packs and seeds, Arabic.

## Ratchet

`blank-pages.spec.ts` fails for any bare route or chip that is not in
`e2e/blank-allow.ts`, and fails for an allow-list entry that is no longer
bare (the list only shrinks by being right), per seat and section. A control
run with `BLANK_NOALLOW=1` (the list ignored) on HR's time-off section
fails and names `#/time-off/more/leave-for`. `tests/unit/blank-allow.test.ts`
keeps the list honest: a reason of a sentence, each seat and route once,
seats that exist and routes they can open, at most 60 entries (28 today).

## Still thin (1 or 2 rows) and zero figures: reported, not ratcheted

Thin lists by module (route, seats): desk dates and trees; intel one-on-one,
roll-call (1), step-up; pay-run corrections, expenses, fines, exit, prior,
revisions and settlements (pay inputs, left); people exit, probation,
moves (joiners, leavers, vacancies, end), recruiting (interviews, offers,
referrals), hiring requests, talent surveys, file signatures for IT; time-off
cover, grants, plan, punches, overtime, crew; me kpis, sign, cover, tasks;
setup connections (hooks, keys). Profile tabs with 1 or 2 rows: Requests (29
people), Equipment (25), Documents (14), Job (5), KPIs (2), Leave (1). These were not
filled: each is either a pay input, a figure derived from the roster
(joiners and leavers follow the join and leave dates), or state made by a
click (keys, hooks, bookings), and none is blank.

Zero figures (a cell or tile reading 0): 26 routes, mostly breakdown cells
("Declined 0"), listed by `blank-report.mjs`. Tiles that are zero by the
data: appraisals "Nobody is late", the safety incident report, the shift and
overtime reports. Not changed.

Charts: the walk sees 5 chart pages with 9 to 10 marks (three or more
periods); other trends are tables, so a trend of fewer than three periods was
not found, but charts were not measured beyond those five.

## Goldens (regenerated once, `e2e/golden/hr` and `gm`)

First finding: the committed goldens were already stale at HEAD. The golden
walk on the untouched HEAD build failed 2 of 2 (about 1,660 changed lines a
seat): the files held 284 routes (HR) and 280 (GM), the build now walks 301
and 297 (the desk routes and others arrived with later merges), plus "More
actions" and "Print or share" titles and the expiry feed's counts. That drift
is not from this work. I wrote HEAD's own text to a scratch folder
(`GOLDEN_DIR`, added to the spec) to tell the two apart, then wrote the
files once from the final build. The diff of this work alone (HEAD build to
final build):

* Every page's bell reads one more unread note (HR 12 to 13; GM likewise):
  600 lines (HR) and 592 (GM) carry only that.
* 16 routes change besides the bell (HR; GM the same):
  * `#/it/requests`: a queue of 8 requests ("For IT: 2"; To fulfil, Done,
    All; the empty line is gone). `#/it/assets`: 53 records (was 51), two new
    tags for the monitors handed over. `#/it/report`: counts of requests by
    kind (was 0), stock moved for the monitors and the headset, and a cost
    line (the price of the requests; masked by Hide amounts).
  * `#/me/ask`: one request listed instead of "Nothing sent yet" (HR's).
  * `#/messages`: 22 request threads (was 7), one for each request made.
  * `#/people/emp-001`, `emp-002`, `emp-003` (HR's view): one more leave
    line in the history each (2025 dates). Balances are unchanged.
  * Lists that grew: letters 16 (was 4), visas 6 (3), warnings 5 (2),
    changes of details 20 (6), travel 13 (5), help desk 22 (7), access
    requests 12 (3). A list of 6 or more rows drops the Summary band and one
    of 8 or more gets a Search box (`SHORT_LIST` 5 and `SEARCH_MIN` 8 in
    `FilterList`), so those pages lose "N Done: show these" and gain
    "Search".
  * `#/time-off`: the new leave rows.
* No number of the run (net, gross, file, held) and no leave balance changed.

## E2E (real results, `--project=desktop`, one browser at a time)

All against a build of this branch served by `vite preview`; the same specs
were rerun against an untouched HEAD build to tell old failures from mine.

* Blank pages (ratchet mode): 125 tests (seat by section, bell, profile
  groups), 125 passed; control run with the list ignored fails and names the
  route.
* The rest of the suite (72 spec files; `action-first` cannot load under
  Playwright at HEAD either, because it imports the app's registry): the
  main run covered 67 files, 336 passed and 4 failed; `messages`, `opening`,
  `recon`, `smoke` and `w1c-misc` were run apart: 31 passed. The 4 failures are the same on the untouched HEAD build
  (`intel-governance:208`, `intel-ops:267`, `intel-people:268`,
  `talent:9`). Mine that failed first and were fixed: `asks-bb1:83`,
  `home-me:121`, `it-requests:13`, `sweep-people:53` (each assumed an empty
  start; see above).
* No dead clicks, bank seats (HR, GM, manager, employee, IT), shard by
  section: 157 tests, 151 passed, 6 failed on the first run. Of those, 3 are
  the same on HEAD (`[intel]` for HR, GM and manager: four dead tiles on
  `#/intel/routing` and `#/intel/pulse`; real, not touched here) and 3 were
  mine (IT assets rows, the profile history); after the two fixes the shards
  `hr [it+me]`, `it [people]` and `hr/gm [people]` pass. The insurer and
  contractor passes of that spec (`najma`, `mirsal`, about 320 more tests)
  were not run.
* "The surfaces the owner named" (the only browser test of My documents):
  passed, apart from `employee my calendar`, which failed once under load and
  passed alone. `every link ... opens a page`: `hr [people 2/2]` crashes the
  browser on HEAD too, on a specific page (not a long walk), and `gm [it+me]`
  fails on HEAD; not investigated.
* Hide-amounts scan, bank seats, final build: HR and GM each fail on one
  finding, the same on HEAD and not from this work (`#/desk/equity` shows
  1550, a count of share units, read as money). The other 12 seats pass.
  The insurer and contractor passes did not finish: each test hung for ten
  minutes on this memory-starved machine, so there is no tenant result.
* Fail-open (`absent`, 428 and 1366 wide), shard by section: the first
  attempt on a 3-minute shard crashed with other agents' processes; on the
  final build `hr 428 [people 2/2]` and `[reports]` pass (3 and 9 minutes),
  and earlier 8 of 8 employee, IT and manager shards passed. The full set is
  96 shards of 2 to 9 minutes; the rest were not run.
