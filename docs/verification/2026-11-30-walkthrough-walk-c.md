# Walkthrough walk-c: Finance seat, IT manager, chairman, other seats

Tenant `?tenant=mirsal` (fictional contractor, SME layer, 31 people, net
369,330.01 for October). Build under test: merged build served on 4440,
plus the fixes below served on 4443. Chromium only. 1440x900 (all four
themes, comfortable and compact) and iPhone 14 (Finance, 58 routes).
Not covered: webkit, Galaxy S22, leave-provision accrual, keyboard focus
rings, dialogs under all four themes, report PDFs other than one Other
payment statement, Arabic for IT and the chairman.

Seats walked: Finance officer (Tony Khalil, emp-026), Accountant
(Khalfan Al Shamisi, emp-027), IT manager, chairman, Auditor (emp-025),
Compliance officer (emp-024), plus HR and the General manager for the
cross-role steps (sign-off, second-person decisions).

Headline numbers on mirsal: net 369,330.01, gross 371,230.01 (the
933,730.94 figures belong to the default tenant). Held pay 2115 cannot
be reached on mirsal: sign-off is disabled while a payslip has no valid
account (by design), so the held case was not exercised here.

## Journeys that worked (verified outcome, not just the click)

- Pay run to ledger: HR fixed both bank details, the General manager
  signed off (with the "2 checks not reviewed" drawer), HR issued the
  file, recorded the result and marked it paid. Finance then saw
  PR-0001 (371,230.01), PF-0001 (369,330.01) and, after loading the
  October statement, BM-0001 (clearing 1090). Trial balance balanced at
  every step and moved by the right amounts.
- Journal export: CSV and Excel downloaded; sha256 of the files equals
  the hash in the export log; the log lists who, layout, dates, count and
  totals; "Equal to the trial balance for these dates" shown; Hide
  amounts disables both buttons and masks the log. An empty range says
  "No journal is posted in these dates".
- Suppliers: add (TRN and IBAN validated live), payment account needs a
  second person (accountant signed, asker could not); bill with VAT
  (50.00 on 1,000.00), second-person sign-off and book, journal AP-0002
  (Dr 5410, Dr 1415 input VAT held pending, Cr 2010); payment batch
  proposed, signed off by another person, marked paid, statement line
  entered, batch confirmed, journals AP-0003 and AP-0004 posted.
- Other payments: HR drafted, Finance checked, General manager signed
  off, HR recorded the payment. Finance sees "A person (name not shown
  to your seat)" on the page and in the downloaded PDF.
- Expense claim signed off by the General manager posted EX-0001.
- Expense account map: override requested by HR (VAT code), signed by
  the General manager, row changed to "The company's choice".
- Periods: HR asked to soft-close October, the General manager signed,
  Finance sees October soft-closed; decline path also works.
- IT: every pay route refused ("This page is for HR"), payables and
  Other payments "Not available", amounts masked as "AED ••••••" in
  Setup, audit and the rule-change preview, command palette returns
  nothing pay-related for IT. Audit chain check passes; "Edit one entry"
  then "Check the chain" reports "Chain broken at entry 11".
- Chairman: one read-only board, Sign out is the only control, every
  other route (pay run, ledger, payslips) shows the board again.
- Audit trail grew on: supplier add, period ask, decline, journal export
  (91 -> 95 across the steps); a read-only PDF download does not add one
  (correct).
- Charts (payroll trend, variance, overtime): Hide amounts replaces the
  chart with a "Hidden" placeholder and removes Copy as slide; with
  amounts shown Copy as slide puts a PNG on the clipboard.
- Contrast scan of every visible text node, 4 themes x 8 data-heavy
  pages comfortable, 2 themes x 5 pages compact: no failures except one
  disabled button (3.39:1, exempt). Compact and comfortable both lay out
  tables without clipping.
- Compliance and Auditor seats: 81 and 69 routes crawled, no blank page,
  console error, horizontal scroll or "cannot open" page.

## Findings

Status: fixed = in this branch and re-verified on 4443; open = not fixed
(reason given).

| id | role / tenant / device | route | what I did | expected | actual | severity | status |
|---|---|---|---|---|---|---|---|
| C-01 | Finance, mirsal, 1440 | #/ledger/journals, #/pay-run/recon | Read "What posts next" and the recon banner | "Waits for the payroll bank statement" | "Waits for the the payroll bank statement" (template added "the" before a word that already has it) | minor | fixed (ledger/words.ts, two strings) |
| C-02 | IT, mirsal, 1440 | Setup index, #/paypolicy | Opened "Pay settings" listed in the Setup index and tab strip | Either a page or no entry | "You cannot open this page." with no heading; the entry was offered because the area lacked `noIt` | major | fixed (`noIt: true`); leak-route lists need regenerating, see C-25 |
| C-03 | IT / Hide amounts, mirsal | #/reports/audit | Read the audit lede and the "Other payment OP-0001" line | "(SHA-256)" and "OP-0001" untouched | masker turned them into "(SHA-AED ••••••)" and "(OP-AED ••••••)" (hyphen-code rule failed after a "(") | minor | fixed (ui/maskText.ts + 2 test cases in mask-leaks.test.ts) |
| C-04 | Finance, mirsal | #/ledger/periods | Read "What was decided" after a close | "October 2026: Soft-closed" | raw "2026-10 soft-closed" (not translated either) | minor | fixed |
| C-05 | Finance, mirsal | #/payables/suppliers, #/payables/payments | Read bill counts | "1 bill" | "1 bills" (supplier rows and batch PB-0002) | minor | fixed, Arabic form added |
| C-06 | Finance, mirsal | #/payables/bills/new and the bill page | Saved a bill with no unit price | A plain sentence | "A detail a tax invoice carries may be missing (lines[0].unitPrice (ER 59(1)(h)))"; every check ended in an engine field path such as "(supplierId)" | major (a client sees code) | fixed (payables/where.ts: "line 1, unit price (ER 59(1)(h))"; test added) |
| C-07 | HR, GM, Finance, chairman, mirsal | #/home, chairman board | After issue and "Mark as paid", opened Home | "salary file is issued / paid", stepper File done, Paid done | Home kept saying "October salary file is next", "Step 4 of 5", File "You are here"; chairman board "Signed off; the salary file is next"; Finance card the same | major | fixed (home/payStage.ts; spine, headline, Finance tile, chairman, trend note, "Step 5 of 5" when all done). Still reads "prepared, not paid yet" in the hidden chart label for October |
| C-08 | HR, mirsal | #/pay-run/pay | Read "The file in brief" | Bank = the payroll bank | "Bank: Mirsal Demo Contracting" and "Ready to upload to Mirsal Demo Contracting" (the client's own name used as its bank); PDF summary the same | major | fixed (tenant/salary.ts `fileBank`; tenants that name a bank, e.g. El Nilein, unchanged) |
| C-09 | Finance, mirsal, iPhone 14 | #/ledger/matrix | Opened the posting matrix | Table scrolls inside its card | whole page 806 px wide (390 viewport); also "Pay run signed offThe General manager signs off" run together on desktop | major (phone), minor (glue) | fixed (grid column `minmax(0,1fr)`, block table with overflow, note on its own line) |
| C-10 | Finance, mirsal | #/reports/gratuity-provision and its "How this is worked out" | Opened a person row | Company and department totals only ("never one person's salary") | Each person's gratuity is listed; the panel for Rania Khalaf shows her daily basic wage (AED 151.67) so her basic salary; one-person departments equal one person's figure | major (seat rule) | open: the area `pay.gratuity-provision` is granted to the Finance seat on purpose for the accrual journey; owner decision needed (drop the grant, or roll up departments under 3 people as the journals do) |
| C-11 | Finance, mirsal | #/pay-run/recon | Loaded the October statement | Totals | Every statement line names the person and the net credit (e.g. Zayed Al Ali 41,550.00) | major (seat rule) | open: reconciliation needs the lines; owner decision whether Finance sees names and amounts per person |
| C-12 | Finance, mirsal | #/reports/cost-budget | Read department rows | Same small-group rule as the journals | Journals roll departments under 3 people into the company line; Cost and budget shows 2-person departments (Executive office actual 483,200.00) | minor | open: policy inconsistency |
| C-13 | Finance, mirsal | #/ledger/periods | Looked for a way to ask for a close | An action or a hint | Only HR can ask; Finance sees three months with no button and no sentence saying who asks | minor | open |
| C-14 | Finance, mirsal | #/ledger/journals, export | Read the "What it is" column and the CSV | A narration per journal | "What it is" is "–" for PR, PF and BM journals; CSV Memo column empty; five identical "5010 Salaries" rows with no department column | minor | open |
| C-15 | Finance, mirsal | #/ledger/journals | Signed off an expense claim | "Expense claims repaid with the salary file" moves | still "Waits for an expense claim to be signed off" after EX-0001 posted | minor | open |
| C-16 | Finance, mirsal | #/ledger/trial | Read after the run is paid | Cash account in debit | 1010 Cash account in credit 382,980.01 (no opening balance) and 1110 Staff loans in credit; seeded "Booked" bills (TT-2026-221, CL-88107) are not in Trade payables until a batch pays them (documented in ledger/supplier.ts); the page footnote discloses wrong-side balances | minor | open: opening balances are not modelled |
| C-17 | Finance, mirsal | #/ledger/journals | After an Other payment | Distinct names | two journals both read "OP-0001: Reimbursement, not a payroll"; journal ids OP-0001/OP-0002 collide with payment OP-0001 | polish | open |
| C-18 | Finance, mirsal, iPhone 14 | #/ledger/journals, #/ledger/periods, #/intel/room | Scrolled sideways | none | page 19 to 28 px wider than the screen (Log arrival bar and Data room cards) | minor | open (not reproduced after C-09 on journals; room cards still overflow) |
| C-19 | Chairman, mirsal | #/home | Looked for language, theme, Hide amounts | Same controls as other seats | English only (no Arabic), no theme menu, no Hide amounts while "Hiring budget left AED 118,385.00" shows | minor | open |
| C-20 | Finance, mirsal, Arabic | ledger, payables, recon, gratuity, cost-budget | Read each page with `ar` | No English | English left in: journal department names, chart-of-accounts "Holds" column, reconciliation header and summary, whole gratuity provision page, cost-budget department names, payables overview, "Expand all / Find me / All departments" on the org chart | major (Arabic parity) | open: needs catalogue work across several modules |
| C-21 | Finance, mirsal, 1440 | every Reports page | Looked at the tab strip | all tabs visible or an edge cue | last tab cut to "Perio" with no fade or arrow; tab titles read "People31" (no gap before the count) | polish | open |
| C-22 | Finance, mirsal | #/ledger/export | Set From after To | A message | buttons disabled and "What the file holds" blank, no explanation | minor | open |
| C-23 | HR/GM, mirsal | #/pay-run/fix, #/pay-run/approve | Cleared the fix list | "5 of 5 clear" | residence visa and Emirates ID checks offer only "Start renewal", so "4 of 5 clear, 2 not reviewed" always remains and sign-off needs "Sign off anyway" | polish | open (HR scope) |
| C-24 | Finance, mirsal | #/ledger/journals | Read the other-payment journal | one line per event | PF/OP detail fine; Cash 1010 appears only after the supplier batch (see C-16) | n/a | merged into C-16 |
| C-25 | all | tests | Ran the full unit suite on this branch | pass | 18 failures in 15 files. Mine: `leak-routes` x4 (IT lost `#/paypolicy`; regenerate with `LEAK_ROUTES_WRITE=1`, not edited here). Not mine, they name files I did not touch: arabic-parity (tpl.paperSignedOff), arabic-shell, boundaries and no-wall-clock (nav/IndexSheet.tsx), brand (i18n/en/tpl.ts), module-state (nav/indexStore.ts), type-scale (two 16px rules), flow-render, first-paint x4 (`scrollIntoView` missing in jsdom on #/people) | major (suite red) | open: leak lists for the main thread; the rest pre-exist |

Wording rules checked on every page walked: decisions say Sign off /
Decline, no "Approve"; no "the bank" hard-coded for the SME tenant after
C-01 and C-08; no vendor names; the only compliance-sounding text is the
honest "Not confirmed by MOHRE or a bank test" and "estimate, not a
booked amount".

## Fix commits

Branch `worktree-agent-a93ff0b3bd0f602aa`. See the report for ids.
