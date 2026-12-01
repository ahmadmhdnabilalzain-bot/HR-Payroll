# Closer report: claude/b2-performance-talent (1 Dec 2026), update 2

Head at the time of writing: the merge commit that follows this file's last
code change (see `git log -1`). The branch merged other sessions' work
(origin/claude/integration-s2 and branches it merged) to push, so the
figures below are for two heads and are marked as such.

Status: NOT ready to merge. Open items are listed in section 9.

## 1. Features and access

- Improvement plans (`pip`): built (open, goals, six reviews, acknowledge and
  reply, outcome, two-step sign-off, history, PDF, profile panel).
  Missing: no edit or withdraw, no reminders, "extended" has no follow-on.
- Continuous feedback (`feedback`): built (feed, give, ask, reply, report,
  HR concerns, profile count, appraisal evidence). Partial: unused
  `feedbackCountsFor` (`perf/feedback/selectors.ts:93`); a dead stub branch
  (`Feed.tsx:34-36`).
- Competency framework (`competency`): built (editor, levels, expected rules,
  self and manager assessment, gaps, evidence). Partial: the reducer trusts
  `reports` (`competency/state.ts:106`).
- Core values (`values`): built (list, manage, report, evidence). Partial:
  placeholder seed; behaviour filter inconsistent (`values/state.ts`).

Fixed in this branch:
- The value report counted private feedback for HR and managers. Private
  entries are now never counted (test added).
- IT could open `#/perf-feedback` and see its own feed. The feedback view now
  refuses seats outside its four roles.
- Undo of a performance switch change is HR/GM only (the brief's rule).

## 2. Switches (off by default)

One switch per feature, held by `perf/switches`. Navigation, "All pages" and
search honour the switch. Typed routes show the standard "not on" page. The
Setup entry `perfsw.setup` (Performance extras) is always listed so HR can
switch the features on. The controller accepted that this row and its switch
screen add golden lines (section 7).

Not changed, out of scope: `talentx/switch/state.ts` has the same ungated undo
that was fixed for the performance switches. The controller said leave it.

## 3. Security refusal tests (by URL)

`tests/unit/perf-{pip,feedback,competency,values}-security.test.ts`: 49
tests, each rendering the whole app at the URL as the seat, with allowed-seat
controls. Mutation checks (guard removed, test run, file restored):

| Guard removed | Result |
| --- | --- |
| `values/ValuesView.tsx`: manage gate | FAIL (1 test), restored |
| `values/ValuesView.tsx`: report gate | FAIL (1 test), restored |
| `values/ValuesView.tsx`: IT gate | FAIL (2 tests), restored |
| `competency/View.tsx`: IT gate | FAIL (1 test), restored |
| `competency/View.tsx`: edit gate | FAIL (1 test), restored |
| `competency/View.tsx`: gaps gate | FAIL (1 test), restored |
| `feedback/Give.tsx`: reply gate | FAIL (3 tests, after the reply tests were added), restored |

Earlier runs also showed: PipView list, PipDetail seesPlan, feedback Report,
feedback canSeeEntry and nav roleAllows all FAIL. The Concerns HR-only check
PASSES when removed: it is redundant because the shell refuses first, and it
is not strengthened.

Ask (`feedback/Ask.tsx`) has no component seat guard. The route is refused by
the feedback view's seat check, which is tested. Not separately mutated.

A note on the first mutation run: its restore step used paths relative to
the wrong folder and left three files mutated. They were restored from git
and the tree checked clean before the next run. The mutation script is not
kept in the repository.

## 4. Money and leak routes

- The four features handle no money. No float money, no direct `Date`.
- Leak routes are generated (`LEAK_ROUTES_WRITE=1`); the generator excludes
  performance areas while switches are off. Hand-written files were removed.
  Leak-route unit tests: 8 of 8 pass.

## 5. Words

- Competency Arabic labels marked NEEDS NATIVE REVIEW. Every performance
  file's Arabic is marked for native review (the existing pip and switches
  files carry the marker).
- No "approved" or "approval" in performance user text. No compliance or
  endorsement claims found.
- Arabic lines: all 121 lines over 80 bytes were split at a space in 9
  files (runtime values unchanged). `pnpm lines` passes (character count).

## 6. E2E

Shard `perf` on the head before the merge: **66 of 66 passed** (desktop and
phone), including:
- the concern test (now the team manager praises the employee seat, the
  employee reports, HR reads the concern);
- the PIP sign-off chain (HR who opened a plan cannot sign the HR step;
  manager, then General manager, in order);
- the competency self-assessment.

Blank-page shards (on the same pre-merge code):
- blank-ratchet: **timeout** (245 passed, 7 did not run). NOT a pass.
- blank-bank, blank-najma, blank-mirsal, blank-elnilein: pass.

`e2e-shard.mjs verify`: exit 0.
leak-bank-hidden: 14 of 14 pass.

## 7. Gates

| Gate | Result |
| --- | --- |
| `pnpm -r typecheck` | PASS on the merged head (after `pnpm install --frozen-lockfile`; the merge added a dependency) |
| `pnpm lines` | PASS |
| Engine unit tests | PASS: 119 files, 1718 tests (pre-merge) |
| Web unit, pre-merge head | PASS: 605 of 605 files, 7340 tests, 1 skipped |
| Web unit, merged head | 1 FAIL: `ui-conformance` "no screen breaks a rule its baseline does not allow": `#/people/team/org: flat`. Comes from merged integration work (the org chart page), not from the performance features. Not fixed here (open item). 631 of 632 files pass, 7634 tests pass. |
| Golden hr and gm | FAIL. Removed lines: 0. Added lines with switches off: hr 21, gm 18, all from the Setup row and the switch screen (controller accepted these). Golden files NOT regenerated, so the golden shard stays red until someone regenerates it. |
| Blank-page shards | see section 6 |

## 8. UI conformance

Performance rows measured in a browser and merged into
`docs/verification/ui-conformance.latest.json` (33 lines added, 10 removed,
all in performance rows). The conformance test for coverage passes.

## 9. Not done, plainly

1. Merged head: `ui-conformance` fails on `#/people/team/org: flat` (merged
   integration work; owner is the session that owns the org chart).
2. Golden hr and gm: added lines accepted by the controller's ruling, but the
   golden files are not regenerated, so the golden shard fails.
3. blank-ratchet timed out (245 passed, 7 did not run).
4. Full e2e shards other than perf, leak-bank-hidden, and the four blank
   shards were not run.
5. Ask component has no separate guard test (route check tested).
6. talentx ungated undo not fixed (out of scope, per the controller).
7. Feature gaps: PIP edit, withdraw and reminders; competency reducer trusts
   `reports`; values placeholder seed.
