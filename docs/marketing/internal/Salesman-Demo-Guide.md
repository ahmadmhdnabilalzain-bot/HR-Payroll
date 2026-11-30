# Salesman demo guide

**INTERNAL: do not give to the client**

Standard answer, always the same, when a client asks to see something that is not in today's demo:

> **This is a demo, not all workflows will run.**

Say it as it is, then show the nearest solid screen from the table. Do not add anything about delivery or dates.

## 1. Claims, demo status and what to click

| Claim in the client sheets | In today's demo? | What to click (route) | If the client asks to see it |
|---|---|---|---|
| Click a figure: its working, rules and source | YES | Pay run review or any payslip: click a figure (/#/pay-run/review, My payslip). | Show it |
| Anything not calculated is marked Not computed | YES | A UAE national's payslip: pension reads Not computed with the reason. | Show it |
| Hash-chained audit trail; check, edit one entry, check again | YES | Reports, Audit trail (/#/reports/audit): Check the chain, edit an entry, check again. | Show it |
| Nobody signs a pay run twice; preparer cannot sign | YES | /#/pay-run/approve as HR, then switch to the GM (Khalid Al Nuaimi) and sign off. | Show it |
| Run checks hold out people with no valid account; entry fixes | YES | /#/pay-run/fix: Enter IBAN for the two people, Save and check; /#/pay-run/check. | Show it |
| Hide amounts masks screens and PDFs | YES | Switch on Hide amounts; open a payslip PDF; sign in as IT, then the auditor. | Show it |
| IT seat has no pay; time-boxed auditor seat | YES | Signed in as menu: IT, then the auditor; Setup, Auditor (/#/setup/auditor). | Show it |
| Journal posts once; trial balance; periods and close | YES | After sign-off: /#/ledger/journals and /#/ledger/trial; periods. | Show it |
| WPS salary file generated and checked | YES | /#/pay-run/pay: Issue the file; Read the list; Record the result. | Show it |
| Bank statement import and match | YES | /#/pay-run/recon: Load and match. | Show it |
| Documents expiring; Start renewal; Share with PRO | YES | /#/people/papers/expiring. | Show it |
| PRO request: link to the case, quotation, comments, HR decision, timeline, reminders, case PDF | YES | /#/people/papers/pro: open a case, Share with PRO, open the PRO link. | Show it |
| PRO transaction A to Z: reference, duration, Finance acceptance, payment by transfer or cheque, invoice, close | PARTLY | Show steps 1 to 3 only. The screen says Ready to pay and nothing is linked to Finance; do not click through as if it paid. | This is a demo, not all workflows will run. |
| Decisions inbox and sign-off chains | YES | Home, then Decisions; Setup, Who signs (/#/setup/who-signs). | Show it |
| Resignation letter, salary letter, payslips, leave, expenses, rosters, tasks, messages, announcements | YES | My area (/#/me/...): Ask, Schedule, Shifts, Tasks; /#/home/messages. | Show it |
| Attendance by web, phone or kiosk; work-from-home days | YES | Clock (/#/me/clock) and Attendance (/#/me/attendance). | Show it |
| Reports and dashboards, ask for a report by typing | YES | /#/reports, /#/reports/ask, /#/reports/dashboard-hr. | Show it |
| Emiratisation: what one hire or leaver changes | YES | Emiratisation page. | Show it |
| Sector profiles: bank, insurer, construction | PARTLY | Setup, sector profile (listed AT HANDOVER in the master inventory: show lightly). | This is a demo, not all workflows will run. |
| Arabic right to left; Arabic PDFs | YES | Press Arabic; download a payslip. | Show it |
| Open API with keys, scopes, expiry; signed webhooks | YES | Setup, API keys and webhooks. | Show it |
| Supplier payables with bank-change verification | YES | Payables, supplier bank change. | Show it |
| Several finance items: bank feeds, VAT and corporate-tax return preparation, e-invoicing readiness, sales invoicing, inventory, fixed assets, budgeting | NO | Show what exists: ledger, payables, bank match. Do not open a page for the others. | This is a demo, not all workflows will run. |
| Pay the bank directly over the bank's channel | PARTLY | The Demo channel on the pay page shows the idea only; do not call it a bank payment. | This is a demo, not all workflows will run. |
| UAE-national pension and DEWS calculated from the rules, with sources | PARTLY | Show Not computed on a UAE national's payslip. No figure is shown; DEWS is not in the demo. | This is a demo, not all workflows will run. |
| AI assistants | NO | The rule-based finder and Ask a report (/#/reports/ask) are not AI assistants. | This is a demo, not all workflows will run. |
| Receipt scanning | PARTLY | The sample-document reader and text PDFs only. | This is a demo, not all workflows will run. |
| Reports sent on a schedule | NO | Show the analysis builder and saved views. | This is a demo, not all workflows will run. |
| Learning courses and certificates | PARTLY | Completion records and short safety trainings only. | This is a demo, not all workflows will run. |
| Engagement surveys, recognition, 360, nine-box | PARTLY | Weekly pulse and appraisal calibration are shown; 360, nine-box and recognition are not. | This is a demo, not all workflows will run. |
| Several entities and currencies; chat across entities | NO | One entity, one currency in the demo; show direct messages. | This is a demo, not all workflows will run. |
| Named connectors | PARTLY | Open API, webhooks and journal export (/#/ledger/export) only. | This is a demo, not all workflows will run. |
| Staff schedule meetings; AI meeting assistant | PARTLY | Only a meeting link from an absence, if switched on. No scheduler, no minutes. | This is a demo, not all workflows will run. |
| Half-day and hourly leave; loan request from the staff page | NO | Show leave requests and Loans and advances as they are. | This is a demo, not all workflows will run. |
| Work-from-home desktop agent | NO | Show attendance and work-from-home days. | This is a demo, not all workflows will run. |
| Temp-worker staffing; website and social insights | NO | Nothing to click. | This is a demo, not all workflows will run. |
| iOS and Android apps on the App Store and Google Play | NO | Show the phone layout in a phone browser. | This is a demo, not all workflows will run. |
| Single sign-on | NO | Show the step-up page (code simulated). | This is a demo, not all workflows will run. |

Status source: docs/marketing/inventory/MASTER-FEATURES.md (BUILT-DEMO, BUILT-WIRED = YES; AT HANDOVER or COMMITTED = NO or PARTLY) and LEDGER 24df for the PRO transaction.

## 2. Ten-minute route for the GM

Only what is solid in the demo (the e2e pay-run story).

| Time | Step | What to do |
|---|---|---|
| 0:00 | Home as the GM | What needs me, nothing else. /#/home |
| 1:30 | Click a figure | Open the October review; click a figure; show the rule and source; find a UAE national's pension: Not computed. |
| 3:30 | HR fixes the two bank details first | Switch to HR: /#/pay-run/fix, Enter IBAN for both people, Save and check; /#/pay-run/check, Check the pay run. |
| 5:30 | GM signs off | Switch to Khalid Al Nuaimi: /#/pay-run/approve. The screen says the preparer cannot sign. Tick the box, Sign off pay run. |
| 7:00 | The books | /#/ledger/journals and /#/ledger/trial: the journal posted once. |
| 8:00 | Trust | Reports, Audit trail: Check the chain; edit one entry; check again. |
| 9:00 | Hide the money | Switch on Hide amounts; open a payslip PDF. Stop at 10:00. |

## 3. Ten-minute route for the HR manager

Only what is solid in the demo (the e2e pay-run story).

| Time | Step | What to do |
|---|---|---|
| 0:00 | Home as HR | Decisions inbox and what is due. /#/home |
| 1:30 | Fix the two payment accounts | /#/pay-run/fix: Enter IBAN, Save and check. |
| 3:00 | Check before pay | /#/pay-run/check: Check the pay run; show the reasons and the month's changes. |
| 4:30 | Papers | /#/people/papers/expiring: Start renewal; Share with PRO; open a PRO case (steps 1 to 3 only). |
| 6:30 | A letter and a request | My area: resignation or salary letter; show the sign-off chain. |
| 8:00 | Reports | /#/reports: the analysis builder and a saved view. |
| 9:00 | Salary file | /#/pay-run/pay: show the file and its checks, Read the list. Do not present the Demo channel as a bank payment. Stop at 10:00. |

## 4. Never say

- Never say a not-yet-built thing works in the demo.
- Never claim a workflow runs end to end in the demo.
- Never say certified, compliant, or accepted by MOHRE, WPS or GPSSA. Independent certification is planned; say it only if asked about certificates.
- Never quote a price, and never give a date. Never go beyond the one standard sentence by describing delivery dates.
- Never say anything is filed with an authority, or that a VAT return or e-invoice is accepted.
- Never say a competitor lacks a feature; say 'not found in the pages we read'.
- Never use 'approved' for a pay run; say 'signed off'.
- Never offer insurance brokerage, US-style benefits, wellbeing challenges or giving campaigns.
- Never give this guide to the client.

**INTERNAL: do not give to the client**
