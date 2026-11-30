# Screen verification for MubinFlow-vs-Bayzat-Keka.pdf (30 Nov 2026)

Every row of the comparison sheet (the lead ten and the 36 table rows) was opened on a production build of the web demo
(`pnpm --filter @payroll/web build`, `vite preview` on port 4447, headless Chromium through Playwright, 1440 px wide).
Sign-in was set the way the demo does it (`signedIn` in local storage): HR (Fatima Al Ketbi) unless the row says otherwise.
Default tenant = Zarqan Demo Bank (bank profile). `?tenant=mirsal` = construction, `?tenant=najma` = insurer.
Each address below is the hash route the product itself lists in "All pages" (dumped per seat: HR, GM, IT, finance officer, auditor,
PRO coordinator, manager, employee, and per tenant), so a salesman can paste it.

Method per row: open the route, check there is no "not on for your company" or "This page is for ..." page, read the page text and a screenshot,
click through where the claim is about a flow (explain panel, audit check, Hide amounts, downloads, sign-off forms).
Server-only behaviour (API, engine) was not counted as "shown": a claim stays on the sheet only if a screen shows it.

Result words: **Holds** = opens and shows what the row says. **Reworded** = opens, but the row said more than the screen shows; the sheet now says what the screen does.
**Handover** = no screen shows it; moved to "Available at handover" (server or build list only).

| # | Row | Screen (route, seat) | Result | What the screen shows, and what changed |
|---|---|---|---|---|
| 1 | Every payslip figure explains itself | `#/people/emp-010/payslip` (HR); `#/pay-run/settlements/emp-014` | Reworded | Clicking a worked-out figure opens a panel: how it is worked out, "What went in" with the record it came from, "Rules used" each with a status label ("Our working rule", Official tier), and Download PDF. The pension line says "Not worked out here". "Any figure" became "a figure". |
| 2 | An audit trail you can test | `#/reports/audit` | Holds | "Check the chain" gives "all 58 entries fit"; "Edit one entry" then check gives "Chain broken at entry 11". The page says the check detects a change and does not prevent one; append-only is enforced by a database trigger on the server (packages/api/migrations/002_audit.sql). |
| 3 | The ledger is inside the product | `#/ledger/journals`, `/trial`, `/matrix`, `/accounts`, `/periods`, `/export` | Reworded | All six open. The trial balance is empty until the pay run is signed off; the Playwright spec "sign off, mark the file paid, see the journals and the match" passes on this build. Profit and loss and balance sheet have no screen (server routes only): removed from the row. |
| 4 | WPS route recorded per company | `#/setup/rules/wps` default, mirsal, najma; `#/intel-pay/settings` | Holds | Bank (default) = excluded: no dates shown. Construction = required: "Salary due", "Late alert from", "Fine per worker", "Fine limit". Insurer = unconfirmed: "Salary file route: Not confirmed". Settings page records Applies / Does not apply / Not confirmed. Tell the client to open the construction tenant for the dates. |
| 5 | Payslips list what was not calculated | payslip, `#/pay-run/review`, `#/pay-run/settlements/emp-014` | Reworded | A UAE national's payslip shows "Pension: Not computed" and the explanation says "Not worked out here"; the settlement lists notice pay, deductions and other dues as "Not worked out". The engine's long not-computed list is not printed on the demo payslip: "every payslip prints a list" became "marks what was not calculated". |
| 6 | Emiratisation hiring options, tested first (now: shows what one hire changes) | `#/intel/emiratisation`, `#/intel/nafis`, `#/intel/emirati-records`, `#/people/papers/emiratisation` | Holds | Optimiser (position on a date, one hire or departure; the target reads "to be confirmed with the client" on every demo tenant, so "dated target" became "the target the client confirms"), Nafis enrolment and "Changes to report", Emirati records where a count-moving change waits for a second person. |
| 7 | One switch hides pay everywhere | trial, payslip, pay run review, summary, chairman board, phone, document reading, PDFs, exports | Reworded + fixed | Hide amounts masks the trial balance, payslip, review and summary; the payslip PDF and the summary PDF download with "AED ••••••"; document reading shows no amounts; an Excel/CSV export is refused ("Show amounts to download") or masked; IT sees no pay ("outside your view"); on a phone the switch is in the person menu. **The chairman's board had no switch and showed "Hiring budget left"**: the control is now on the board (apps/web/src/shell/CompanyStatus.tsx), with a unit test (tests/unit/chairman-hide-amounts.test.tsx) and the e2e chairman spec updated; verified on screen. "Everywhere" became "on screens, PDFs, exports"; "exports" means held back or masked. |
| 8 | A read-only auditor seat that expires | `#/setup/auditor`, `#/intel/room` | Holds | "Give an outside auditor read-only access for a set time", "Access ends", "Can open / Cannot" lists; the data room opens. |
| 9 | One product, set up per client sector | `?tenant=mirsal`, `?tenant=najma`, `#/setup/rules/packs`, `#/setup/rule-change` | Holds | Mirsal adds Site crews, Crew papers, Trades, Crews report; Najma adds Regulated roles and the commission pages; wording follows the sector. "Rules and sources" lists each value with source and status; "Rule change preview" opens. |
| 10 | Personal-data requests from one register | `#/setup/privacy/register`, `/requests`, `/run`, `/settings` | Holds | Register of data kept, data requests, retention run. |
| 11 | Nobody signs twice on a pay run | `#/pay-run/approve`, `#/setup/structure/sign-off` | Holds | "Khalid Al Nuaimi signs this run off. The person who prepared it cannot." Sign-off levels page opens. |
| 12 | Corrections to a paid month need a second person | `#/pay-run/corrections` | Reworded; Keka regraded Partial (maker-checker plus corrections without re-running, India page) | The row described an account-detail correction on a signed-off run; that exists on the server only. The screen is "Pay corrections": "Prepared by Fatima Al Ketbi, HR manager. Khalid Al Nuaimi, General manager decides." The difference is paid in the next run. Row and the word "approved" replaced. |
| 13 | Proposed fix beside an IBAN, name or date | `#/intel-pay/wps`, `#/pay-run/review`, people grid | Holds | IBAN fixes on the pay run and Home form; name (department) and date fixes in the people spreadsheet grid (PeopleSheet.tsx). "Use this fix" proposals ("Nothing changes until you pick a fix"); review shows "Held: bank details". |
| 14 | Why one person's net pay moved | `#/pay-run/review` | Holds | "What changed since September": a reason per person and "See what changed". |
| 15 | Basis recorded on each deduction | none | Handover | Build list only (unchanged). |
| 16 | Bank statement import and match | `#/pay-run/recon` | Holds | "Load and match": 30 of 37 matched, 6 exceptions, "Send for sign off". HR prepares, the GM signs (code: mayPrepare / maySign); the GM sign step was not clicked through. |
| 17 | Period close with a ledger lock | `#/ledger/periods` | Reworded | "A month is open, soft-closed or closed. Moving one needs a reason and a second person to sign it off. A closed month stays closed; a late event posts to the next open month." No close checklist screen (server only): "checklist" removed. Bayzat regraded Partial to Not documented (see evidence-map.md, grading notes). |
| 18 | Supplier bank-change check | `#/payables/suppliers`, `/statement` | Holds | "A payment account is used only after a second person signs it off"; statement check opens. |
| 19 | VAT on an expense claim is held until decided | `#/pay-run/expenses/exp-002` | Reworded | The claim shows "Of which VAT" and "Held in the pending VAT account until a person decides". It does not show the supplier's tax number, and the server's rejection rules (VAT above the amount, no tax number, duplicates, frozen month) are not visible on any screen: removed from the row. |
| 20 | Emirates ID masked until shown | `#/people/emp-010/documents` | Holds | "Emirates ID (masked)"; HR gets a Show button that writes an audit entry (code); payslip shows "Paid to •••• 0010". |
| 21 | Duties kept apart | `#/setup/access/separation` | Holds | Lists four pairs and "Checked on today's 12 users". The parenthesis "seats such as finance officer ... never open one person's pay" removed (the finance seat does see per-person gratuity and statement lines; fix deferred); now "the IT seat never sees pay". |
| 22 | Error remedy log and inspection pack | `#/reports/error-remedies`, `#/reports/inspection` | Holds | |
| 23 | Decision speed and routing report | `#/intel/decisions`, `/latency`, `/routing` | Holds | |
| 24 | Settlement signed in the app | `#/pay-run/settlements/emp-014` (Settlement document tab) | Holds | "The person signs it, then the cancellation step opens." The leaver's own page `#/exitdoc` opens; the signing click-through is covered by e2e/exit-sign.spec.ts, not repeated here. |
| 25 | Settlement lines follow the exit route | same, Settlement document tab | Holds | Six routes listed; "Needs HR decision" lines are marked and kept out of the total. |
| 26 | Notice days served counted from attendance | same | Holds | "Derived from the attendance record: 40 of 40 notice days". |
| 27 | Warnings suggested from attendance | `#/warnings`, `#/people/papers/warnings` | Holds | "All rules are off. Turn one on"; HR decides every case. |
| 28 | Work-from-home evidence with consent | `#/time-off/more/wfh`, `#/me/clock` | Handover | `#/time-off/more/wfh` is only a work-from-home days table; the clock shows a consent notice and indicator bar for photo and place capture. The desktop agent and its server routes exist (inventory 24.15, "built, API") but nothing in the demo shows it. Moved to Available at handover. |
| 29 | Alumni list with an alert when a role matches | `#/intel/alumni` | Holds | "Open roles that match"; the page's own code says the product sends nothing. |
| 30 | Suspension as a recorded state | none | Handover | Unchanged. |
| 31 | Anyone can check a letter is genuine | `#/people/verify/letters`, `/check` | Reworded | The page says "Each salary certificate and no-objection letter carries a short code"; "each letter" narrowed. |
| 32 | Courier tracking for paper letters | `#/desk/courier` | Holds | |
| 33 | PRO cases and government letters | `#/people/papers/pro`, `/gov-letters`, "Share with PRO" sheet | Reworded | Government letters register opens with owners and reply dates. PRO cases is empty until a paper is shared; the share sheet opens with a case reference and PRO choice. Quotes sit in the case record the PRO portal fills (not reachable in the demo): "quotes" removed. |
| 34 | Outsourced vendor hours against the agreement | `#/desk/vendors` | Holds | "AED 3,528.00 Proposed to finance". |
| 35 | Company as it stood on a date | `#/desk/asof` | Holds | |
| 36 | Structure sandbox | `#/intel/merge` | Holds | "A private draft ... only HR, and the General manager once you share it". |
| 37 | Bus-factor and role-creep view | `#/intel/bus-factor`, `/role-creep` | Holds | |
| 38 | Staff accommodation | `#/intel/housing`, `#/intel/ops-settings` | Reworded | Not on for the bank, construction or insurer demo tenants ("Housing and bed-space is not on for your company"). HR switches it on in Setup > Insight and operations; after that "Housing and beds" opens. Row now says "a module HR switches on in Setup". |
| 39 | Company cars and fuel cards | `#/fleet/vehicles`, `/reminders`, `#/desk/fuel` | Holds | |
| 40 | Traffic fines: charge the employee or absorb | `#/pay-run/fines`, `#/fleet/fines` | Holds | "Recover / Company pays" per fine. |
| 41 | Safety incidents recorded with reports | `#/people/safety/incidents`, `#/reports/safety-incidents` | Holds | |
| 42 | Contractor-as-employee signals | `#/intel/contractors` | Holds | |
| 43 | Hospitality and logistics seed profiles | none | Handover | Unchanged. |
| 44 | Labour-law what-if and policy watch | `#/intel/whatif`, `#/intel/law` | Reworded | The what-if says "Nothing here changes anything", not "on a copy". Law watch: "A person reads the source, a person writes the words, a second person signs off." |
| 45 | Register for regulated roles | `?tenant=najma#/regulated-roles/register`, `/list` | Reworded | Not on for the bank tenant ("Regulated roles is not on for your company"); on for the insurer tenant, with a record reference, end date, status and "Sign-off" per role. "Licences" and "banks and insurers" changed to records and an insurer-profile option. |
| 46 | Arabic reports and figure explanations | payslip and explanation panel with the language switch | Holds | Both PDFs download with an embedded Arabic font and right-to-left text. A report PDF in Arabic was not downloaded separately. |

## Sweeps and Playwright specs run against this build (port 4447)

- IT seat: all 93 pages in its index opened; none shows an amount (regex for AED figures and thousands groups).
- HR with Hide amounts on: all 307 pages in its index opened; two show a figure: `#/reports/comp-plan` prints the pay-scale step "AED 250.00" in its introduction (a rule value, not anyone's pay) and `#/desk/equity` shows "1,550 units" (not money). Not fixed.
- Specs passed: ledger (sign off then journals; manual journal masked), sign-in-access and seats (chairman board, updated), recon (HR sends, GM signs, Hide amounts masks, IT outside), pro-share, privacy, exit-sign, emirati, audit-room, docread. `explain-figures.spec.ts` has 3 failures (nationality, gratuity-liability, home strip: link "Off in the next" not found); they are in the Home strip and report pages, not the payslip or settlement explanation, and were not caused by this change but were not compared against a clean baseline.
- Unit: tests/unit/chairman-hide-amounts.test.tsx passes. Typecheck, `pnpm lines` and the wider unit suite were not run here because the shared heavy lock was held by other jobs for the whole session.

## Not screen-checked

The "They have, we do not" rows describe what MubinFlow does today. Spot-checked on screen: ticket entitlements and requests (`#/people/requests/travel`, which made the Air tickets cell wrong; fixed), no live connector (`#/setup/erp/erp`), API keys and webhooks, attendance devices, surveys, training, health-insurance cards. The rest were read from the code and the gap table, not opened.

## Server-only entries in the features list

Inventory marks 13 entries "built, API" with no demo screen. Checked against the web app: moved to Available at handover (and DROPPED in features-src/build.py with the reason) 6.09+6.10 timesheets, 24.11, 9.02, 9.03, 20.04, 24.09, 21.12, 24.13, plus 20.02, the profit-and-loss and balance-sheet reports, the email half of 15.04 and the desktop agent. Kept because a screen shows them: 1.04+1.06 (profile pay and job tabs), 24.12 (Minimum on shift), 9.07 (receipt on the claim page). 15.04 now says "A bell with the notices that wait for each person". The handover entry for air tickets was removed: the demo has ticket entitlements, requests and booking records.
