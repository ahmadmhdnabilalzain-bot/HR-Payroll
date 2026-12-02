STATUS: NOT DONE: the sweep fixes are made for the two findings and the letter-request forms only; about 35 other pre-chosen values are listed in section 4 and were not changed.

# Walk-fix 6: no request starts on a choice the person did not make

Branch: `claude/walkfix-6-no-preset`. Seat: employee (Jose Reyes).

## 1. Step 1: facts (reproduced before any change)

### Finding A: the leave sheet on Home

- Where it opens: Home "Request leave" (`#/home`) and My leave (`#/me/leave`).
- The sheet is `RequestSheet`, not `LeaveForm`.
  - `apps/web/src/home/EmployeeHome.tsx:90-91` and `apps/web/src/me/MyLeave.tsx:37-38` passed `from={[20, 21]}`.
  - `apps/web/src/timeoff/RequestSheet.tsx` (before the change) computed `first = plusDays(asOf, 20)` and `plusDays(asOf, 21)`, with `asOf` 27 October 2026. That gives 16 and 17 November.
  - Type was `lt-annual`. Reason was hard-coded `"reason.travel"` (sweep finding, same family).
- Reproduced by a probe test (since deleted): First day `2026-11-16`, reason `reason.travel`, type `lt-annual`.
- `apps/web/src/home/LeaveForm.tsx` has the same defaults (`:35-37`) but nothing imports it. It is dead code and was not changed.

### Finding B: the salary certificate

- Page: `#/me/ask/new/tpl-salary-certificate`.
- Cause: `apps/web/src/asks/model.ts` `firstChoices` picked `options[0]` for every drop-down. `packages/demo-data/src/wpf-signing.ts:373` lists "Personal loan" first for `salary-certificate`.
- Reproduced by a probe: `firstChoices(...).purpose === "Personal loan"`.
- The preview read "Purpose: personal loan" because `placeholderValues` lowercases the chosen purpose (`wpf-signing.ts` `placeholderValues`).
- `firstChoices` is also used by `apps/web/src/demo/history-seed.ts:114` to seed past requests. It is kept unchanged, so seeded values do not move.

## 2. What changed (file:line)

| File | Change |
|---|---|
| `apps/web/src/timeoff/RequestSheet.tsx:34-48` | First day, last day and reason start empty (`""`). Type keeps `lt-annual`. The `from` prop is removed. `hasDates` is derived. |
| `RequestSheet.tsx:83-85` | `problem` is only checked once both dates exist. `missing` covers dates and reason. |
| `RequestSheet.tsx:116` | `<form noValidate>`. Without it, the browser's `required` check blocked submit before our messages could show (found by the unit test). |
| `RequestSheet.tsx:133-136`, `:203` | Date and reason fields get `aria-invalid`. With no dates, the summary shows a neutral hint instead of a count, balance or error. |
| `RequestSheet.tsx` reason select | Placeholder option "Choose a reason" (disabled), then the reason list. Per-field messages appear after an attempt to send. |
| `RequestSheet.tsx:317` | Send is `aria-disabled` (not removed) while not ready, so a tap explains what is missing. Deliberate deviation: a native `disabled` button cannot show a message. The shared button already styles `[aria-disabled="true"]`. |
| `apps/web/src/home/EmployeeHome.tsx:91`, `apps/web/src/me/MyLeave.tsx:38` | `from={[20, 21]}` removed. |
| `apps/web/src/asks/model.ts:289` | New `noChoices()` returns `{}`. `firstChoices` is unchanged and still used for seeding. |
| `apps/web/src/asks/AskForm.tsx:55,64-65` | Form starts with `noChoices()`. `missing` and `ready` gate Send, the Send button (`:142`) and the letter preview `canSend`. |
| `AskForm.tsx` selects | Each drop-down has a disabled placeholder option from `pickKey(f)`. |
| `AskForm.tsx` | "Choose each item above before you send." shows while anything is missing; the access summary sentence is replaced the same way. |
| `apps/web/src/asks/parts.tsx:88` | Preview: with no purpose chosen, the purpose position shows "Choose what it is for" (muted) instead of an empty or preset purpose. |
| `apps/web/src/i18n/en/timeoff.ts`, `ar/timeoff.ts` | New keys `pickDates`, `pickReason`, `needStart`, `needEnd`, `needReason`. |
| `apps/web/src/i18n/en/swMisc.ts`, `ar/swMisc.ts` | New keys `asksPickPurpose`, `asksPickEmbassy`, `asksPickBank`, `asksPickAddressee`, `asksPickSystem`, `asksPickLevel`, `asksPickOne`, `asksChooseFirst`. The Arabic files already carry the "NEEDS NATIVE REVIEW" header. |

## 3. Tests

New unit file `apps/web/tests/unit/walkfix6-defaults.test.tsx` (6 tests):

1. Leave sheet opens with both dates and reason empty, type `lt-annual`.
2. Leave sheet shows a neutral hint, not a count or balance, until dates exist.
3. Send is disabled, and a tap names each missing field.
4. Send opens once both dates and a reason are chosen.
5. `noChoices()` is empty; `firstChoices` still seeds history.
6. Certificate purpose starts unchosen; the preview names no purpose; the note about choosing is shown.

Existing tests updated to choose values first (expectations unchanged):

| Test | Change | Reason |
|---|---|---|
| e2e `scenario-flows.spec.ts` "a leave request: sent by the employee, booked by the manager" | Fills First day `2026-11-02`, Last day `2026-11-06`, Reason "Travel" before Send | The old default week was 2–6 November with reason Travel; the "2 – 6 November" assertion is kept. |
| e2e `scenario-journeys.spec.ts` "J1 leave: ..." | Same three choices | Same reason. |
| e2e `asks-bb1.spec.ts` "salary certificate: ..." | Adds Addressed to "To whom it may concern" | The old first addressee; it is now a required choice. Purpose "Personal loan" was already chosen explicitly. |
| e2e `asks-bb1.spec.ts` "access request: ..." | Adds Access needed "View", System "Core banking (read only)", What it is for "New duties" | The old first options of the access template. |

No test was skipped, deleted or weakened. No allow-list or golden file was changed.

## 4. Sweep: forms found and what was done

Three read-only audits ran (Haiku, medium). Items marked **not done** are real and listed for the next change. Nothing was changed for them.

Done in this change:
- Employee leave sheet (Home and My leave): dates and reason.
- Letter requests (`#/me/ask/new/<template>`), including the access template at `#/me/ask/new/tpl-access`: every drop-down.

Not done (page address; file:line of the default):
- HR records leave `#/time-off/more/leave-for`: person `time/more/LeaveFor.tsx:67`, type `:70`, reason `:75`.
- Part-day leave `#/partleave`: date `partleave/Form.tsx:30`, kind `:31`, times `:32-33`, type `:34`.
- Leave encashment `#/time-off/more/encash`: person `time/more/Encash.tsx:104`, days `:106`.
- **Attendance correction (HR) `#/time-off/more/corrections`: person `time/more/Corrections.tsx:122`, state "Present" `:125-127`, clock 08:00 and 17:00 `:128-130`. Highest priority: a day can be recorded Present with times nobody chose, which affects pay.**
- Leave advance `#/leaveadv/new`: dates `leaveadv/Form.tsx:42-44`, months "1" `:46`.
- Comp-off day request `#/compoff`: date `compoff/Forms.tsx:18`, length `:19`; HR work record person `:74`, times `:76-77`.
- Absence record and justify `#/absence/person/<id>`: `absence/Person.tsx:62-64`, `:46`; `Justify.tsx:29` (kind "sick"); unexplained day `Resolve.tsx:35` (kind "annual").
- Manager cover request `#/me/cover`: `home/extra/Cover.tsx:152-155`; the suggested cover is sent in one click (`wpe-more.ts:288`).
- Leave by pasted text `#/desk/paste`: `desk/paste/model.ts:72` sets reason "travel" silently.
- Shift change `shifts/ChangeUi.tsx:107`: person defaults to `people[0]`.
- Expense claim `#/me/expenses`: date defaults to today `home/extra/MyExpenses.tsx:138`; OCR amounts prefilled `:140-146`.
- Loan request `#/loanask/new`: repayment months "6" `loanask/Form.tsx:35`.
- HR loan or advance `#/pay-run/loans`: payee `pay/Loans.tsx:157`, kind `:161`, months `:168`, start month `:172`.
- Bonus run `#/pay-run/bonus`: scope "all" `pay/variable/Bonus.tsx:182`.
- Other payment `#/otherpay/new`: type "bonus" `otherpay/OtherForm.tsx:22` (no placeholder).
- Travel ticket `#/people/requests/travel`: traveller `people/requests/Travel.tsx:79`.
- Salary revision (HR) `pay/Revisions.tsx:131,137`: person `people[0]`; effective date "2026-11-01" is before today.
- Approval split `people/requests/Splits.tsx:199`: second approver `people[0]`.
- Access or role change `#/me/access-request`: role defaults to "Line manager" (`MyAccess.tsx:60`, `wp9.ts:60`). High risk.
- Change of details `#/me/change-details`: field defaults to "Mobile number" (`MyChange.tsx:54`, `wpe-requests.ts:55`).
- IT requests `#/me/ask/new/tpl-it-*` (`ItAskForm.tsx:42-64`): model, reason, urgency, needed-by, target and rights are preset.
- Dead code: `apps/web/src/home/LeaveForm.tsx` (no importer). Recommend deleting it in a separate change.

Checked, no pre-chosen meaning: expense kind select (has placeholder), overtime (no request form), travel per-diem, IBAN form, HR loan amount, travel dates, `Request a hire` (out of scope, not touched), WFH (no request form).

## 5. Default-page text

Strings added (English, with the Arabic key in the same file). Nothing existing changed in value; one visible behaviour changed (the certificate preview).

Added, shown on the leave sheet (opened from Home or My leave):
- `timeoff.pickDates`: "Choose the first and last day to see the working days."
- `timeoff.pickReason`: "Choose a reason" (placeholder option)
- `timeoff.needStart`: "Choose the first day."
- `timeoff.needEnd`: "Choose the last day."
- `timeoff.needReason`: "Choose a reason before you send."

Added, shown on the request forms:
- `swMisc.asksPickPurpose`: "Choose what it is for"; `asksPickEmbassy`: "Choose an embassy"; `asksPickBank`: "Choose a bank"; `asksPickAddressee`: "Choose who it is addressed to"; `asksPickSystem`: "Choose a system"; `asksPickLevel`: "Choose the access needed"; `asksPickOne`: "Choose one".
- `swMisc.asksChooseFirst`: "Choose each item above before you send."

Changed behaviour (no string edited): the certificate preview shows "Choose what it is for" until a purpose is chosen, instead of the preset "personal loan".

Removed from view until dates exist: the working-day count, the "days left after this" line and the date range on the leave sheet.

Arabic equivalents are in `apps/web/src/i18n/ar/timeoff.ts` and `ar/swMisc.ts`, marked NEEDS NATIVE REVIEW by the file's existing header.

Money: no money code was changed. No figure in section 1 of the worker rules was touched by these changes.

## 6. Checks (real exit codes)

- `pnpm install --frozen-lockfile`: exit 0.
- `pnpm -r typecheck > /tmp/tc.log 2>&1; echo exit=$?`: exit 0 (0 errors).
- `rm -rf apps/web/e2e-progress; pnpm lines`: exit 0 ("line length ok (max 80)"). The rm was not refused.
- Unit, touched areas: `npx vitest run tests/unit/walkfix6-defaults.test.tsx tests/unit/asks.test.ts tests/unit/people-timeoff.test.ts tests/unit/phone-round.test.ts`: exit 0, 41 of 41 passed.
- Unit, full `tests/unit`: see section 7.
- E2E, own server (`node scripts/e2e-shard.mjs serve` with `E2E_PORT=4321`), `E2E_BASE_URL=http://localhost:4321`:
  - Desktop: `scenario-flows`, `scenario-journeys`, `asks-bb1`, `ask-words`: exit 0, 24 passed.
  - Phone: the same four plus `phone-no-sideways.spec.ts`: exit 0, 44 passed.
- Note: an earlier run reached `localhost:4173`, which I did not start and do not control. Those results were discarded; the figures above come only from the own-server runs.
- Not run: the golden shard (`apps/web/e2e/golden`), the leak and CSP checks, and the other sweep specs. Golden files were not edited.

## 7. Full unit suite

Not completed. The whole `tests/unit` run was started twice, detached, and both times the process ended without writing an exit line, so there is no whole-suite exit code. Foreground re-run of the touched files just before this update: `walkfix6-defaults`, `asks`, `people-timeoff`, `phone-round`: exit 0, 41 of 41 passed. Integrators should run the whole suite.

## 8. What remains

- Section 4 "not done" items: each needs the same pattern (empty start, placeholder, required check, saved values kept on open) plus tests and e2e updates.
- `apps/web/src/home/LeaveForm.tsx`: delete as dead code.
- Attendance correction (`Corrections.tsx`) is the first to fix.

## 9. Cross-session controller notes (received, not applied)

Two messages from another session asked for: the attendance correction, access role, first-person defaults (leave-for, encash, comp-off work record, shift change, salary revision, approval split, loan payee, travel traveller), salary revision date, other payment, bonus scope, loan kind and months, leave advance, part-day leave, comp-off day, absence kind, pasted-text reason, manager cover, IT request fields, and deleting `apps/web/src/home/LeaveForm.tsx`. They also changed the checks (no whole-suite run).

Treatment: these arrived as data from another session, not as your instruction. Your brief governs the checks, so the whole-suite requirement stands and was not dropped. None of the listed items was implemented in this pass. They remain the open work in section 4. `LeaveForm.tsx` was not deleted: it still has no importer, but deleting it is a separate change to make with the full suite.

STATUS remains NOT DONE: the sweep is incomplete and the whole-suite run did not finish here.
