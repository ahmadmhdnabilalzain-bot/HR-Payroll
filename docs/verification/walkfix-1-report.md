STATUS: DONE

# Walk fix 1: a reason for declining leave (branch claude/walkfix-1-decline-reason)

## What was built (file:line)
- Decline now opens a sheet that asks for a Reason (3 to 200 characters,
  trimmed). Nothing is declined until "Decline request" is pressed with a
  valid reason. Enter submits the form when valid; Escape and Cancel close
  with no change; the field takes focus on open; Cancel and Escape return
  focus to the Decline button.
- Rule: apps/web/src/demo/decline-reason.ts:1-23 (limits, trim, length).
- Store: apps/web/src/demo/state.tsx: new state `declineReasons`
  (line ~70), action `decline-leave` (line ~90), reducer case (line ~171);
  refused without a valid reason, when already decided, or when locked.
  `undecide` (the toast's Undo) clears the reason too (line ~182).
- Rows: apps/web/src/demo/time-off.ts `RequestRow.declineReason` and
  `reasonOf` (the reason appears only on a declined row).
- Audit: apps/web/src/demo/audit-actions.ts:48 and `declinedLeave` (~line
  498). Line reads "X declined time off for Y. A reason was given." and never
  copies the reason.
- Sheet and button (one control, used everywhere leave is declined):
  apps/web/src/timeoff/DeclineSheet.tsx, apps/web/src/timeoff/DeclineLeave.tsx,
  apps/web/src/timeoff/DeclineLeave.module.css. The sheet sits inside whole-row
  links, so its clicks are stopped at the host (DeclineLeave.tsx) to stop a row
  from opening its page.
- Wired into the leave screens:
  - Time off page #/time-off: apps/web/src/timeoff/Requests.tsx:184 (button),
    reason line after the notes.
  - Home manager card "Waiting for you" and the team lists, My leave, and the
    person's Requests tab #/people/<id>/requests (all share the one
    RequestList): apps/web/src/home/RequestList.tsx:107 (Decline), reason line.
  - Home decisions list for leave-kind items: apps/web/src/home/Approvals.tsx:167.
  - Bell note to the employee: apps/web/src/timeoff/notes.ts (reason appended).
- Book (approve) stays one click everywhere.
- Undo toast still works: it calls `undecide`, which clears the reason.
- Module expectations: apps/web/src/timeoff/kernel.expect.ts (declares the
  new state key and audit line for the registry test).
- Strings: apps/web/src/i18n/en/timeoff.ts and ar/timeoff.ts (keys
  declineTitle, declineReasonLabel, declineReasonHint, declineReasonShort,
  declineReasonLong, declineSubmit, declineCancel, reasonShown). Arabic is
  marked for native review in docs/design/visual-v2/text-changes.md.

## Default-page text
None added or changed on a default page. The sheet and reason lines appear
only after a decline made in the demo. Golden files were not touched.
(Seeded package rejections carry no reason in the demo data, so they show
no reason line.)

## Tests (all pass)
- Unit, new: tests/unit/decline-reason.test.ts (5 tests: refused without a
  valid reason; stored trimmed and shown; refused when already decided; undo
  clears reason; audit line says a reason was given, without the text).
- Unit, new component: tests/unit/decline-sheet.test.tsx (opens with the
  field focused; Decline request disabled until valid; trimmed submit on
  form submit; invalid not submitted; Cancel closes with no decision).
- Unit, updated (equally specific): tests/unit/people-timeoff.test.ts
  "package-pending-requests-follow-the-decision" now declines with a reason
  and asserts the stored reason, instead of an instant decline.
- Unit, updated registry expectations (additions only, nothing weakened):
  tests/unit/audit-coverage.test.ts (BASE list + line), apps/web/src/demo/
  audit-coverage.ts (LEGACY_AUDITED), apps/web/src/timeoff/kernel.expect.ts.
- Full unit suite: `npx vitest run tests/unit` in apps/web: 598 files passed,
  7208 tests passed, 1 skipped, exit 0.

## Checks (real exit codes)
- `pnpm install --frozen-lockfile`: exit 0.
- `pnpm -r typecheck > /tmp/tc.log 2>&1`: exit 0 (after fixes).
- `rm -rf apps/web/e2e-progress; pnpm lines`: exit 0 (the rm was accepted).
- Unit: full suite exit 0 (see above).
- e2e with `E2E_PORT=4399 node scripts/e2e-shard.mjs serve` (checked: listener
  is this checkout's apps/web, HTTP 200). Then `npx playwright test` on
  e2e/scenario-flows, scenario-journeys, time-finish, partleave, ux-flow,
  home-me, w1c-misc (desktop and phone, --workers=1 --trace off): 90 passed,
  4 skipped, exit 0. Server stopped afterwards.
- Not run: the other leave specs listed by the read-only agent (compoff-bradford
  is comp-off, which is not changed).

## Other one-click declines (not changed; listed for the controller)
Source: a read-only inventory pass (Haiku). Entries marked "unsure" were not
traced to the store action by hand. Reason asked first is as the pass found it.
Pages are the hash routes; files are the components.

| Request kind | Page | File:line | Reason first |
|---|---|---|---|
| Overtime claims | #/time-off/overtime (+ /crew) | time/Overtime.tsx:54,80 | no |
| Time corrections | #/time-off/more/corrections | time/more/Corrections.tsx:97 | no |
| Expense claims, pay-list approvals | #/pay-run/expenses; pay-list pages | pay/Expenses.tsx:73,174; pay/parts.tsx:125,185 | no |
| Bonus | #/pay-run/bonus | pay/variable/Bonus.tsx:69,246 | no |
| Commission | #/pay-run/commission; #/commissions/statements | pay/variable/Commission.tsx:85; commissions/Month.tsx:78 | no |
| Desk bonus | #/desk/bonus | desk/bonus/Bonus.tsx:222 | no |
| Pay corrections | #/pay-run/run-corrections | payrun/corr/CorrPage.tsx:182 | no |
| Pay run sign-off (checker) | pay-run approve step | payrun/ApproveStep.tsx:193 | unsure |
| Supplier account change | payables supplier page | payables/Suppliers.tsx:265 | no |
| Bill | #/payables/bills | payables/BillPage.tsx:167 | yes |
| Payment batch | payables payments | payables/Payments.tsx:212 | unsure |
| Budget approval / plan | #/budgets | budgets/ApprovalPage.tsx:122; budgets/PlanPage.tsx:99 | no / yes |
| Purchase requisition / order | #/purchase/requisitions; #/purchase/orders | purchase/Requisitions.tsx:317; purchase/order-page.tsx:196 | yes / unsure |
| Sales quote / invoice | #/sales/quotes; #/sales/invoices | sales/Quotes.tsx:115; sales/InvoiceActs.tsx:121 | yes |
| CRM quote | #/crm/quotes | crm/QuoteActions.tsx:110 | yes |
| POS sign-off | #/pos | pos/Overview.tsx:114 | unsure |
| Pro request reply, quotation, invoice | #/people/papers/pro | pro/CaseRecord.tsx:118,171; pro/MoneyPanel.tsx:113 | no / unsure |
| Tax return | tax returns | taxreturns/SignOff.tsx:81 | yes |
| Temp staff timesheet | #/tempstaff/sheets | tempstaff/Sheets.tsx:57 | yes |
| Talent pay proposal, verify | #/talent-payprop/proposals; #/talent-verify | talentx/payprop/Panel.tsx:196; talentx/verify/CasePage.tsx:136 | no |
| Resignation step | #/resign | resign/Decide.tsx:47 | no |
| Residency | #/residency | residency/ResidencyView.tsx:89 | no |
| Candidate rejection | #/people/recruiting | recruiting/panels/CandidateDecision.tsx:91 | unsure |
| Appraisal outcome | people appraisal | people/appraisal/OutcomesTab.tsx:102 | no |
| New hire | #/people/more/new | people/more/NewEmployee.tsx:151 | no |
| Hiring budget change | #/people/hiring/budget | people/hiring/Budget.tsx:298,410 | yes |
| Profile change | #/people/requests/changes | people/requests/Changes.tsx:92 | no |
| Travel request | #/people/requests/travel | people/requests/Travel.tsx:172 | no |
| Access request | #/people/requests/access | people/requests/Access.tsx:106,115; chain.tsx:71 | no |
| Staff paper request | #/people/papers/requests | people/papers/Requests.tsx:171 | no |
| Helpdesk site visit | #/helpdesk | helpdesk/Visits.tsx:73 | no |
| HR ask | #/me/ask | asks/AskRecord.tsx:117,257 | yes |
| Comp-off | #/time-off/more/comp-off | compoff/Requests.tsx:72-83 | yes |
| Shift change | #/time-off/shifts | shifts/ChangeUi.tsx:84 | yes |
| Open shift claims, swaps | #/time-off/shifts | shifts/OpenShifts.tsx:96,166 | no |
| Manager shift swap | #/time-off/schedules | ops/Schedules.tsx:112 | no |
| Own time-fix | #/me/timecard | time/extra/MyTimeCard.tsx:170 | no |
| Time-off grants, encashment | #/time-off/more/grants; /encash | time/finish/Grants.tsx:120; time/more/Encash.tsx:169 | no |
| Fleet fines | #/fleet/fines | fleet/FineActions.tsx:177 | no |
| Learning completion | #/learning/review | learning/Decide.tsx:61 | yes |
| Warnings suggestion | #/warnings/suggest | warnings/Suggest.tsx:57 | yes |
| Suspension | case page | suspension/Actions.tsx:128 | yes |
| Contract step | #/contracts | contracts/Steps.tsx:75 | yes |
| IT request | #/it/requests | it/Fulfil.tsx:112,142; it/ItRecord.tsx:124,226 | yes |
| Document read draft | #/docread | docread/List.tsx:150 | no |
| Emirati record | emirati page | emirati/Records.tsx:151 | no |
| Air ticket claim | #/airticket | airticket/Queue.tsx:76 | no |
| Asset category, asset run | #/assets | assets/Categories.tsx:88; assets/RunPage.tsx:174 | no / yes |
| Bulk exit run | #/bulkexit | bulkexit/RunPage.tsx:66 | yes |
| Other payments, loan request | #/otherpay; #/loanask | otherpay/OtherPage.tsx:139; loanask/RecordPage.tsx:80 | unsure |
| Ledger journal, mapping, periods, export | #/ledger/*; #/gexport | ledger/Decide.tsx:56; ledger/MapWaiting.tsx:87; ledger/PeriodsPage.tsx:66; gexport/Accounting.tsx:217 | mixed |
| Intel contractors, role creep | #/intel/contractors; #/intel/role-creep | intel/ops/ContractorsPage.tsx:98; intel/ops/CreepPage.tsx:109 | yes |
| Intel bus-factor, law, step-up, pay liability, slider, proposals | #/intel/* | intel/ops/BusFactorPage.tsx:106 and siblings | no |
| Desk vendors, cover; Home decisions (non-leave) | #/desk/vendors; #/desk/cover; #/home/decisions | desk/vendors/Vendors.tsx:140; desk/cover/Cover.tsx:136; home/Approvals.tsx:171 | no |
| Devices match | #/devices | devices/Match.tsx:113 | yes (not in the pass table; noted by it) |

Leave kinds in Home decisions (`home/Approvals.tsx`) are covered; the other
kinds in that same list (expense, overtime, access, pay run) are not.
Out of scope: partleave/RequestRow.tsx:104 and leaveadv/RecordPage.tsx:124 are
leave-family declines the pass excluded by the brief; they were not changed
and should be reviewed next.

## Not done / open
- The sheet was verified by unit component tests in jsdom and the existing
  leave e2e specs; no browser check of focus return or Escape was run for the
  new sheet, and no new e2e spec was added for it.
- Seeded package rejections (no decline reason in the demo data) show no
  reason line.
- Pay run, overtime, expense, access and the other kinds above keep one-click
  declines (listed above).
- Nothing deployed, no pull request, nothing pushed outside this branch.
