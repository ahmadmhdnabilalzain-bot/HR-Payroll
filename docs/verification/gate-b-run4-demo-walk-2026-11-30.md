# Gate B run 4: demo-path walk (2026-11-30)

Pin: origin/claude/integration-wave8 at 1ae16b05. Spec: `apps/web/e2e/demo-path-walk.spec.ts`
(one tab, script order, Chromium 1440x900). Returning-visitor script:
`apps/web/e2e/returning-visitor.mjs`. No product code changed.

## Summary
- Walk with Appendix A (purchase chain) done: 110 steps, 2 FAIL (both are script/figure drift, not broken pages).
- Walk without Appendix A: 96 steps, 1 FAIL (the same recon figure).
- Every page on the path has a heading, real text, no wall, and no console error. Roles walked: HR, GM, Team manager, Employee, IT manager.
- Returning visitor (build 7744898 then wave8, same profile): nothing breaks. See section 3.

## 1. Headline figures, read from the screen (expected vs found)
| Figure | Expected | Found | Result |
|---|---|---|---|
| Net pay | 933,730.94 | 933,730.94 (Home, Pay run, exec dashboard) | PASS |
| Gross | 938,680.94 | 938,680.94 (Why this number, Pay run, exec dashboard) | PASS |
| Salary file before fix / held out | 908,430.94 / 25,300.00 | same (Home) | PASS |
| Oct vs Sep | −AED 19,669.06 (U+2212) | −AED 19,669.06, true minus sign | PASS |
| Leaver settlement | 191,702.27 | 191,702.27 (gratuity 173,928.08, leave 17,774.19) | PASS |
| HR Waiting for a decision | 4 | "4 waiting for you" on HR Home | PASS |
| Hiring first-year / committed / offered / left | 1,395,284.67 / 340,659.67 / 759,600.00 / 295,025.00 | same | PASS |
| Default story | 2 stop pay and 6 to check | GM executive dashboard before any fix: "2 stop pay, 6 to check" (HR pay run shows "2 stop pay" only) | PASS |
| Recon "Matched 30 of 37" (script, step 2.3) | 30 of 37 | **31 of 38** after the pay run is signed off and the bank fix is done (6 exceptions and the fee rule are as written) | FAIL (script drift) |
| Trial balance total (step 2.1) | 938,680.94 | 938,680.94 without Appendix A; **944,680.94** with Appendix A done (goods received post AED 6,000.00) | FAIL only with Appendix A |
| Journals posted (step 2.1) | 1 | 1 without Appendix A; **3** with it | FAIL only with Appendix A |

## 2. Walk table (with Appendix A done)
| Step | Role | Result | Failing text / reading |
|---|---|---|---|
| P1 top bar reads MubinFlow demo: fictional data | HR | PASS |  |
| P2 Home as Fatima | HR | PASS |  |
| INFO default story at #/pay-run (HR seat) | HR | PASS | stops: 2 stop pay Continue to Fix Check Done Review Fix 2 Sign off Next File ; to check: none |
| INFO default story at #/pay-run/checks (HR seat) | HR | PASS | stops: 2 stop pay Continue to Fix Check Done Review Fix 2 Sign off Next File ; to check: none |
| INFO default story at #/pay-run/fix (HR seat) | HR | PASS | stops: 2 stop pay Fix 2 issues first Check Done Review Fix 2 Sign off Next Fi; to check: none |
| INFO default story at #/reports/dashboard-exec (HR seat) | HR | PASS | stops: none; to check: none |
| Switch to GM | GM | PASS |  |
| FIGURE default story on GM exec dashboard (before fixes) | GM | PASS | stops: 2 stop pay 6 to check Before sign-off 2 stop pay, 6 to check Priya Nai; to check: 6 to check; Nationality Documents Safety incidents report Headcount Leave HR dashboard Executive Owner brief Bo |
| Switch to HR | HR | PASS |  |
| FIGURE Home net pay: expected 933,730.94 | HR | PASS | found on screen |
| FIGURE Home salary file before fix: expected 908,430.94 | HR | PASS | found on screen |
| FIGURE Home held out: expected 25,300.00 | HR | PASS | found on screen |
| FIGURE Home Oct vs Sep (U+2212): expected −AED 19,669.06 | HR | PASS | found on screen |
| FIGURE HR waiting for a decision 4: expected 4 | HR | PASS | found on screen |
| A1 requisition form | HR | PASS |  |
| A2 shows AED 6,500.00 | HR | PASS |  |
| A2 Step 2: General manager is needed | HR | PASS | Home / Requisition REQ-0001 Requisition REQ-0001 Open Overview Requisitions Quotes Orders Receipts Bills to match Commit |
| Switch to Team manager | Team manager | PASS |  |
| Switch to GM | GM | PASS |  |
| Switch to HR | HR | PASS |  |
| A4 RFQ-0001 saved | HR | PASS | Home / Quotes RFQ-0001 Quotes RFQ-0001 Open Overview Requisitions Quotes Orders Receipts Bills to ma |
| A5 comparison totals 6,400.00 / 6,000.00 (best) | HR | PASS | Home / Quotes RFQ-0001 Quotes RFQ-0001 Open Overview Requisitions Quotes Orders Receipts Bills to match Commitments Suppliers Settings All q |
| Switch to Team manager | Team manager | PASS |  |
| Switch to GM | GM | PASS |  |
| Switch to HR | HR | PASS |  |
| A10 Commitments | HR | PASS |  |
| A10 PO-0001 AED 6,000.00 ordered | HR | PASS | Pay run Sign-off Salary file Past runs Off-cycle Checks before pay What-if Salary file list Bonus runs Bank reconciliati |
| Switch to HR | HR | PASS |  |
| FIGURE Why: gross: expected 938,680.94 | HR | PASS | found on screen |
| FIGURE Why: deductions: expected 4,950.00 | HR | PASS | found on screen |
| FIGURE Why: salary file (30): expected 908,430.94 | HR | PASS | found on screen |
| FIGURE Why: held out: expected 25,300.00 | HR | PASS | found on screen |
| 1.2 bank details page | HR | PASS |  |
| 1.2 script says 'Enter IBAN' for the 2nd item (doc drift) | HR | PASS | the screen shows 'Enter bank details' again (script wording drift) |
| 1.2 Home after fix | HR | PASS |  |
| FIGURE Home after fix: file: expected 933,730.94 | HR | PASS | found on screen |
| 1.2 Held out: None | HR | PASS |  |
| Switch to GM | GM | PASS |  |
| 1.3 Home as GM | GM | PASS |  |
| 1.3 Sign-off recorded | GM | PASS |  |
| 1.4 salary file | GM | PASS |  |
| Switch to HR | HR | PASS |  |
| 1.5 Final settlements | HR | PASS |  |
| 1.5 settlement | HR | PASS |  |
| FIGURE leaver settlement: expected 191,702.27 | HR | PASS | found on screen |
| 1.5 gratuity working panel | HR | PASS | James Whitfield End-of-service gratuity Gratuity AED 173,928.08 AED 173,928.08 James worked 7 years and 220 days. The la |
| 1.6 Compare old payroll (optional) | HR | PASS |  |
| Switch to Employee | Employee | PASS |  |
| 1.7 Employee home | Employee | PASS |  |
| 1.7 leave form | Employee | PASS |  |
| Switch to Team manager | Team manager | PASS |  |
| 1.7 Manager home | Team manager | PASS |  |
| Switch to GM | GM | PASS |  |
| 2.1 Journals | GM | PASS |  |
| INFO 2.1 journals read | GM | PASS | Journals posted 3 What posts next Each row is a line of the posting matrix and where it stands now. Pay run signed off Posted (1) Salary file marked as paid Waits for HR to mark the salary file as pai |
| 2.1 Trial balance | GM | FAIL | missing /938,680\.94/ (page reads: Payroll journal Gratuity liability Cost and budget Payroll forecast Data room Accountant workspace Fixed assets Asset categories Depreciatio) |
| INFO 2.1 trial balance reads | GM | PASS | Everything posted, to the demo's today Debits equal credits, exactly AED 944,680.94 AED 944,680.94 Account Debit Credit Balance Side 1110 Staff loans and advances – AED 4,950.00 AED 4,950.00 AED 4,950 |
| 2.2 Supplier bills | GM | PASS |  |
| 2.2 Payments | GM | PASS |  |
| 2.2 Overview | GM | PASS |  |
| Switch to HR | HR | PASS |  |
| 2.3 Bank reconciliation | HR | PASS |  |
| 2.3 matched | HR | PASS |  |
| FIGURE 2.3 expected Matched 30 of 37 | HR | FAIL | found: Matched 31 of 38 |
| INFO 2.3 matched line | HR | PASS | Matched 31 of 38 Exceptions 6 open of 7 Unexpla / exceptions Download PDF What the payroll |
| 2.3 after accept | HR | PASS |  |
| 3.1 CRM overview | HR | PASS |  |
| 3.2 Pipeline | HR | PASS |  |
| 3.2 opportunity | HR | PASS |  |
| 3.3 Quotations | HR | PASS |  |
| 3.3 quotation | HR | PASS |  |
| 3.4 CRM templates | HR | PASS |  |
| Switch to GM | GM | PASS |  |
| 4.1 Purchase orders (Appendix A not run) | GM | PASS |  |
| INFO 4.1 PO-0001 listed without Appendix A | GM | PASS | yes |
| 4.1 Purchase requisitions (live fallback) | GM | PASS |  |
| 4.1 Raise a requisition form | GM | PASS |  |
| 4.1 Commitments | GM | PASS |  |
| 4.2 Stock items | GM | PASS |  |
| 4.2 Stock valuation | GM | PASS |  |
| 4.2 Stock movements | GM | PASS |  |
| Switch to HR | HR | PASS |  |
| 5.1 Hiring budget | HR | PASS |  |
| FIGURE hiring first-year budget: expected 1,395,284.67 | HR | PASS | found on screen |
| FIGURE hiring committed: expected 340,659.67 | HR | PASS | found on screen |
| FIGURE hiring offered: expected 759,600.00 | HR | PASS | found on screen |
| FIGURE hiring left: expected 295,025.00 | HR | PASS | found on screen |
| 5.2 Recruiting | HR | PASS |  |
| 5.2 Pipeline board page | HR | PASS |  |
| 5.3 Offers | HR | PASS |  |
| 5.3 Reports and analytics | HR | PASS |  |
| Switch to GM | GM | PASS |  |
| 6.1 Executive dashboard | GM | PASS |  |
| FIGURE exec dashboard net pay: expected 933,730.94 | GM | PASS | found on screen |
| FIGURE exec dashboard gross: expected 938,680.94 | GM | PASS | found on screen |
| FIGURE exec dashboard Oct vs Sep: expected −AED 19,669.06 | GM | PASS | found on screen |
| 6.2 Variance | GM | PASS |  |
| 6.3 Audit trail | GM | PASS |  |
| 6.3 chain checked | GM | PASS |  |
| 6.3 chain broken | GM | PASS |  |
| 6.4 Insights import | GM | PASS |  |
| 7 Home before Hide amounts | GM | PASS |  |
| 7 amounts masked | GM | PASS |  |
| Switch to IT manager | IT manager | PASS |  |
| IT Home | IT manager | PASS |  |
| IT #/reports/it-dashboard | IT manager | PASS |  |
| IT #/it | IT manager | PASS |  |
| IT #/monitor/uptime | IT manager | PASS |  |
| IT #/reports/audit | IT manager | PASS |  |
| IT chain checked | IT manager | PASS |  |

## 3. Returning visitor (7744898 then wave8, one browser profile)
- PASS A1 old build first load: MubinFlow demo: fictional data Home People Time Pay Reports Setup Search Search 
- PASS A2 old build signed in: 2 bank details are missing. Pay is held until they are fixed. Tuesday, 27 October · Zarqan Demo Bank
- PASS A3 old build used (fixed one bank detail, switched to GM): 1 bank detail is missing. Pay is held until it is fixed. Tuesday, 27 October · Zarqan Demo Bank AED 933,730.94 AED 933,7
- INFO A4 old build storage keys: {"local":["opening"],"session":[]}
- INFO A5 old story size (chars): {}
- INFO B1 new build storage keys after reload (same tab): {"local":["opening"],"session":[]}
- PASS B2 new build loads in same tab: Sign in to Zarqan Demo Bank Pick who you are. Each person sees and does only what their job allows. Demo sign-in: no password needed. People in the demo story F
- INFO B2b sign-in page shown to a returning visitor: true
- PASS B2b sign in as Fatima: Home / Today 4 waiting for you 2 bank details are missing. Pay is held until they are fixed. Tuesday, 27 October · Zarqa
- PASS B3 same tab #/home
- PASS B3 same tab #/pay-run
- PASS B3 same tab #/people
- PASS B3 same tab #/reports
- PASS B3 same tab #/ledger/trial
- PASS B3 same tab #/crm
- PASS B3 same tab #/setup
- PASS B3 same tab console errors
- INFO B4 story after upgrade (old story kept or dropped cleanly): Home reads: Home / Today 4 waiting for you 2 bank details are missing. Pay is held until they are fixed. Tuesday, 27 October · Zarqan Demo Bank AED 933,730.94 AED 933,730.9
- PASS C1 new build, new browser session, same profile: Home / Today 4 waiting for you 2 bank details are missing. Pay is held until they are fixed. Tuesday, 27 October · Zarqan Demo Bank AED 933,730.94 AED 933,730.9
- INFO C2 storage keys: {"local":["nav:hr:-","opening","signedIn","signedInSince"],"session":["tabs:hr:-"]}
- INFO C2b sign-in page shown to a returning visitor: false
- PASS C3 reopened #/home
- PASS C3 reopened #/pay-run
- PASS C3 reopened #/people
- PASS C3 reopened #/reports
- PASS C3 reopened #/ledger/trial
- PASS C3 reopened #/crm
- PASS C3 reopened #/setup
- PASS C3 reopened console errors
- PASS C4 reload after sign-in keeps the visitor in: Home / Today 4 waiting for you 2 bank details are missing. Pay is held until they are fixed. Tuesday
- INFO C5 new build storage keys after use: {"local":["nav:hr:-","opening","signedIn","signedInSince"],"session":["tabs:hr:-"]}

Reading: the 7744898 build keeps only `opening` in localStorage and nothing in sessionStorage, so an old visitor has no stored story and no sign-in. On the new build they see "Sign in to Zarqan Demo Bank" once, pick a person, and every route (home, pay-run, people, reports, ledger/trial, crm, setup) opens a real page with no console error, in the same tab after a server swap and in a reopened profile. New keys written after sign-in: nav:hr:-, signedIn, signedInSince (localStorage), tabs:hr:- (sessionStorage).

## KNOWN ISSUES for the salesman (what not to click or read aloud)
1. Story 2.1: if Appendix A was done, do NOT read "Journals posted 1" or "total AED 938,680.94" from the page: it reads 3 journals and AED 944,680.94 (the script's six accounts become more). Either skip Appendix A (Purchase then starts empty) or say "this is the sample company's figure".
2. Story 2.3: the reconciliation reads "Matched 31 of 38", not "30 of 37", once the pay run is signed off. Do not quote 30 of 37.
3. Step 1.2: after the first "Save and check" the next button is "Enter bank details" again, not "Enter IBAN". Click it and continue.
4. Story 3.3: the CRM Quotations list is not at the address `#/crm/quotations`; open it with the "Quotations" tab on the CRM page.
5. "2 stop pay and 6 to check": the "6 to check" is on the General manager's executive dashboard before the fixes, not on HR's pay run.
6. From the script itself: do not click Connect on Insights, do not open Low stock or Counts, do not switch the CRM template, never press Return on the first search row for two-word names.
7. Pages that fail the full-gate "looks pressable but dead" walk (cards without a link: ledger periods and expense map, pay-run approve and recon, setup/erp/gl, assist rules, billing tiles, engage wall) are not on this path except pay-run recon and ledger pages: they read fine, but do not press on their cards. Separately, the full-gate click walk found the IT dashboard "Check the chain" button does nothing when pressed; this walk only checked that the page stays healthy after the press, so avoid that button as IT. The audit trail page's own "Check the chain" (story 6.3) works.

## Not covered
Phone layout, Arabic, the opening film, downloads opened outside the browser, the optional "Read a CV" and conversion steps, offline copy.
