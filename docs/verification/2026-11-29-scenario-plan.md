# End-to-end scenario plan, 29 Nov 2026

Purpose: confirm that the system works end to end, as a real company
would use it, before the UI upgrade (LEDGER 24z) changes how it looks.
This page lists the scenarios, maps each to the Playwright tests that
already cover it and to the tests added now, and names what is still
not covered. The runner and the shard names are in the last section;
results of the first run are in "Results of the first run".

Fixed points (the owner's; a change to one is a finding, not a test to
loosen): net 933,730.94; gross 938,680.94; salary file 908,430.94 with
25,300.00 held (two IBANs to fix); October against September
-19,669.06; leaver settlement 191,702.27 (James Whitfield, gratuity
173,928.08 plus unused leave 17,774.19); HR "Waiting for a decision" 4.

## Scenarios

| # | A real company does this | Existing tests | Added now | Not covered |
|---|---|---|---|---|
| S1 | HR payroll month: add a person, fix both IBANs, run, GM signs off, file, payslip | `payrun` (fix, sign off, file opens), `esign-d5` (new hire and pack), `money-roll`, `pdf` (payslip PDF), `pay` (September's 30 payslips), `action-first` (review totals) | `scenario-month`: the month in one walk, asserting the figures at each step (file 908,430.94 with 25,300.00 held, then 933,730.94 and nobody held, 63 lines in the salary file, payslip net 97,250.00 for emp-001), a November joiner leaves October unchanged | Bank test of the file (no bank here); the second month (November) |
| S2 | Leaver: settlement, other dues, GM decision | `fix1-consistency` (other dues 4,500 move 191,702.27 to 196,202.27 and back), `intel-people` (191,702.27), `people-moves` (gratuity working), `exit-files` | `scenario-month`: 191,702.27 on the page and in the owner brief, its two parts add up (read off the page), sent for a decision, GM signs off, the amount unchanged | Paying the settlement; the leaver's last payslip |
| S3 | Leave request, manager decides | `w1c-misc` (who is offered which leave), `time-finish` (holidays skipped), `home-me` (leave left) | `scenario-flows`: Jose Reyes sends 2 to 6 November, Arjun Menon sees "2 requests need your decision", books it, the employee's row reads Booked | Decline path; HR seeing the booked leave on the calendar; a request over the balance |
| S4 | GM view | `home-me` (board leads with decisions), `seats` (chairman read only), `sign-in-access`, `people-moves` (offer sign-off goes to GM) | `scenario-flows`: GM Home shows the same month, names the two people blocking sign-off, lists Decisions | GM deciding every kind of decision from Home |
| S5 | IT manager sees no pay | `fix1-consistency` (3 routes, no money), `action-first` (no bank column), `home-me` (audit chain), `leak-scan` (every IT route, with Hide amounts on) | `scenario-flows`: five IT routes carry none of the five headline figures and `findMoney` finds nothing; the pay run is a wall that states why, with no figure | Every IT route with amounts showing (the leak scan walks them hidden; see "Gaps and next tests") |
| S6 | Hide amounts | `leak-scan` (every route of every seat, plus palette, hover, explain panels, after actions), `dashboards-d3`, `fix1-consistency`, `action-first` | `scenario-flows`: the five headline figures and any money pattern are gone from Home, review and Pay, and the tab title; Show amounts brings them back (desktop and phone menu) | Hide amounts in downloaded files (unit tests only) |
| S7 | Arabic switch | `smoke` (switch, rtl, reload), unit `i18n:ar-parity` and glossary audits | `scenario-flows`: five routes in Arabic carry Arabic words, the note "awaiting native review" shows, the figures stay | Arabic on every route (no blank page in Arabic); Arabic PDFs (ruling 24u: English until shaping is proven) |
| S8 | The tenants `?tenant=najma`, `mirsal`, `elnilein` | `leak-scan` and `no-dead-clicks` walk the five core seats of each, `intel-governance` (binder) | `scenario-flows`: each tenant's Home names its own company, shows file and held, never says Zarqan; El Nilein keeps the bank's headline figures | Tenant-specific figures are not pinned on purpose (the density work changes tenant data): Najma 970,581.54 net, 944,481.54 file, 26,100.00 held; Mirsal 369,330.01, 358,750.01, 10,580.00 were read on 29 Nov |
| S9 | No blank page anywhere | `no-dead-*` (clicks do something), `failopen` (controls drawn and uncovered), `leak-scan` (reads every route) | `no-blank-page`: every route of every seat (14) of the bank and of the three tenants draws a main region with a heading, words and visible elements, settles, throws no page error | Phone size (run with `BLANK_SIZES=360x740`); Arabic; routes outside the leak-route lists |

The leak-route lists (`e2e/leak-routes.d`, `e2e/leak-routes.t`) are the
route set for S5, S6 and S9; `tests/unit/leak-routes.test.ts` keeps them
equal to the app's registry, so a new screen is walked once its route is
listed.

## What the new tests assert, and how they could be wrong

- Headline figures are read from the page text, tied to their labels
  ("In the salary file", "Held out", "Gross pay", "less than
  September"), not found anywhere in the body. The sum checks read their
  numbers off the page.
- "Waiting for a decision 4" is the tile's own count with four named
  people; the older specs match `4` anywhere in the page.
- The no-blank walker reads a page only after its text has been the same
  on three reads and no request is in flight, so it cannot judge the
  route before. Its controls: a fixture page (the predicate), and the
  real app with its main region emptied and hidden (the walk's own
  probe). It fails on an uncaught page error.
- A page that is a wall ("This page is for HR") passes: it says in words
  why. A page that is empty, headless or still loading fails.

## Gaps and next tests (not written now)

1. IT, and the other seats without pay, with amounts showing on every
   route, not only with Hide amounts on.
2. No blank page at phone size and in Arabic: a size/language loop over
   the same walker (`BLANK_SIZES` exists; language does not).
3. A second month, and a bank-return reconciliation, both need data the
   demo does not hold.
4. WebKit: the owner's iPhone runs Safari; only Chromium is installed.
   The fail-open walk stands in with stubbed APIs.
5. `no-dead-clicks` "hr: every link on the role's pages opens a page"
   crashed 3 of 3 times on a loaded machine in the last full run. It is a
   long one-page walk; it is the next candidate for chunks.
6. `leak-scan` per-seat tests are single long tests (up to 10 minutes
   each, 600 s limit); they could use the same chunking and progress file
   as the walks.

## Running the suite on a small machine

One worker, one browser, one preview server; a group at a time.

```
E2E_PORT=4361 pnpm e2e:serve        # one server of the built app (optional)
E2E_PORT=4361 pnpm e2e:shard list   # names, limits, files
E2E_PORT=4361 pnpm e2e:shard pay    # one shard
E2E_PORT=4361 pnpm e2e:shard quick  # the group: one shard after another
E2E_PORT=4361 pnpm e2e:shard all --resume
E2E_PORT=4361 pnpm e2e:shard verify # every test is in a shard
E2E_PORT=4361 pnpm e2e:stop
```

Rules: give the run its own port (`E2E_PORT`); the runner reuses
whatever answers on the port and does not rebuild the app unless
`--rebuild` is passed (it serves `dist/` from disk). Workers are capped
at 2 (default 1). Every shard has a time limit (Playwright's global
timeout plus a process-group kill). `--resume` skips shards that
passed and, inside the fail-open and no-blank walks, the chunks that
passed (progress files in `apps/web/e2e-progress/`). Extra Playwright
flags go after `--` and make the run partial (not recorded as passed).

Groups: `quick` (core, pay, people, requests, time, intel, reports,
setup, sweeps, golden, scenarios), `walks` (nodead-*, leak-*, blank-*),
`failopen` (one shard per seat and size). The fail-open profile is
`FAILOPEN_PROFILE` (absent, stall, none).

## Cross-role journeys (owner's definition of a demo, LEDGER 24as)

One person acts, another signs in and checks the effect
(`e2e/scenario-journeys.spec.ts`, desktop and phone). Status on the build
of 29 Nov (HEAD edab0560 plus this branch); some are expected to fail
until the fix agents land.

| Journey | Where the effect must show | Status |
|---|---|---|
| J1 leave: employee asks, manager books, HR and employee see it | Manager `#/time-off`, HR `#/time-off`, employee `#/time-off` row reads Booked | pass |
| J2 expense: employee sends a claim, manager signs, HR sees it | HR `#/pay-run/expenses` | FAIL, not reflected: the claim reaches the manager's Home and is signed, but HR's Expense claims list stays at the 2 seeded claims |
| J3 new person: HR adds, GM signs, HR, GM, manager, employee see them | `#/people` (and `#/people/more/new` for HR and GM) | FAIL, not reflected: after GM sign-off the new person is not in the People list (HR's view, first checked) |
| J4 IBAN fixed: salary file check changes | `#/pay-run/pay`: "Needs a fix" gone, file 908,430.94 becomes 933,730.94, held Nobody | pass |
| J5 changed detail: employee asks, HR sees it | HR `#/people/requests/changes` | pass |
| J6 PDFs: payslip, payroll summary report | download is a real PDF (%PDF, over 3 KB, has its title); print view of the page has content | pass |
| J6 letter | `#/people/papers` print view has content | weak pass: checks the papers page prints, not an issued letter's PDF (`fix4`, `papers` cover the letter itself) |

Not covered: the manager, GM and employee seeing a new person needs J3
fixed first; "change an employee, check the HR manager's effect" is
covered through J5 only (detail change), not a job or pay change.

## Results of the first run (one worker, `E2E_PORT=4361`, 29 Nov)

| Shard | Result |
|---|---|
| core | 154 passed, 1 failed, 11 skipped (the failure was a stale spec, fixed: `action-first` IT test needs a reload after setting the seat; passes alone) |
| pay | 56 passed, 2 skipped |
| people | 136 passed, 2 failed (`talent` axe color-contrast, desktop passes alone, phone fails alone too: intermittent or phone-only, open) |
| requests | 43 passed, 11 skipped |
| time | 52 passed, 10 skipped |
| intel | 83 passed, 5 failed: `intel-governance` "minimum group" (no "Smallest group shown" field on `#/intel/settings`), `intel-people` "module switched off" (no "Decision post-mortem log: on" checkbox), `intel-ops` dark/narrow (no heading "Insight and operations" on `#/intel`, it is "Governance"); desktop and phone, reproduced alone. Settings or heading moved; spec or product, not decided here |
| reports | 62 passed, 1 failed (`explain-figures` headcount: Target crashed, passes alone) |
| setup | 8 passed |
| sweeps | 34 passed |
| golden | 2 failed: the golden text of HR and GM differs (44 new lines: Governance, desk, appraisal tables, "More actions"); needs a reviewed rewrite, not done here |
| scenarios | 42 passed, 4 failed (J2 and J3 above, desktop and phone) |
| nodead-bell, nodead-home | passed |
| nodead-dashboards | 7 passed, 1 failed (`waiting-rows-open-the-decisions-list`: `data-flash` stays empty) |
| nodead-clicks | stopped at its 40 min limit: 68 passed, 15 failed, 151 not run. The failures are dead tiles and list items on `#/intel/routing` and `#/intel/pulse` (hr, gm, manager, and najma, mirsal tenants). The limit is now 75 min |
| leak-bank-hidden / leak-bank-action | 7 + 6 failed. Real findings are scan false positives on new pages: `#/desk/equity` "1550" holders, `#/doc` counts before the AED column, "+971" before AED on `#/me/change-details`; plus browser crashes (gm, manager, it, others) under load average 10 to 13 |
| leak-najma | stopped by me after two tests (8 to 10 min each): not completed. leak-mirsal, leak-elnilein: not run |
| blank-bank | 47 passed: every route of all 14 seats draws |
| blank-najma | 31 passed, 14 failed: one cause. `#/doc` on Najma throws "Cannot read properties of undefined (reading 'title')" and the app stays blank until reload (every seat) |
| blank-mirsal, blank-elnilein | 45 passed each |
| failopen-weak-graphics | 2 passed |
| failopen-it-phone | 5 chunks passed (8 min) |
| other failopen shards (9) | not run: hours in total |

Findings, in order of weight: (1) Najma `#/doc` blanks the whole app;
(2) J2 and J3 effects missing; (3) `action-first.spec.ts` stopped the
whole Playwright run at load (`import.meta.glob`), fixed in the spec;
(4) intel settings and heading drift in three specs; (5) dead tiles on
Governance pulse and routing; (6) leak-scan false positives on new data.
Browser crashes recur at load average above 10 even with one worker:
the shared machine, not a product fault.
