STATUS: NOT DONE: the exit-files e2e spec fails on the base commit too (an axe check on "Minimum on shift" on desktop, and a phone timeout on the E-signatures page), so its Record leave step could not be reached; the three fixes are committed and verified otherwise.

# Walk fix 12: exit, settlement wording, and leave for someone

Branch `claude/walkfix-12-exit-leave`, from `claude/v2-integration` at c85585e.
Commits: 0ce264e (A), 2eda3f0 (B), b3ea191 (C). The base for every
comparison is c85585e, which I also ran as a separate worktree on port 4301.

## Fix A: starting a leaver's exit is hidden

**Cause (reproduced on c85585e).** The only route to the existing form
was the command bar (`apps/web/src/nav/areas/people-moves.ts:47-51`,
label "Resignations", roles HR_GM). Nothing on the People screens linked
to it. On c85585e the People header showed only "Add employee"
(`PeopleWorkspace.tsx:102-106`, the live route for `#/people`), and the
person's "..." menu held only "Copy email" and "See time off"
(`people/Profile.tsx:252-256`). The Endings form ignored any person in
the address (`people/moves/Moves.tsx:32`, `Ending.tsx:60`), so the person
had to be chosen again.

**What changed.**
- `people/moves/exitAccess.ts:1-14` (new): `mayStartExit(role, readOnly)`
  is HR or the General manager, not read only. It matches the seats
  that already open Resignations (the nav and `Moves` guard). `canBeEnded`
  is employed (active or probation) only.
- `people/Profile.tsx:257-260`: "End employment" in the existing "..."
  menu, opening `#/people/moves/end/<id>`.
- `people/PeopleWorkspace.tsx:109-114`: "Record a leaver" in the header,
  linking to `#/people/moves/end`. The workspace's Leavers view is one of
  its views, so the action shows there. FilterList has no segment-aware
  action slot, so the action sits in the header for every view.
- `people/PeopleList.tsx:72-76`: the same link on the table view
  (`#/people/table`).
- `people/moves/Moves.tsx:32`: passes the address id to `Endings`.
- `people/moves/Ending.tsx:60-70,134`: `Endings({ preId })` opens the form
  with that person chosen. A person who is not on the staff list is
  ignored.
- Unchanged: the nav entry, `Moves` guard, `startBlock` and every other
  rule. Nothing is wider.

**Text added.** English / Arabic (Arabic for native review):
- "Record a leaver" / "تسجيل موظف مغادر" (People header, HR and GM)
- "End employment" / "إنهاء الخدمة" (person's "..." menu, HR and GM)

**Tests (new, `tests/unit/walkfix-12-exit.test.tsx`).**
- A: who may start an exit
- HR and the General manager, not read only, may start one
- every other seat, and a read-only view, may not
- only a person still employed can be ended
- People: Record a leaver links to the existing flow for HR and GM
- People: no Record a leaver for a manager, IT or an employee
- record: More actions offers End employment for HR, not for IT
- the ending form opens with the person already chosen

Live check on the preview (scripted browser run): HR's People header has
"Record a leaver" with href `#/people/moves/end`. "End employment" on
`#/people/emp-001` opens the form at `/people/moves/end/emp-001` with
emp-001 selected.

## Fix B: a waiting resignation says what happens next

**Cause (reproduced by reading the code and the base build).**
- The status reads "Waiting for <name>" (`resign/model.ts:157-168`) and
  nothing says when the figure exists. The row (`resign/List.tsx:60-63`)
  and the record's next line (`resign/RecordPage.tsx:63-65`, base) had
  no such sentence.
- The Settlement tab is shown only once accepted
  (`resign/RecordPage.tsx:125-129`, base). The engine's calculation
  itself has no status gate: `settlementOf` (`resign/leaver.ts:79-103`)
  needs only a person record and a basic-pay line. So an estimate was
  possible but hidden.
- The true rule, from `resign/flow.ts:58-76`: the line manager signs
  off (when there is one), then HR accepts. For an ending HR records,
  the General manager signs off. The settlement figure exists once the
  last step is done (`progressOf`, `flow.ts:79-97`).

**What changed.**
- `resign/model.ts:160-166`: `settleWhen(r, t)` reads the chain's last
  step. It gives "once HR accepts" for a normal resignation and "once
  the General manager signs off" when the General manager is the last
  step.
- `resign/List.tsx:14,67`: that sentence under the status of a waiting row.
- `resign/RecordPage.tsx:76,145`: the same sentence on the waiting
  record's next line, and a waiting record's Settlement tab shows
  `EstimateTab`.
- `resign/Leaving.tsx:34-53`: `EstimateTab` shows "Estimate, not final"
  with the existing `settlementOf` total in `<Money/>`. Pay seats only
  (the `canSeePay` gate, the same as the settlement).
- `people/moves/Ending.tsx` (Endings rows): a line under "Waiting for ..." on an ending
  HR records, with the General manager rule.
- The accepted figure and its tab are unchanged.

**Text added.**
- "The final settlement is worked out once HR accepts the resignation."
  / "... once the General manager signs off the resignation." (the
  General manager wording is the ending's own rule)
- "Estimate, not final" / "تقدير، وليس نهائيًا"

**Figures.** James Whitfield is untouched: 191,702.27 and 173,928.08 are
checked by the existing `resign-lifecycle` headline test (19170227n) and
by `exit-settlement.spec.ts`, both passing.

**Tests (new, `tests/unit/walkfix-12-settle.test.tsx`).**
- B: what happens next, and the estimate label
- employee resignation: the settlement waits for HR to accept
- an ending HR records: the settlement waits for the General manager
- the Arabic says the same rule in Arabic

## Fix C: Record leave for someone (sick leave for a manager to decide)

**Cause (reproduced).** `time/more/LeaveFor.tsx` on c85585e:
- the button and toast say "Send to their manager" and "Leave recorded;
  <name> decides." (`time/more/words.ts:6,11`);
- the row chip shows the bare word "Waiting" (`LeaveFor.tsx:53`);
- the range check returns the generic "That range has no working days."
  with no reason (`LeaveFor.tsx:84`). The 2 to 3 December range is the
  sample "UAE National Day" holiday (`packages/demo-data/src/wpd-templates.ts`
  282-292), so the count is 0 halves (`demo/data/people.ts` `countDays`).
- The page's lede ended "It goes to their manager like any request."

**What changed.**
- `time/more/words.ts:3-40`: the lede, button, toast and row now say
  "sent ... for a decision". The record block is typed as `RecordWords`.
  `recordAr` (`words.ts`) is the full Arabic record block, marked for native review.
- `time/more/LeaveFor.tsx:19-34`: `wordsFor(lang)` picks the locale.
  `noDaysText` joins the reason: holidays by name, then rest days.
- `time/more/LeaveFor.tsx:73`: the row chip reads "Waiting for <manager>"
  from the request's `approverId`.
- `time/more/LeaveFor.tsx:105-106`: the refusal calls
  `data.people.skippedDays`.
- `demo/data/people.ts:277-296` (new `skippedDays`, beside `countDays`):
  the same working-day rule, returning the rest-day count and the
  holiday names once each. `demo/data/people-types.ts` adds the type.
- Unchanged: who decides sick leave, `approverOf`, the leave rules and
  the count itself.

**Text changed (English / Arabic).**
- Lede: "HR records leave for a person who asked in person or by
  message. It is sent to their manager for a decision." (was "...It goes
  to their manager like any request.")
- Button: "Send to their manager for a decision" (was "Send to their manager")
- Toast: "Sent to <name> for a decision" (was "Leave recorded; <name> decides.")
- Row: "Waiting for <name>" (was "Waiting")
- No working days: "That range has no working days. Public holiday:
  UAE National Day." and/or "Rest days (Saturday and Sunday): <n>."

**Tests (new, `tests/unit/walkfix-12-leave.test.tsx`).**
- C: Record leave wording and the no-working-days reason
- the page, the button and the toast say sent for a decision
- the row says Waiting for the named manager
- 2 to 3 December: the reason names the public holiday
- a Saturday and Sunday: the reason names the rest days
- Arabic has every record word, with the same reason

Scripted browser run on the new build (HR): the lede reads the new
wording; 2 to 3 December gives "That range has no working days. Public
holiday: UAE National Day."; 7 to 8 December sick leave for Maria Santos
gives the toast "Sent to Mariam Al Suwaidi for a decision".

## Deviations and limits (read these)

- **The button does not name the manager.** The manager depends on the
  person picked inside the form, and `ApprovalForm` shows one fixed
  checker. The button and the page say "their manager for a decision";
  the toast and the row name the manager.
- **The settlement sentence names HR for a normal resignation.** The
  brief's example ("once the General manager signs off") is the rule
  for an ending HR records. For an employee's resignation the true last
  step is HR accepting, so the sentence says that. Both are read from the chain.
- **Estimate is on the Settlement tab, not in the list row.** A figure
  on the row would be a new money figure in every list.
- **Holiday names are English.** The holiday calendar is English sample
  data, so the Arabic reason shows the English holiday name.
- **Existing tests:** none changed. No existing expectation was edited.
- **Not run:** the Record leave e2e step. `exit-files.spec.ts` fails
  before reaching it (see below), so the page was checked by the scripted run only.
- **Attribution:** the commit trailers are `Co-Authored-By: Claude
  <noreply@anthropic.com>` and the session line. The model name is
  omitted, following the rule against model identifiers in repository artifacts.

## Default-page text changes (golden walk, per seat)

I ran the golden walk on the new build and on c85585e (as a throwaway
spec writing to scratch; the golden files were not edited). Diffing the
two walks shows exactly three default-page lines that changed:

| Seat | Page | Change |
| --- | --- | --- |
| HR | Record leave for someone (lede) | removed "It goes to their manager like any request." added "It is sent to their manager for a decision." |
| HR | People (header, every view) | added "Record a leaver" |
| GM | People (header, every view) | added "Record a leaver" |

Waiting resignations and the Endings rows are not in the default demo
data (the resignation list walk is empty), so the settlement sentence and
the estimate do not appear in the default walk. The committed golden
files already differ from both builds (for example "Work", "Z", "0 of 0",
initials); those differences predate this work and are not changed here.

## Tests and checks

Exit codes (real codes, not read after a pipe):
- `pnpm install --frozen-lockfile`: 0
- `pnpm -r typecheck > /tmp/tc.log 2>&1; echo exit=$?`: 0
- `rm -rf apps/web/e2e-progress`: 0; `pnpm lines`: 0
- Unit (vitest): the three walkfix files (15 tests) plus the resign, settle,
  moves, leave, people, exit, bulk-exit, leaver, timeoff, partleave,
  hrflags-render and time files: 30 files, 332 tests, all passed.
- e2e on the new build (`E2E_BASE_URL` set to the preview on port 4300,
  desktop and phone), eight specs together: `resign`, `people-moves`,
  `exit-files`, `exit-settlement`, `exit-sign`, `ux-people-lifecycle`,
  `leave-advance`, `partleave`: 24 passed, 2 failed (`exit-files`, below),
  14 skipped by the existing phone-only guards. `labour-rules`: 12 passed
  on both projects.
- e2e `exit-files.spec.ts`: 2 failed. The same two failures on c85585e:
  desktop axe `label-content-name-mismatch` on "Minimum on shift"; phone
  timeout waiting for the E-signatures "All N" button. Not caused by
  these changes, not fixed here (outside the three findings), and the
  spec was not weakened.
- Golden walk: no new golden text beyond the three lines above, and
  e2e/golden was not edited.

## Notes on how the work was done

Three read-only Haiku (medium) agents located the code behind each
finding, in parallel. I checked each file myself before editing.
