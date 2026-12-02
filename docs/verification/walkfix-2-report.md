STATUS: DONE

# Walk fix 2: "Request a hire" opens with nothing chosen

Branch: claude/walkfix-2-hire-form. Route: #/people/hiring/requests/new
(reached from Requests). Report written for the controller; not sent by
message.

## What was built

- `apps/web/src/people/hiring/RequestForm.tsx`
  - Form starts with Role `""`, Grade `0` (not chosen), Reason `""`.
    Department, Position and number of people keep their defaults
    (state init ~line 85-115).
  - Role, Grade, Reason pickers each start with a placeholder option
    (`Picker`, `value ""`). Grade options are the chosen role's range,
    or every grade any role allows while no role is chosen (`gradeSpan`).
  - Picking a role keeps a grade only if the role allows it; a grade
    the role does not allow is cleared (`keptGrade`). Changing the
    department clears the role (it no longer auto-picks the first role).
  - Missing fields: `gaps` (line ~151). A missing field gets a line of
    text beside it after the first press of "Send for sign-off"
    (`gapText`, ~line 154). The button is `aria-disabled` while any
    required field is missing (line ~537) and stays focusable, so a
    press says what is missing.
  - Cost: `priced` (~line 229). Until Role and Grade are chosen the
    summary says "Choose a role and a grade to see the cost" and shows
    no figure; the action bar shows no first-year cost either.
    Once chosen, `hireCost` is the same call as before.
  - Press of "Send for sign-off": `review()` (~line 259) runs the
    existing checks and opens the confirmation. Nothing is dispatched
    there. "Send request" calls `send()` (~line 271), the only place a
    request is raised.
  - Save draft stores unchosen values as `""` / `0` (`draftNow`, ~line
    233); reopening restores them.
- `apps/web/src/people/hiring/RequestConfirm.tsx`: confirmation sheet
  (the kit's `Sheet`). Repeats role, grade, number of people, reason and
  first-year cost. "Send request" and "Back" (Esc / close also return).
- `apps/web/src/people/hiring/requestGaps.ts`: pure rules
  (`missingFields`, `keptGrade`, `gradeSpan`, `NOT_GRADE`).
- `apps/web/src/demo/hiring-state.ts:113-119`: `ReasonChoice` type;
  `SavedDraft.reason` may be `""`. The raise path still takes a full
  `HiringDraft`, and the form only dispatches once all three are chosen.
- `apps/web/src/people/Picker.tsx`: optional `describedBy` (aria-describedby).
- `apps/web/src/people/hiring/hiring.module.css`: `.gapText` (tokens only).
- `apps/web/src/i18n/en/swHiring.ts` and `ar/swHiring.ts`: 11 new keys
  each (`rfPickRole`, `rfPickGrade`, `rfPickReason`, `rfMissingRole`,
  `rfMissingGrade`, `rfMissingReason`, `rfNeedCost`, `rfConfirmTitle`,
  `rfConfirmLede`, `rfConfirmSend`, `rfConfirmBack`). Arabic keeps the
  file's existing "NEEDS NATIVE REVIEW" header.
- `apps/web/src/people/hiring/RequestForm.tsx` (`GAP_WORD`, ~line 25).
- `docs/design/visual-v2/text-changes.md`: four rows for the new text.

Decisions to check:
1. Reason is required even when the form opens from a budgeted
   position (the position fixes Role and Grade, not the reason).
2. aria-disabled rather than the native `disabled` attribute, so a press
   can say what is missing. Playwright and screen readers treat it as
   disabled.
3. Choosing a role does not pick a grade, and changing the department
   does not pick a role.

## Proof the hiring figures are unchanged

- No change to `packages/demo-data`, `apps/web/src/people/hiring/model.ts`
  or the cost engine (`hireCost`, `budgetRows`).
- Existing unit test "hiring: the figures a decision needs > the list's
  four totals stay as they were" passes unchanged: 1,395,284.67 /
  340,659.67 / 759,600.00 / 295,025.00
  (`apps/web/tests/unit/hiring.test.ts:347-350`).
- New unit test "Request a hire: the cost is the same as before >
  Archive clerk at grade 1 costs AED 82,132.27 for the first year" asserts
  `firstYear` = 8213227n fils and the rendered 82,132.27.

## Default-page text (the golden walk reads these pages)

I did NOT edit `apps/web/e2e/golden/*`, and I did not run the golden
shard. The controller regenerates goldens. Added, changed and removed
text on the default "Request a hire" page:

Added (visible on open):
- "Choose a role" (Role placeholder)
- "Choose a grade" (Grade placeholder)
- "Choose a reason" (Reason placeholder)
- "Choose a role and a grade to see the cost" (cost summary)

Changed (visible on open):
- Role control shows "Choose a role" instead of "Archive clerk"
- Grade control shows "Choose a grade" instead of "Grade 1"
- Reason control shows "Choose a reason" instead of "A new role"
- The cost summary and the action bar show no first-year cost figure
  until Role and Grade are chosen (was AED 82,132.27)
- The "Grade" option list is the full range of grades until a role
  is chosen (was that role's range)

Removed (visible on open): the pre-filled values above and the cost
figures ("A full month, each", "First-year cost", "Left unspent today",
"Left after this hire", the verdict line) on the default form.

Appears only after an action (not on open): "Choose a role before
sending.", "Choose a grade before sending.", "Choose a reason before
sending.", "Send this request?", the confirmation lede, "Send request",
"Back".

## Tests

Unit (new):
- `apps/web/tests/unit/hire-form-start.test.tsx` (10 tests):
  "Role, Grade and Reason show a neutral placeholder";
  "Position and number of people keep their defaults";
  "the cost summary says what is needed and shows no figure";
  "Send for sign-off is disabled until every required field is chosen";
  "Save draft is available with nothing chosen and saves it so";
  "each missing field says so beside it; nothing is sent or opened";
  "a message goes once its field is chosen; the others stay";
  "the grade the role allows is offered; the placeholder is first";
  "repeats the request; Back leaves it unsent; Send request sends it";
  "Archive clerk at grade 1 costs AED 82,132.27 for the first year"
- `apps/web/tests/unit/requestGaps.test.ts` (5 tests).

Unit (existing, passing unchanged): `hiring.test.ts` (incl. the four
totals), `hirepol`, `hirecost`, `recruiting`, `postings`, `desk-hiroi`,
`home-board`, `waiting-count`, `chairman-hide-amounts`, `seat-matrix`,
`module-state`, `kernel-registry`.

e2e (updated, not weakened): `apps/web/e2e/hiring-req.spec.ts` and
`apps/web/e2e/hiring.spec.ts`. The form now needs its choices. Each form
send chooses Role, Grade and Reason first, then "Send request" in the
confirmation. One added assertion per form test that the button is
`aria-disabled` on open. The first test keeps the Driver template's role
(Archive clerk, set by the template) and its 3 years. In `hiring.spec.ts`
the job-description check moved after the choices, because the text now
fills when a role is chosen. Request-record "Send for sign-off" clicks are
unchanged.

## Checks (exit codes)

- `pnpm install --frozen-lockfile`: 0
- `pnpm -r typecheck > /tmp/tc.log 2>&1`: 0 (run again after last edits: 0)
- `rm -rf apps/web/e2e-progress; pnpm lines`: 0 (rm succeeded)
- `cd apps/web && npx vitest run tests/unit`: 0 (598 files, 7213 passed,
  1 skipped; no skip added by this change)
- Hiring unit tests named above: 0
- `E2E_BASE_URL=http://localhost:4290 npx playwright test
  e2e/hiring.spec.ts e2e/hiring-req.spec.ts --project=desktop
  --workers=1 --trace off`: 0 (7 passed)
- Same, `--project=phone`: 0 (4 passed, 3 skipped by the spec's own
  desktop-only guard)
- Preview server on E2E_PORT=4290 (not 4173); `e2e-shard.mjs stop`: 0

Not run: `e2e-shard verify`, the golden shard, `leak-bank-hidden`. No
new e2e spec was added, so verify is not affected.

## Not done / open

- Arabic strings need native review (marked in the file header and in
  text-changes.md).
- The golden text above needs the controller's regeneration.
