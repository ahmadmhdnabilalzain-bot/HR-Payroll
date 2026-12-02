STATUS: NOT DONE: the e2e decline specs are not updated or run, the full web unit suite is not confirmed green after its last fixes, and two declines are left (time corrections and time-off encashment, which go through the files store).

# Walk fix 14: a reason on every one-click decline (branch claude/walkfix-14-decline-all)

## What changed in the store (one rule)
- `decide` with verdict "decline" is recorded only with a valid reason
  (decline-reason.ts: 3 to 200 characters after trim) and only when the item
  is not already decided. The separate `decline-leave` action is removed.
  Approve carries no reason and clears any old one.
- `declineReasons[id]` holds the reason; undo clears it.
- `Decision` (approvals.ts) is the shape every screen passes:
  `{ verdict: "approve" }` or `{ verdict: "decline", reason }`.
- Audit: every decline line says "A reason was given." and never the text
  (audit-actions.ts `GIVEN`; module audit files for the rest).
- Shared sheet and control: `ui/decline/DeclineSheet.tsx`,
  `DeclineControl.tsx` (takes the page's verb, title, submit label and an
  optional accessible name), `DeclineReason.tsx` (shows the reason, or nothing).
- Walker: `tests/unit/decline-rule.test.ts` scans the source for decline,
  decide and reject action types and needs a probe for each. Probes are in
  `tests/unit/decline-probes.ts` plus each module's own `*.decline-probes.ts`
  (merged by glob). It passes: 97 of 97 earlier, and it is in the targeted run.

## Decline table
Each row: page or screen, file, module, state. "done" means the decline needs
a valid reason, uses the shared control, shows the reason to the requester and
the decider/HR, and audits "A reason was given." Probe key in brackets.

| Request kind | Page | File | Module | State |
|---|---|---|---|---|
| Leave request (all leave screens) | time off, home, team, my leave | timeoff/DeclineLeave.tsx, home/Approvals.tsx | demo/state.tsx | done [decide] |
| Home decisions (non-leave) | Home | home/Approvals.tsx | approvals | done |
| Item page decision | item | item/Fix.tsx | approvals | done |
| Expense claims, pay-list | pay | pay/Expenses.tsx, pay/parts.tsx, pay/RowDeclineDecision.tsx | pay | done [decide] |
| Pay run sign-off | pay run | demo/actions.ts, payrun/ApproveStep.tsx, payrun/RunBar.tsx | pay | done |
| Bonus | pay/variable/Bonus.tsx; desk/bonus | payfx, desk/bonus | pay | done [bonus-decide] |
| Commission | pay/variable/Commission.tsx | demo/commission-state.ts | pay | done [commission-decide] |
| Agent commissions | commissions/Month.tsx | commissions/state.ts | commissions | done [agentcom-decide] |
| Fines on pay | pay/Fines.tsx | pay/pay-state.ts | pay | done [fine-decide] (recover only; bank stays one click) |
| Pay corrections | payrun/corr/CorrPage.tsx | payrun/corr/state.ts | payrun | done [pc-decline] |
| Other payments | otherpay/OtherPage.tsx | otherpay/state.ts | otherpay | done [op-decline] |
| Loans | loanask/RecordPage.tsx | loanask/state.ts | loanask | done [lr-decline] |
| Overtime claims | time/Overtime.tsx | demo/time-state.ts | time | done [time-decide] |
| Time corrections | time/more/Corrections.tsx | files-state (files store) | files | LEFT: the files store is outside the agent's allowed edits; the decline needs a reason on AskStep |
| Own time-fix | time/extra/MyTimeCard.tsx | demo/approvals.ts | time | done [decide] |
| Time-off grants | time/finish/Grants.tsx | demo/approvals.ts | time | done [decide] |
| Time-off encashment | time/more/Encash.tsx | files-state | files | LEFT (same as time corrections) |
| Partial-day leave | partleave/RequestRow.tsx | partleave/state.ts | partleave | done [pl-decline] |
| Leave advance | leaveadv/RecordPage.tsx | leaveadv/state.ts | leaveadv | done [la-decline] |
| Comp-off | compoff/Requests.tsx | compoff/state.ts | compoff | done [co-decline] |
| Shift change | shifts/ChangeUi.tsx | demo/shifts-state.ts | shifts | done (no walker probe: sh-do path; shifts-decline.test.ts) |
| Open shift claims, swaps | shifts/OpenShifts.tsx | shifts/ops-decide.ts | shifts | done (no walker probe) |
| Manager shift swap | ops/Schedules.tsx | demo/tasks-state.ts | ops | done [swap-decide] |
| Attendance to confirm | hrflags/Short.tsx | hrflags/state.ts | hrflags | done [hrf-short-decide] |
| Device punch match | devices/Match.tsx | devices/state.ts | devices | done [dev-decline] |
| Work from home | (no manager or HR decline in the UI) | wfha-consent | time | not changed: the decline is the employee's own consent |
| Supplier account change | payables/Suppliers.tsx | payables/state.ts | payables | done [pay-acct-decide] |
| Bill | payables/BillPage.tsx | payables/state.ts | payables | done [pay-bill-decide] |
| Payment batch | payables/Payments.tsx | payables/state.ts | payables | done [pay-batch-decide] |
| Purchase requisition | purchase/Requisitions.tsx | purchase/reduce-req.ts | purchase | done [pur-req-decide] |
| Purchase order | purchase/order-page.tsx | purchase/reduce-po.ts | purchase | done [pur-po-decide] |
| Budget plan, budget approval | budgets/PlanPage.tsx, ApprovalPage.tsx | budgets/state.ts | budgets | done [bud-decide, bud-reason-decide] |
| Sales quote | sales/Quotes.tsx | sales/state.ts | sales | done [sal-quote-decide] |
| Sales invoice | sales/InvoiceActs.tsx | sales/reduceDocs.ts | sales | done [sal-inv-decide] |
| CRM quote | crm/QuoteActions.tsx | crm.decline-probes.ts | crm | done [crm-quote-decide] |
| POS discount sign-off | pos/Overview.tsx | pos/state.ts | pos | done [pos-signoff-decide] |
| Tax return | taxreturns/SignOff.tsx | taxreturns/state.ts | tax | done [tax-decline] |
| Fixed-asset category, run | assets/Categories.tsx, RunPage.tsx | assets/state.ts | assets | done [fa-cat-decide, fa-run-decide] |
| Air ticket claim | airticket/Queue.tsx | airticket/state.ts | airticket | done [at-claim-decline] |
| Fleet fine | fleet/FineActions.tsx | demo/fleet-state.ts | fleet | done (no walker probe: fleet-log type) |
| Ledger decisions, periods, mapping | ledger/Decide.tsx, MapWaiting.tsx, PeriodsPage.tsx | ledger/state.ts, periods.ts, mapLog.ts | ledger | done (system "Refused" messages left) |
| Accounting export | gexport/Accounting.tsx | gexport/model.ts | gexport | done |
| Temp staff timesheet | tempstaff/Sheets.tsx | tempstaff/state.ts | tempstaff | done [tmp-sheet-decline] |
| Profile change | people/requests/Changes.tsx | demo/requests-state.ts | people | done [req-decline] |
| Travel request | people/requests/Travel.tsx | demo/requests-state.ts | people | done [req-decline] |
| Access request (chain) | people/requests/Access.tsx, chain.tsx | demo/approvals.ts | people | done (no walker probe: req-chain-step) |
| Staff paper request | people/papers/Requests.tsx | demo/papers-state.ts | people | done [paper-decline] |
| Appraisal outcome | people/appraisal/OutcomesTab.tsx | demo/appraisal-state.ts | people | done [appr-proposal-decline] |
| Probation evaluation | people/growth/Probation.tsx | team-state.ts | people | not a decline (confirm or extend); renamed team-probation-call |
| Part-time terms | peopleterms | peopleterms/state.ts | people | done [pt-terms-decline] |
| Hiring budget change | people/hiring/Budget.tsx | demo/hiring-state.ts | people | done [budget-decide] |
| New hire | people/more/NewEmployee.tsx | approvals | people | done |
| Candidate rejection | recruiting/panels/CandidateDecision.tsx | recruiting | recruiting | done (no walker probe) |
| HR asks | asks/AskRecord.tsx | demo/asks-state.ts | asks | done (no walker probe) |
| Helpdesk site visit | helpdesk/Visits.tsx | helpdesk | helpdesk | done (accessible name kept) |
| Emirati record | emirati/Records.tsx | emirati/state.ts | emirati | done (no walker probe) |
| Document read draft | docread/List.tsx | docread-state.ts | docread | done [docread-decide] |
| IT request | it/Fulfil.tsx, ItRecord.tsx | demo/it-state.ts | it | done (no walker probe) |
| Desk vendors, cover | desk/vendors, desk/cover | desk/log.ts | desk | done (no walker probe) |
| Privacy request | setup/privacy/Requests.tsx | setup/privacy/state.ts | setup | done [dsr-decide] |
| Pro request reply, quotation, invoice | pro/CaseRecord.tsx, MoneyPanel.tsx | demo/pro-state.ts | pro | done [pro-decide, pro-fin-decide] |
| Talent pay proposal | talentx/payprop/Panel.tsx | talentx/payprop/state.ts | talentx | done [payprop-decide] |
| Talent verification | talentx/verify/CasePage.tsx | talentx/verify/state.ts | talentx | done [verify-decide] |
| Residency | residency/ResidencyView.tsx | residency/state.ts | residency | done [res-decline] |
| Resignation step | resign/Decide.tsx | resign state | resign | done (no walker probe) |
| Learning completion | learning/Decide.tsx | learn-log | learning | done (no walker probe) |
| Warnings suggestion | warnings/Suggest.tsx | warnings/state.ts | warnings | done [warn-decline] |
| Sick-leave warning case | warnings/SickCase.tsx | warnings/state.ts | warnings | done [warn-sick-decide] |
| Suspension | suspension/Actions.tsx | suspension/state.ts | suspension | done [susp-decline] |
| Contract step | contracts/Steps.tsx | contracts/state.ts | contracts | done [con-decline] |
| Bulk exit run | bulkexit/RunPage.tsx | bulkexit/state.ts | bulkexit | done [bx-run-decline] (one reason for the run) |
| Exit document refusal | exitdocs/SignBox.tsx | exitdocs/state.ts | exitdocs | LEFT: the employee's own refusal to sign, recorded by HR, not a manager's decline |
| Intel step-up, law sign-off, proposals | intel/governance, intel/workforce | intel state | intel | done (intel-decline.test.ts) |
| Intel contractors, role creep, liability, slider | intel/ops, intel/pay | intel-ops-state, intel-pay-state | intel | done |
| Intel bus-factor cross-training plan | intel/ops/BusFactorPage.tsx | bf-decline | intel | LEFT: a plan the module computes from the records, not a person's request |

## Tests
- Walker: decline-rule.test.ts passes (97 of 97).
- Targeted run, 20 files, 335 tests, exit 0: kernel-registry, audit-coverage,
  audit-actions, decline-rule, decline-sheet, decline-reason,
  money-out-decline, crm-decline, crm-removal, helpdesk-kb-setup-render,
  ui-conformance, i18n, arabic-audit, people-decline, records-decline,
  pay-decline, intel-decline, overtime-decline, pro-decline, walkfix14-decline.
- The full web unit suite (`npx vitest run tests/unit`) failed with 8 tests
  before the last fixes (names, registry expectations, conformance baseline,
  the visit decline's accessible name). Those are fixed and the targeted files
  pass. The full suite has NOT been re-run to completion since, so its result
  is not confirmed.
- Existing tests that declined in one click were updated to give a reason
  with the same assertions. Sign-offs that carried an empty reason had it
  removed (they have no reason field). No test was deleted or skipped. The
  payables property test now generates sign-offs and valid declines as
  separate records.

## Checks (real exit codes)
- `pnpm install --frozen-lockfile`: 0.
- `pnpm -r typecheck`: 0. Also `npx tsc --noEmit -p tsconfig.node.json`
  (which includes tests): 0.
- `pnpm lines`: 0.
- `npx vitest run tests/unit`: not re-run to completion (see above).
- e2e: NOT RUN. The decline specs to update are tax-returns, contracts,
  shift-rotation, learning, compoff-bradford, esign-d5, meetings, helpdesk,
  intel-ops, demo-claims and bank-channel. Their button labels changed to the
  shared sheet ("Reason", the page's submit label).

## Not done
- e2e decline specs: not updated, not run (desktop and phone).
- Full unit suite: not confirmed green after the last fixes.
- Time corrections and time-off encashment (files store): left.
- Exit document refusal and the intel bus-factor plan: left, with reasons above.
- Several new strings are English only: time/finish words and home/extra
  words (Grants, card, cover). Arabic is needed before this can merge.
- Some declines have no walker probe (shift, fleet, access chain, resign,
  learning, HR asks, IT, desk, Emirati, candidate). Their tests exist, but the
  walker does not check them.
- Controller note: the controller asked for a narrower run. I ran the targeted
  set in the foreground, as asked. The full suite is required by the brief, so
  it is still listed as not confirmed.
