# Closer report: claude/b2-performance-talent (1 Dec 2026)

Status: NOT ready to merge. Several gates fail or were not run. Details below.

Commit at the time of this report: see `git log -1` on the branch (the
report is committed after the last code change listed here).

## 1. Inventory (built, missing, partial)

- Improvement plans (`pip`, routes `#/perf-pip`, `#/perf-pip/<id>`): built
  (open, goals, six reviews, acknowledge and reply, outcome, two-step
  sign-off, history, PDF, profile panel). Missing: no edit or withdraw, no
  reminders, "extended" has no follow-on, managerId frozen at open.
- Continuous feedback (`feedback`, `#/perf-feedback` and six subroutes):
  built (feed, give, ask, reply, report, HR concerns, profile count,
  appraisal evidence). Partial: `feedbackCountsFor` unused
  (`perf/feedback/selectors.ts:93`); a redacted stub branch is dead
  (`Feed.tsx:34-36`).
- Competency framework (`competency`, `#/perf-competency` and subroutes):
  built (framework editor, levels, expected rules, self and manager
  assessment, gaps, evidence). Partial: the reducer trusts `reports`
  (`competency/state.ts:106`).
- Core values (`values`, `#/perf-values`, `/manage`, `/report`): built
  (list, manage, report, evidence). Partial: placeholder seed; behaviour
  filter inconsistent (`values/state.ts:51,60`).

Access checks:
- Employee cannot open another's plan: pass (`PipDetail.tsx:29`).
- Manager sees own team only: pass in the UI; team frozen at open
  (`pip/state.ts:89`).
- HR and GM as documented: pass.
- FIXED: the value report counted private feedback for HR and managers.
  Now private entries are never counted (`values/selectors.ts`, test added).
- FIXED: IT could open `#/perf-feedback` and see its own feed. The shell
  guard skips bare section fronts. The feedback view now refuses seats
  outside its four roles (`feedback/FeedbackView.tsx`).

## 2. Switches (off by default)

Each feature sits behind the performance-extras switch (`perf/switches`,
default off for `pip`, `feedback`, `competency`, `values`). Navigation,
"All pages" and search use the switch (`nav/registry.ts`). Typed routes
show the standard "not on" page.

- Not fixed, by design: the Setup switch entry `perfsw.setup` is always
  listed on the Setup home, so the golden walks show new text (see 7).
- Not changed, out of scope: `talentx/switch/state.ts` has the same
  ungated undo that was fixed for the performance switches. It is a live
  module, so it was not touched.

## 3. Security refusal tests (by URL)

Files: `tests/unit/perf-{pip,feedback,competency,values}-security.test.ts`
(45 tests in total, including allowed-seat controls). Each test renders the
whole app at the URL as the seat.

Mutation checks (guard removed, then restored):
- PipView list role check: FAIL (good).
- PipDetail seesPlan: FAIL (good).
- feedback Report reachability: FAIL (good).
- feedback canSeeEntry: FAIL (good).
- nav/registry roleAllows in mayOpen: FAIL for feedback (good).
- Concerns HR-only check: PASS. Redundant, because the shell refuses first.
  Not strengthened.
- NOT mutation-checked: CompetencyView.tsx and ValuesView.tsx guards, and
  the Give and Ask component guards. Their tests pass, but mutation status
  is unverified.

## 4. Money and leak routes

- No money on the four features. No float money, no direct `Date` calls.
- Leak routes are generated (`LEAK_ROUTES_WRITE=1`). The generator excludes
  performance areas while switches are off, so hand-written files were
  removed. The leak-route unit tests pass (8 of 8).

## 5. Words

- Fixed: a missing "NEEDS NATIVE REVIEW" marker on the competency Arabic
  labels.
- No "approved" or "approval" in performance user text. No compliance,
  certification or endorsement claims found.
- Not done: wrapping Arabic string lines. The byte-based awk check flags
  about 121 Arabic lines. The real `pnpm lines` check (character count)
  passes.

## 6. E2E specs

- Shard `perf`: 60 passed, 2 failed (desktop and phone).
- Failing test: "a concern about a feedback entry reaches HR's concerns page".
  The page now submits the concern, but the spec's step that opens the
  concern report from the team manager's feed does not match the page.
  NOT fixed. This test is the blocker for the perf shard.
- Earlier fixes in this run: the spec reported from a private entry as HR
  (page correctly refused), and then made HR the giver (HR is named in a
  concern and cannot see it). Both were spec errors.
- Not run: `perf` shard desktop and phone for `perf-seats` was inside the
  60 passing; the other shards (core, people, time, intel, reports and
  others) were not run, and the blank-page shards were not run.
- Shard registration (`e2e-shard.mjs verify`): exit 0.

## 7. Gates

| Gate | Result |
| --- | --- |
| `pnpm -r typecheck` | PASS (exit 0, 0 errors), after fixes in test files |
| `pnpm lines` | PASS (exit 0, max 80 characters) |
| Engine unit tests | PASS: 119 files, 1718 tests |
| Web unit tests (full suite) | 3 failing before the fixes below; full suite NOT re-run after them. The 3 fixed tests pass when run alone (leak-routes 8 of 8, ui-conformance 6 of 6). |
| `e2e-shard.mjs verify` | exit 0 |
| `perf` shard | 60 passed, 2 failed (concern test, desktop and phone) |
| `leak-bank-hidden` | PASS: 14 of 14 |
| `golden` (hr and gm) | FAIL, see below |
| Blank-page shards | NOT run |

Golden (hr and gm), listed in the golden diff:
- Removed lines: 0. (The golden diff shows one empty `added` placeholder
  line that changes; no existing text was removed or reworded.)
- Added lines with switches off: hr 21 lines, gm 18 lines. These are the
  "Performance extras" Setup row and switch screen, and the feature names
  and descriptions on it. The brief requires this to be empty with
  switches off. NOT met. Golden files were not edited, as required.
- Headline figures were not checked by this run. The golden diff contains
  no figure change.

## 8. Ui conformance

- Performance rows measured in a browser and merged into
  `docs/verification/ui-conformance.latest.json` (33 lines added, 10
  removed, all in performance rows). The conformance test passes (6 of 6).

## 9. Not done, plainly

- Full web unit suite not re-run after the fixes (only the three failing
  files were re-run).
- Concern test (desktop and phone) still failing.
- Golden added lines are not empty with switches off (hr 21, gm 18).
- Other e2e shards for this area and blank-page shards not run.
- Mutation checks for CompetencyView, ValuesView and Give or Ask component
  guards not run.
- PIP review, sign-off chain and acknowledgement flows, competency
  self-assessment, and feedback reply flows are not covered by e2e.
- Arabic line wrapping (awk check) not done.
- talentx ungated undo not fixed (out of scope).
- Setup entry for the performance switches is visible while off, so the
  golden walks show it.
