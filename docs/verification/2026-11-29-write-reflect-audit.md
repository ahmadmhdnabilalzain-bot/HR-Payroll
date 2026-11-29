# Write and reflect audit: does what a client enters show up where they look?

Date 2026-11-29. Base 89eb5f72 (branch claude/affectionate-carson-0qoxdu).
Read-only audit: no product code, demo data or tests were changed. This
file is the only addition.

The owner's key demo requirement: a client creates an entry, then looks
somewhere else and sees where it is reflected. This report says, for every
create, edit and decide action in the demo, whether that holds.

## 1. Method, and what this report can and cannot claim

- Code read: `demo/state.tsx`, `demo/actions.ts`, `demo/audit-actions.ts`,
  `demo/derive.ts`, every `module.ts` (51 state slices), `nav/areas/*`,
  `home/inbox/model.ts`. A script listed every action type each slice
  registers (272 slice types plus 16 base types in `state.tsx`) and found
  which files dispatch it, whether the audit chain writes it, and which
  files read each state key.
- Driven in the running app: Vite dev server on a free port, Chromium via
  Playwright (1 worker, no trace, pages closed after each scenario). Each
  scenario takes a snapshot of the text of the pages a person would check
  (Home of each role, lists, pay run, audit trail, bell label) before the
  action, does the action, snapshots again and diffs. Roles were switched
  with the role menu, which keeps the in-memory story. 38 scenarios were
  driven (section 3). A scenario counts as "driven" only if I saw the result
  on screen; where a step failed I say so.
- State is in memory in one reducer. Navigation by hash and switching role
  keep the story; a reload loses it (section 3, S29). The sign-in word and
  the "opening seen" flag live in `localStorage` and survive; nothing else
  is stored.
- The list of actions starts from the reducers, not from the screen. I did
  not click every visible button on each role's Home or page, so a visible
  button that does nothing (for example "Nudge HR", "Send a reminder",
  "Save draft", "Add a stage", "Bid for it") is not classified by this
  report. The existing `e2e/no-dead-clicks.spec.ts`, `no-dead-home.spec.ts`,
  `no-dead-bell.spec.ts` and `no-dead-dashboards.spec.ts` exist for that;
  I did not run them. "Dead" below therefore means a reducer action that
  no screen can send, not a dead button.
- Not claimed: nothing here says anything is compliant, lawful or
  production-ready. Phone widths, Arabic, dark theme, Safari, the clock's
  camera path and print or PDF outputs were not tested (the existing
  e2e specs cover some of them; I did not re-run the e2e suite).
- Machine note: the box was shared and under memory pressure; Chromium
  renderers crashed several times ("Target crashed"). Each scenario was run
  again on a fresh page until it completed. I checked one crash
  (headcount report after adding an employee) in isolation and it did not
  repeat, so I treat these as machine load, not app bugs.

Verdict words used in the tables:

- **Works** = saved to the shared state and shown in the places a person
  would check.
- **Partial** = saved, but not reflected somewhere a person would look
  (the place is named).
- **Dead** = a reducer action that no screen dispatches (checked by
  grepping the bare action name, template strings and ternaries included).
- **N/A** = the screen is read-only by design, or the module is not built
  in this demo.
- **Not driven** = I did not drive it in the browser. The class given is
  from the code only and is a guess, not a result.

## 2. Counts

Per user-level action (grouped: one row per thing a person can do; the
action-type names in each row cover the 288 reducer types; the undo of
each action is on the same row).

| Verdict | Rows | With browser evidence (a scenario in section 3) |
|---|---|---|
| Works | 21 | 20 |
| Partial (saved, not reflected somewhere) | 13 | 13 |
| Dead (no way to reach it) | 5 | 0 (code only) |
| N/A (read-only or not built) | 5 | 2 |
| Not driven (code read only; no result claimed) | 55 | 0 |
| Total rows | 99 | 38 scenarios |

(Rows are in section 4. A row is "with browser evidence" when its evidence
cell cites a scenario. The 55 "not driven" rows are the honest gap of this
audit: they are listed with the class the code suggests, not as results.)

Cross-cutting facts that matter more than the row counts:

- A static scan flagged 40 of the 272 slice action types (non-undo) as
  having no audit line (list in section 5.3; the scan has false
  positives). In the browser I confirmed the missing line for 5 of them
  (new hire, time card correction, pay correction, fine, loan) and saw
  that the scan was wrong for `dues-set` and `key-revoke`.
- The bell (notifications) and Home To-do list are fed by only ten
  modules (tasks, shifts, it, recruiting, asks, messages, fleet, okr,
  hiring, appraisal) plus fixed seed data. Leave, new hire, time card
  correction, pay changes, expiry, and help-desk requests do not notify
  anyone.
- The palette search finds areas, people from the static roster and a few
  actions. It never finds anything entered during the demo (S40).
- Reload loses the whole story (S29), as `DEMO.md` says.
- No finance ledger exists: journals, bills, suppliers and month-end are
  not in this build. The Payroll journal is a read-only report; the document
  reader ends at "Ready for booking. Booking comes with the finance ledger,
  a later step." (S33, S38). `docs/verification/2026-11-29-idea-coverage.md`
  says the ledger is owned by another agent.

## 3. The 38 scenarios driven end to end

Reading the evidence: "+" is text that appeared on that page, "-" is text
that disappeared. "No change" means the page was snapshotted before and
after and nothing differed. Role names are the role-menu names.

| ID | What was done | Reflected where (seen) | Not reflected where (seen) | Verdict |
|---|---|---|---|---|
| S1 | HR: People > New employee > Add employee (name, department, job, grade, place, pay, start 1 Nov), Send for sign-off. Then GM signs off. | HR New employee list row "Waiting for sign-off, Signing pack 0 of 7"; HR Home To-do "Sign 5 documents" became "Sign 6"; GM New employee page shows the row with Sign off; after sign-off row reads "Signed off ... Joins the staff list on 1 November". | People list, Org chart, Headcount report: no "Zainab" before or after the GM signed off. Pay run still "31 people". Palette search "Zainab": nothing. GM Home: no change after HR raised it. No audit line for the hire, and the GM's sign-off writes "Khalid Al Nuaimi booked time off." (wrong wording). Re-run (R8) with the start date 28 Oct, the day after the demo's today: same result. A start date of 27 Oct (today) is silently refused by the form (no row, no message), so a joiner cannot start on or before today. Section panel counts (the badge on "New employee") were not opened. | Partial |
| S2 | HR: Pay run > Fix: Enter IBAN, Fill from bank letter, Save and check, twice. | Home headline "2 bank details are missing" changed; "29 ready / 2 need" became "31 ready"; salary file total moved from 908,430.94 to 933,730.94; "Held out" became "None"; People list attention flags changed; audit "Bank account saved". Re-run (R9): Checks before pay changed from "1 of 5 checks stop pay" to "Every check passes. October can go to the General manager. All 31 IBANs pass their check"; HR bell 12 became 10 unread and the two "bank details to fix" items left the bell sheet (2 became 0). | None found. | Works |
| S3 | Employee: Home > Request leave (16 to 18 Nov), Send request. | Employee balance 22½ became 19½ days; request listed with "Waiting for Arjun Menon" and Withdraw; Manager Home headline "2 leave requests wait for you", tile "My team's requests 2", Waiting card and Time off list show Jose; manager Time off "Who is off" calendar row "Jose Reyes, Annual leave, Waiting" (re-run R7, scoped to the calendar); HR Time off lists the request; audit trail "Jose Reyes asked for time off." | Bell counts unchanged for manager and HR (no notification). | Works |
| S3b | Manager: Book the waiting request from Home. | Home "One leave request waits" became "No leave requests wait"; tile "1 to decide" became "0 to decide"; Time off shows booked in manager and HR views; audit trail "Arjun Menon booked time off for Jose Reyes." (seen on a re-run that booked Jose's request; S3b itself booked Rafiq's). | None found. | Works |
| S3c | Employee: send leave, Withdraw; send again, manager Decline (re-run as R7 with a diff). | Withdraw: balance back to 22½, manager Home count back to 1. Decline (one click, no dialog): manager Home "2 leave requests" became "One"; employee Time off shows "Declined by Arjun Menon, Operations manager, 27 October", balance 20½ back to 22½. | The Decline click asks for no reason. | Works |
| S4 | Employee: My expenses > New claim (Taxi and parking, 85). | Employee My expenses list "Step 1 of 2: Waiting for Arjun Menon"; Manager Home To-do "Sign off: Expense claim for Jose Reyes"; manager task list 2 became 3; audit "Jose Reyes sent an expense claim ... goes to Arjun Menon, then Fatima Al Ketbi". | Employee Home (Your requests / To-do): no change. Manager bell: no change. GM: not in the chain below the limit (by design, per page text). | Partial |
| S9 | Same claim: manager signs, then HR signs. | Each step moves the task from one To-do to the next; employee page "Step 2 of 2" then "Signed off, repaid with the next pay run"; employee bell 9 became 10 became 11; audit lines for both steps. | See S11. | Works up to sign-off |
| S11 | After the claim is signed off by both: pay run and finance views. | n/a | Pay run > Expenses page still lists only the two seeded claims (no 85.00 row); Pay run review: no 85.00; Payroll journal: no 85.00. "Repaid with the next pay run" is text only. | Partial |
| S5 | Employee: My time card > Correct (26 Oct), reason, Send correction. | Employee time card row "Asked" and "Your corrections" entry with "Take back"; Manager My time card shows "Corrections waiting for you ... Book / Decline". | Manager Home: no mention. HR Home: no mention. Attendance register and Attendance today: no change. No audit line. Bell: no change. | Partial |
| S6 | Employee: Requests and letters > Ask HR a question. | Employee list 3 became 4; HR help desk 3 to reply became 4, "tk-new-1" row; HR can open the ticket and reply; after the reply the employee row reads "Waiting for the person" and the HR count drops. | HR Home "Staff requests 7": unchanged. Employee "My requests" page (#/me/requests): still "No requests yet". No audit line. | Partial |
| S7 | Employee: Ask for an air ticket (20 Dec to 5 Jan). | Employee list 3 became 4; HR Travel and tickets 5 became 6, row with the dates. | HR Home unchanged; no audit line. | Partial |
| S8 | Employee asks to change mobile; HR opens the seeded request, Update the record. | Request closes; employee page "Record updated by Fatima Al Ketbi, HR manager, 27 October"; HR queue 4 to do became 3. | The request page still shows "On file now +971 50 555 0147" (old number); the person profile has no phone field at all, so nothing changes there. | Partial |
| S8b | Employee: Change my details > Ask for a change (field, new value), Send to HR. | Employee list 1 became 2; HR Profile changes queue 4 to do became 5. | HR Home and audit trail: no change. | Partial |
| S10 | HR: Hiring requests > Request a hire > Send for sign-off. | HR Home hiring line "With HR 1" became "With HR 2" and a To-do "Review the hiring request for Executive assistant"; HR Hiring requests list 6 became 7 with HR-REQ-2026-0007; GM Home hiring line and GM Hiring requests list updated; audit "raised a hiring request". | None found. | Works |
| S12b | Employee: My shifts > Claim it (Khalidiya, Sat 14 Nov). | Employee row "You asked (waiting)"; the Khalidiya branch manager's Open shifts tab lists "Jose Reyes, claim ... Sign off / Decline"; audit "claimed an open shift". | Head-office manager (Arjun) sees nothing, which is correct (other branch). | Works |
| S14, S26 | HR: Pay > Salary hold > Hold a salary (Sara Haddad). | Holds page row "Held", audit "Pay held". Re-checked (R1) on the right pages: Salary file list (#/pay-run/gate/advice) shows the line "Held: do not pay"; Checks before pay says "1 person held by choice, marked do not pay". | Home "In the salary file 908,430.94" and "Held out 25,300.00" unchanged; the Salary file step (#/pay-run/pay), GM Home and GM sign-off page unchanged; the list's own total did not change in the diff; People list no flag. | Partial (marker yes, totals no) |
| S15 | After fixing IBANs, GM: Sign off pay run (and "Sign off anyway"). | HR and GM Home "Sign-off recorded"; step tracker moves to Pay; Pay step "Ready to upload"; Salary file register "Ready to upload 1"; audit "signed off the pay run"; GM bell 14 became 13. | None found. | Works |
| S16 | HR: Pay > Corrections > Record a correction (250), Send for a decision. | HR Corrections list 2 became 3, "Waiting". | GM Home, GM To-do and sign-off page: no change. No audit line. The GM does see the row with Decline / Sign off on the Corrections page itself (R2), so the decision is reachable, but nothing on Home or To-do points to it. | Partial |
| S17 | HR: Pay > Bonus runs > New bonus run > Prepare the run. | HR and GM Bonus runs pages list the draft; audit "prepared the bonus run". | GM Home and To-do: no change. The GM sees the draft with no sign-off button (R2: only the filters All and Draft); HR sees no Send control either in my run, so the GM step was not reached. | Partial |
| S18 | HR: Pay > Loans > New loan > Send for a decision. | HR Loans list 3 became 4. | GM Home and To-do, employee payslip, pay run review: no change. No audit line. The GM sees Decline / Sign off on the Loans page itself (R2). | Partial |
| S19 | Manager: Operations > Tasks > Give a task (to Jose). Employee marks it done. | Employee Home To-do, My tasks, manager task list, employee bell 9 became 10, audit "gave Jose Reyes a task"; after Mark done the row shows "Done / Undo", My tasks and the manager's list update. | None found. | Works |
| S21 | HR: Documents expiring > Start renewal (first row). | Row shows "Renewal started"; audit "started a renewal: Passport, Maria Santos". | HR Home "Expiring documents 18", Documents report, People list: no change. | Partial |
| S23 | Employee: OKR > open a key result > Watch + line > Save check-in. | Employee My OKRs and Check-ins counts (3 to 2 due), KR status, employee bell 9 became 8, GM company OKR page changed, audit "checked in on a key result". | None found. | Works |
| S24 | Employee: Home > Clock in (notice, continue without photo, confirm). | Employee Home "You are working. In at 07:55"; My attendance; manager Clock log "Jose Reyes: In 07:55"; manager Team today 60% became 80% (3 in to 4 in). | Audit says "Jose Reyes declined the clock-in notice", which is the record of choosing "Continue without the photo" (same branch as in `e2e/clock.spec.ts`), not a defect. Seed clash: before any clock-in the manager's Home already lists "Jose Reyes At work since 08:03" while Jose's own Home says "You have not clocked in today". | Works (with a seed clash) |
| S27 | Employee: Policies > Leave policy > acknowledge. | Employee page "Acknowledged"; audit "acknowledged Leave policy". | HR Home: no change (not expected to count). | Works |
| S28 | HR: settlement for the leaver, Add other dues (4,500). | Settlement total 191,702.27 became 196,202.27; Owner brief shows 196,202.27; Home headline net unchanged at 933,730.94; audit entry. | None found. | Works |
| S29 | Employee: send leave, then browser reload. | Before reload: 19½ days left. | After reload: 22½ days left, request gone; `localStorage` keeps only `opening` and `signedIn`; `sessionStorage` empty. | As documented |
| S30 | HR: Recruiting > Pipeline board > Add a candidate, then Move to Screening. | Recruiting overview "4 waiting" became "5", new row and "4 in the pipeline"; board shows the card; move updates stage counts; audit "added candidate", "moved candidate". | None found. | Works |
| S31 | HR: Pay > Fines > Recover (first fine). | Fines list 2 to decide became 1. | Deductions page, pay run review, employee payslip: no change. No audit line. | Partial |
| S33 | HR: Documents read > sample "Stationery supplier". | "To check (1)" for HR and the Accountant; audit "attached a document ... file hash". | None found. | Works |
| S34 | HR: Setup > Rules > Working hours > Edit overtime to 30%. | Rule shows 30% "Your company's choice"; audit "Rule changed" (HR and IT see it). | Pay run review and Home figures did not move. | Partial |
| S35 | Employee: Documents to sign > Sign (type name, tick, Sign). | Home "Sign 3 documents" became "Sign 2"; list moves it to "Signed 27 October" with Undo; audit "Document signed". | None found. | Works |
| S36 | Employee: Request something > Proof of employment > Send. | Employee request list and "Requests and letters" (letter "For signature"); HR Home To-do "Sign off: Proof of employment for Jose Reyes"; HR Letters list 3 became 4; HR and GM Home letters line "Waiting to sign 2" became "3"; audit "sent a request". | None found. | Works |
| S37 | Manager: Team reviews > Jose > Use 4, rate, notes, Send to calibration. | Manager list "With calibration"; employee My appraisal "With calibration, Fatima Al Ketbi"; HR Appraisals "9 manager reviews sent" became 10; audit. | Manager Home tile "Reviews due 4 to finish" did not change. | Works (one tile stale) |
| S38 | HR: Documents read > Prepare draft; GM Sign off. | GM Documents read Draft became "Signed off ... Ready for booking"; HR and Accountant lists update; audit "signed off a draft". | No ledger step ("a later step"); GM Home and To-do never showed the draft to sign. | Partial |
| S39 | GM: Home Decisions > Sign off (Taxi and parking claim of Rashid Al Falasi). | GM Decisions list 2 became 1; HR Home claim row removed; HR Pay run Expenses row "Waiting for Khalid Al Nuaimi" became "Signed off"; GM bell 13 became 12; audit "signed off an expense claim". | None found. | Works |
| S40 | Employee sent a letter request, then searched the palette. | n/a | Palette only offers the area "Request something"; the sent request is not searchable. | Partial |

Failed or incomplete steps, stated plainly: S25 (bell "Mark all read"
button could not be clicked in my run, so the bell sheet was not driven; its
unread count did change in S9, S19, S23, S39), S3c decline wording, S17
send step, S24 first attempts (the camera path was not exercised: the
existing `e2e/clock.spec.ts` covers it with a fake camera).

## 4. Every action, by area

Evidence key: T = scenario number in section 3; C = code read only (the
dispatch site and audit coverage were checked, the screen was not driven).
"Not driven" rows show the class the code suggests; they are not results.
Roles are who may do it.

### 4.1 People

| # | Action (who) | Action types | Verdict | Evidence |
|---|---|---|---|---|
| 1 | Add employee by hand or from an accepted offer, HR; GM signs off | more-hire, decide | Partial | T S1: not in People, org chart, headcount, pay run, search; wrong audit wording on sign-off |
| 2 | Take back or restore a new employee record, HR | more-hire-withdraw, more-hire-restore | Not driven | C: likely Partial, `more-hire` writes no audit |
| 3 | Fix an IBAN (Enter IBAN, Fill from bank letter, Save) and clear one, HR | iban, unset-iban | Works | T S2 |
| 4 | Mark an issue reviewed or renewed, reopen it | resolve, reopen, focus-issue | Not driven | C: base actions, used by the item page Fix |
| 5 | Employee asks to change own details | req-new (kind change) | Works | T S8b: HR queue and employee list show it; HR Home and audit do not |
| 6 | HR "Update the record" on a change request | req-step | Partial | T S8: "On file now" stays old; profile has no phone field |
| 7 | Edit a person's profile in place (name, job, phone, address) | none | N/A | T: People profile offers only Copy email, See time off, Role description, Show (Emirates ID) |
| 8 | Show or hide the Emirates ID number | eid-show, eid-hide | Not driven | C |
| 9 | Documents expiring: Start renewal | expiry-renew, expiry-unrenew | Partial | T S21: row and audit change; Home 18, reports, People do not |
| 10 | Documents expiring: Upload, Share with PRO | expiry-upload, expiry-unupload, pro-share, pro-unshare | Not driven | C: audited |
| 11 | Government letters: assign, comment, reply, status | gov-assign, gov-comment, gov-reply, gov-status and undos | Not driven | C: audited |
| 12 | Employee asks for a letter or certificate | ask-new, ask-mark, ask-unmark, ask-print | Works | T S36 |
| 13 | HR raises a request for someone | request-new | Not driven | C: no audit line |
| 14 | HR letter steps (paper-step), paper undo | paper-step, paper-undo | Not driven | C: paper-step no audit line |
| 15 | New letter object | letter-new | Dead | C: no code dispatches it |
| 16 | Employee asks HR a question or for an air ticket | req-new (ticket, travel) | Partial | T S6, S7: HR Home and audit miss them |
| 17 | HR replies to a ticket, starts or closes a request | req-reply, req-step, req-undo, req-reply-undo | Partial | T S6: reply and status work; req-reply and req-step write no audit line |
| 18 | Access or role request, three-step chain | req-chain-step, req-chain-undo, req-new | Not driven | C: audited |
| 19 | Approval splits and resets | appr-split, appr-reset and undos | Not driven | C: no audit line |
| 20 | E-sign a document; e-sign pack for a new hire | esign, move-step, paper-step | Works | T S35 (policy list); the new-hire link flow is in `e2e/esign-d5.spec.ts` |
| 21 | Acknowledge a policy | policy-ack, policy-unack | Works | T S27 |
| 22 | Safety: mark an item | safety-mark, safety-unmark | Not driven | C: safety-mark no audit line |
| 23 | Transfers, end employment, joiner checklist | staff-move-new, ending-new, move-step, move-undo and undos | Not driven | C: ending-new and move-step no audit line |
| 24 | Probation: send, decide, remind | team-probation-send, team-probation-decide, team-remind and undos | Not driven | C: no audit line for send, decide, remind |
| 25 | Referral marks | ref-mark, ref-unmark | Not driven | C: audited |
| 26 | Verifiable letters: intake, withdraw, restore | verify-intake, verify-unintake, verify-withdraw, verify-restore | Not driven | C: intake no audit line |
| 27 | Document reader: attach, prepare a draft, sign off the draft | docread-add, docread-prepare, docread-decide, docread-edit, docread-target, docread-reason, docread-handover, docread-remove and undos | Partial | T S33, S38: stops at "Ready for booking"; GM never gets a task for the draft |
| 28 | Employee takes back or restores a sent request | req-new-undo | Not driven | C: audited |

### 4.2 Time off, attendance, operations

| # | Action (who) | Action types | Verdict | Evidence |
|---|---|---|---|---|
| 29 | Request leave (employee, also manager, HR) | request-leave | Works | T S3 |
| 30 | Withdraw a request | withdraw-leave | Works | T S3c |
| 31 | Restore a withdrawn request | restore-leave | Not driven | C: audited |
| 32 | Manager or HR books or declines leave | decide, undecide | Works | T S3b, S3c |
| 33 | Time card correction (employee), manager Book or Decline | more-fix, more-fix-withdraw, more-fix-restore, decide | Partial | T S5: manager Home, HR Home, attendance register, audit and bell do not show it |
| 34 | Cover while away (manager, HR) | more-cover and withdraw, restore | Not driven | C: no audit line for more-cover |
| 35 | Clock in, break, out; consent; undo | clock-event, clock-undo, clock-consent, clock-consent-withdraw, clock-setting | Works | T S24 (without the camera) |
| 36 | Clock pause or resume | clock-pause, clock-resume | Not driven | C: dispatched from `clock/Bars.tsx` (a Pause button showed after clock-in); not clicked |
| 37 | View a clock photo | clock-photo-view | Not driven | C: audited |
| 38 | Punch match (HR) | punch-match, punch-unmatch | Not driven | C: punch-match no audit line |
| 39 | Overtime and crew overtime decisions | time-decide, time-undo | Not driven | C: audited |
| 40 | Grants of leave and incident reports | finish-grant, finish-incident and undos | Not driven | C: no audit line |
| 41 | Give a task, mark done, reopen, comment | task-assign, task-unassign, task-mark-done, task-reopen, task-comment | Works | T S19 |
| 42 | Remove a task comment | task-uncomment | Dead | C: no UI dispatches it |
| 43 | Mark a Home To-do done and undo | task-done, task-undone | Works | T S19 |
| 44 | Shifts: claim or bid on an open shift | sh-do | Works | T S12b |
| 45 | Shift swap ask and decide | swap-ask, swap-decide and undos | Not driven | C: audited |
| 46 | Rota, branch pay, sign (other sh-do operations) | sh-do | Not driven | C |
| 47 | Messages: send, read, vote, acknowledge | chat-send, chat-start, chat-read, chat-vote, chat-ack | Not driven | T: page opened only (S32), no send attempted |
| 48 | Desk tools (access review, bonus pool drafts, cover, fuel, week, and the rest of the 15) | desk-log, desk-unlog | Not driven | C: one shared log, one audit mapper |
| 49 | Fleet (vehicles, fines, reminders) | fleet-log, fleet-unlog | Not driven | C |
| 50 | IT requests, stock, assets | it-log, it-unlog | Not driven | C; T: IT requests page shows "No IT requests yet" until one is sent |
| 51 | Ops intelligence and settings | ops-log, ops-unlog, ops-set | Not driven | C |

### 4.3 Expenses, claims, hiring, performance

| # | Action (who) | Action types | Verdict | Evidence |
|---|---|---|---|---|
| 52 | New expense claim, two-step chain, final sign-off | ask-new, ask-mark | Partial | T S4, S9, S11: chain works; pay run, payslip and journal never show the money |
| 53 | Expense claim through the "more" slice | more-claim, more-claim-withdraw, more-claim-restore | Dead | C: nothing dispatches them; `claimsWaiting` (nav badge) and `sessionApprovals` read `state.claims`, which can never fill |
| 54 | Sign off a seeded decision from GM Home | decide | Works | T S39 |
| 55 | Raise a hiring request, step, message, edit, undo | hiring-raise, hiring-step, hiring-message, hiring-edit and undos | Works | T S10 (raise); step, message, edit not driven, C audited |
| 56 | Hiring budget ask and decide | budget-ask, budget-decide and undos | Not driven | C: audited |
| 57 | Save a draft of a hiring request | hiring-draft-save, hiring-draft-clear | Not driven | C |
| 58 | Add a candidate, move stage, offers | rec | Works | T S30 |
| 59 | Appraisal: manager rating sent to calibration | appr-mgr-save, appr-mgr-send | Works | T S37 (manager Home "Reviews due" tile stale) |
| 60 | Appraisal: self review, cycle, stages, calibration, proposals | appr-self-*, appr-cycle-*, appr-stage, appr-move, appr-lock, appr-unlock, appr-auto, appr-mgr-reopen, appr-signoff, appr-proposal, appr-note, appr-remind, appr-weight, appr-ack and undos | Not driven | C: all audited |
| 61 | OKR check-in | okr-log, okr-unlog | Works | T S23 |
| 62 | Referral candidates | ref-mark | Not driven | C |

### 4.4 Pay

| # | Action (who) | Action types | Verdict | Evidence |
|---|---|---|---|---|
| 63 | GM signs off the pay run | decide (run approval) | Works | T S15 |
| 64 | Salary hold and release | salary-hold, salary-release | Partial | T S14, S26 |
| 65 | Pay corrections and loans: Send for a decision, withdraw | pay-request, pay-withdraw, pay-restore | Partial | T S16, S18: nobody decides them; no audit line |
| 66 | Traffic fines: Recover or Company pays | fine-decide, fine-undo | Partial | T S31 |
| 67 | Settlement: other dues | dues-set, dues-undo | Works | T S28 |
| 68 | Bonus run: prepare, send, decide, remove | bonus-new, bonus-send, bonus-decide, bonus-remove and undos | Partial | T S17 (prepare driven; send step not found) |
| 69 | Commission: prepare, decide | commission-prepare, commission-decide and undos | Not driven | C: audited |
| 70 | Pay before joining (prior pay) | prior-add, prior-check, prior-uncheck, prior-undo | Not driven | C: no audit line |
| 71 | Pay sandbox, compensation slider, plans | sandbox-*, plan-set, plan-signoff, plan-unsign | Not driven | C: sandbox-pick, plan-set no audit line |
| 72 | Hide amounts | toggle-amounts | Not driven | C: covered by `e2e/fix1-consistency.spec.ts` |
| 73 | Anomaly checks, saved views | check-mark, check-unmark, view-save, view-remove | Not driven | C: view-save and view-remove no audit line |
| 74 | Bank reconciliation: load, match, resolve, sign | recon-* (12 types) | Not driven | C: audited |
| 75 | Intelligence: pay, workforce, governance logs | ip-log, intel, gov-log and undos | Not driven | C |

### 4.5 Setup

| # | Action (who) | Action types | Verdict | Evidence |
|---|---|---|---|---|
| 76 | Edit a rule (overtime and others) | rule-edit, rule-undo | Partial | T S34: no figure moves |
| 77 | Rule change workflow | rule-change-step, rule-change-undo | Not driven | C: no audit line |
| 78 | Revoke or restore an API key, resend a webhook | key-revoke, key-restore, hook-resend, hook-unresend | Not driven | Existing `e2e/fix1-consistency.spec.ts` says key revoke writes "Key revoked"; not re-run by me; my static scan lists `key-revoke` as unaudited (scan false positive likely) |
| 79 | Access review: keep, sign off | access-keep, access-signoff and undos | Not driven | C |
| 80 | Auditor access: grant, end, reinstate | auditor-* | Not driven | C: most have no audit line |
| 81 | Privacy: edit, DSR decide, retention sign | privacy-edit, dsr-decide, retention-sign and undos | Not driven | C: no audit line |
| 82 | ERP connection edit | connect-edit, connect-undo | Not driven | C |
| 83 | Signing chains and templates | signing-edit, template-save and undos | Not driven | C: audited |
| 84 | PRO portal: ask, quote, answer, decide, move | pro-* (16 types) | Not driven | C: pro-unask, pro-unquote, pro-unsay are dead |
| 85 | Pro cases dead undos | pro-unask, pro-unquote, pro-unsay | Dead | C |
| 86 | Custom fields, jobs and grades, document types, letter templates, checklist templates, KPI library, request templates, holidays, devices, exclusions | none | N/A | T: pages open, controls are only tabs and Previous/Next; no add or edit exists |
| 87 | Finance: journals, bills, suppliers, month-end | none | N/A | Not in this build; the Payroll journal is a read-only report; docread says booking is "a later step" |
| 88 | Exemptions | none | N/A | Only the read-only "Exclusions" page under Setup > Structure |

### 4.6 Base and shell

| # | Action | Action types | Verdict | Evidence |
|---|---|---|---|---|
| 89 | Switch role, sign in, sign out | role, sign-in, sign-out | Works | Role menu used in every scenario; the story survives; sign-in word kept in `localStorage` |
| 90 | Notifications read, unread, mark all read | notes-read, notes-unread | Not driven | T: bell count moves when other actions consume items (S9, S19, S23, S39); the "Mark all read" click failed in my run (S25) |
| 91 | Audit chain: check, tamper | audit-check, audit-tamper, audit-append | Works | T S1 to S39: audit lines appeared where the action is audited; Check the chain and tamper only via existing `e2e/audit-grows.spec.ts` |
| 92 | Focus issue, sources panel | focus-issue, sources | Not driven | C: view state |
| 93 | Add person from the People list (button) | none | N/A | There is no "Add person" on People; only People > New employee |

| 94 | Upload a file to an employee's document folder (HR), remove it | files (op upload, unupload) | Not driven | C: `people/files/Documents.tsx`; the file is held in this tab's memory only |
| 95 | Exit interview: plan, record | files (op exit-plan, exit-record and undos) | Not driven | C: `people/exit/Exit.tsx` |
| 96 | Leave encashment and leave corrections: ask, HR and GM steps | files (op ask-new, ask-step, ask-unstep) | Not driven | C: `time/more/Encash.tsx`, `time/more/Corrections.tsx` |
| 97 | Document versions: add a version, share, show or hide a number | doc (op add, unadd, share, show, hide) | Not driven | C: `docs/Actions.tsx`, `docs/Details.tsx` |
| 98 | Demo clock controls and the other clock-in path | clock-now, clock-online, files (op clock, unclock) | Not driven | C: `clock/ClockCard.tsx`, `time/more/Clock.tsx`; clock-now and clock-online have no audit line |
| 99 | Ask for a signature on a document, take it back | files (op sign-ask, sign-unask) | Dead | C: no screen sends these ops (grep of `"sign-ask"` finds only the state file) |
## 5. Findings that cut across modules

### 5.1 The new-hire flow stops at a list that nobody else reads

`more-hire` fills `state.newHires`. Its readers are `nav/areas/sweep-people`
(badge counts), `people/more/NewEmployee.tsx` and `people/esign/model.ts`
(the signing pack). The staff list, org chart, headcount and pay run read
`data.people`, which `DemoProvider` builds from the static source plus only
the IBANs entered (`withMe(p.source.at(state.ibans), ...)`). So no
create-flow can add or change a person in those places today. The page text
"The record joins the staff list on the start date" is true of a real
product and false in the demo: it never joins, even after the GM signs off.

### 5.2 Notifications and Home reach only part of the story

`inboxNotes` = seeded notifications + notes from ten modules + tail notes.
`registry().tasks` has four contributors (recruiting, asks, hiring, pro).
Everything else reaches Home only through a hard-coded list or a count
function. This is why, for example, a time card correction shows for the
manager on the correction page but not on Home, and why the HR Home
"Staff requests" tile (7) ignores help desk tickets and air tickets raised
during the demo.

### 5.3 Actions the static scan flags as having no audit line (40 non-undo types)

clock-now, clock-online, clock-pause, clock-resume, dues-set, fine-decide,
pay-request, prior-add, prior-check, prior-uncheck, sandbox-pick,
more-claim, more-cover, more-fix, more-hire, ending-new, move-step,
letter-new, paper-step, request-new, req-reply, req-step, safety-mark,
team-probation-decide, team-probation-send, team-remind, team-unremind,
verify-intake, verify-unintake, view-remove, view-save, plan-set,
dsr-decide, privacy-edit, retention-sign, rule-change-step, task-uncomment,
finish-grant, finish-incident, punch-match.

Caveats: the scan matches action names in files that mention audit. It
flagged `dues-set` but the browser showed an audit line for the
settlement (S28), and the existing e2e says `key-revoke` writes "Key
revoked". Treat the list as "check these", not as proven. Confirmed absent
in the browser: more-hire, more-fix, pay-request (corrections and loans),
fine-decide, and req-new for questions, tickets and change requests.

### 5.4 Other defects seen while testing

- Wrong audit wording: the GM signing off a new employee writes "booked
  time off" (S1).
- Seed clash: manager Home shows Jose "At work since 08:03" while Jose's
  own Home says "You have not clocked in today" (S24).
- `claimsWaiting`, the badge on "My expenses", reads `state.claims`,
  which stays empty; real claims go through `asks`. The badge is always 0
  (code; I did not read the phone nav).
- Employee "My requests" page (#/me/requests) shows only leave; letters,
  tickets, claims and questions are on a different page (#/me/hr-requests
  or My expenses). A person who looks on Home or "My requests" after
  sending a claim sees "No requests yet" (S4, S6).

## 6. Ranked fix list

Sizes: S under half a day, M half to two days, L two to five days, for one
engineer who knows the demo. They assume demo data is not touched; some
fixes read seed data and need a data change that another agent owns.

| Rank | Gap | Fix | Size |
|---|---|---|---|
| 1 | New hire never joins People, org chart, headcount, pay run, search (S1) | Build a derived "people with session joiners" overlay once in `DemoProvider` (next to `withMe`) from signed-off `newHires`, with a joiner marker and the start date; make the pay run count joiners only from their start month; make GM Home and the bell show "New employee to sign off". Write audit lines with the right words. | L |
| 2 | Signed-off expense claim never reaches pay run Expenses, pay run review, payslip or journal (S11) | Add signed-off session claims to the pay run Expenses list and next-run adjustments; show them on the payslip preview and the journal. | M |
| 3 | HR Home "Staff requests", employee Home and "My requests" miss the demo's own requests (S4, S6, S7, S36) | Make the Home tile counts and the employee request lists read the same `asks` and `req` state as the pages. | S to M |
| 4 | "Send for a decision" on corrections, loans and bonus puts the decision on the list page only: nothing on GM Home, To-do or the bell, no audit line; fines "Recover" changes no deduction (S16 to S18, S31) | Give each a GM To-do and audit line (the `decide` plumbing exists for leave and claims); show deductions in the pay run; add the sign-off control for a bonus draft. | M |
| 5 | Salary hold marks the Salary file list and Checks before pay, but Home "In the salary file" and "Held out", the Salary file step and the totals do not move (S14, S26, R1) | Feed `holds` into the salary file figures and the "Held out" line. | S to M |
| 6 | Audit gaps (section 5.3, to be confirmed one by one) and the wrong wording on the new-hire sign-off ("booked time off") | Add mappers in `audit-actions.ts` or each module's `audit()`; fix the new-hire wording. | S to M |
| 7 | Profile change "Update the record" does not update the record (S8) | Apply the new value to the person overlay (same overlay as rank 1). | S after rank 1 |
| 8 | Time card correction, expiry renewal and appraisal progress not on Home (S5, S21, S37) | Add the Home tile or To-do rows; add the register line for an agreed correction. | S to M |
| 9 | No notifications for leave, new hire, correction, requests (section 5.2) | Add `notes` providers for timeoff, people-more, requests, pay. | M |
| 10 | Palette cannot find demo records (S40) | Add session records (requests, tasks, hires, claims) to the command list. | M |
| 11 | Dead code and badges: more-claim, clock-pause, clock-resume, letter-new, task-uncomment, pro-un*; `claimsWaiting` | Delete or wire them; point the My expenses badge at `asks`. | S |
| 12 | Setup > Structure and custom fields are read-only; rule edits move no figure (S34) | Decide whether the client should add a job or a custom field in the demo. If yes, one slice with add and undo; if no, add a line saying "view only in this demo". For rules, either feed the overtime rule into the net pay or say it applies from the next run. | M each |
| 13 | Seed clash on clock-in (S24): manager Home says Jose is at work, Jose says he has not clocked in | Make the manager's Home and the employee's Home agree on who is clocked in. | S (demo data: coordinate with the density agent) |

Estimate: ranks 1 to 5 (the owner's demo promise, "see where it went") take
about 6 to 9 working days. All 13 take about 15 to 22 working days. The
ranks are ordered by how likely a client is to try the flow in the first
five minutes.

## 7. Keeping state across a reload, for demo use (proposal; not built)

Minimal design:

- Where: `sessionStorage` (survives reload and navigation, dies with the
  tab, never reaches another visitor). Key `mubinflow-demo-story-v<build>`.
- Write: in `DemoProvider` (`apps/web/src/demo/state.tsx`), a
  `useEffect` on `state` that writes a trimmed copy, debounced to about
  300 ms, inside `try/catch` (private windows and blocked storage must
  not break the page).
- Read: in the `useReducer` initialiser, before `signedInAtLoad`, parse
  the stored copy, check its build id, and merge it over `INITIAL`.
- Leave out: `role`, `signedIn`, `meId`, `seatGrants`, `readOnly` (they
  already come from `localStorage`), `focusIssue`, `sourcesOpen`,
  `eidShown` (view state), and anything not plain JSON.
- Reset: a "Reset the demo story" item in the role menu and a
  `?reset=1` query: clear the key and reload. Without it a presenter
  cannot get back to the start.
- Size: S for the mechanism (about 40 lines in `state.tsx` and one menu
  item); M with tests.

Risks:

- Stale shape: a new deploy changes slice fields. The build id in the
  key discards old copies; a corrupt copy must fall back to `INITIAL`.
  Old state read by new code is the main source of white-screen bugs.
- Audit chain: `audit-state` holds hashes and a chain; `audit-tamper`
  edits an entry. Stored as is, a tampered chain survives the reload,
  which is faithful but surprising. Decide whether tamper should persist.
- Counters (`nextHiring`, `nextMore`, `nextAsk` and the rest): they
  persist with the arrays, which is correct; restoring only some slices
  would reuse ids. Store all slices or none.
- Tests: any e2e spec that reloads and expects a fresh story would
  break. I found `page.reload()` in `opening.spec.ts`, `shifts.spec.ts`,
  `action-first.spec.ts` and `smoke.spec.ts`; each starts a new context,
  and sessionStorage is per context, so most would still pass, but
  `shifts.spec.ts` and `action-first.spec.ts` need checking.
- Two tabs diverge (each has its own copy). A presenter who opens a second
  tab gets a clean story: acceptable, and arguably useful.
- The "reload starts the story again" promise in `DEMO.md` and the
  sign-in comment (`sign-in.ts`) would change; the demo script and the
  "nothing saved" claims must be updated in the same commit.
- A client who reloads mid-demo and still sees their entry may believe
  data is stored on a server. Add one line in the footer: "This demo keeps
  your entries in this browser tab only."
- Do not use `localStorage` for the story: it would leak between
  presenters on a shared laptop and survive a redeploy.

## 8. What I could not test

- Driven only partly: S17 (the bonus send step was not found, so the
  GM's sign-off of a bonus was not reached), S25 (bell "Mark all read"
  could not be clicked in my run), S24 (the camera path; the existing
  clock spec covers it).
- Not done: a click-and-diff sweep of visible buttons per role (see
  section 1); opening the top-bar section panel to read the "Waiting"
  badges before and after (S1, S5); my attempts to open the panel did not
  find a clickable target and I stopped there.
- Not driven at all (code read only): desk tools, fleet, IT requests,
  ops and intel logs, PRO portal, reconciliation, privacy and DSR,
  access review and auditor access, ERP connection, signing chains,
  probation, referrals, verifiable letters, safety, transfers and
  endings, messages send, commission, pay-before-joining, sandbox,
  plans, cover, shift swaps, hiring steps and budget, appraisal self
  review and calibration, government letters, the new-hire signing link.
  Rows 94 to 98 (employee file uploads, exit interviews, leave
  encashment and corrections, document versions, demo clock controls)
  were found late, from the `files` and `doc` slices, whose single action
  type hides many operations; they were read, not driven. Many of these
  are covered by the existing e2e specs; I did not run them.
- Roles not driven as the actor: IT manager (read the audit only), the
  chairman, and the other seat holders (recruiter, accountant as actors).
  Accountant and Recruiter were used as observers in S30 and S33.
- Phone widths, Arabic, dark mode, print and PDF outputs.
- The nav section panel's "Waiting" counts (for example the badge on New
  employee): I did not open the panel before and after.
- Whether a failed Chromium renderer ever hid a real bug: each affected
  scenario was run again until it completed, with no differences.
