STATUS: INCOMPLETE: task 4 (find the bank file and what is held back) could not be finished from the finance seat: the bank channel is closed to it ("The bank channel is for HR and the General Manager. Your seat does not open it."). Every task was walked on desktop and phone in English, and tasks 1, 3 and 6 in Arabic. Tasks 1, 2, 5, 8, 9 and 10 finished. Tasks 3 and 6 are answered by explaining why the step cannot be done from this seat, which the brief allows. Task 7 is answered in part. Task 4 is not finished.

# Finance usability walk: MubinFlow, claude/v2-integration (checkout 0e121ca)

## Scope and method

- **Seat:** Karim Saade, Finance officer (seat holder emp-026, job "finance-manager"). The other finance seat, **Accountant (Juma Al Zaabi, emp-027)**, is listed in the seat menu and was not walked. Juma Al Zaabi is also a person on stop-pay in the October run and the entering person on bill TT-2026-221, which is worth a look by whoever owns the seat model. The GM and HR sides were only visited where a finance task points there.
- **Served:** `node scripts/e2e-shard.mjs serve` in apps/web, at http://localhost:4173. Walk scripts are in `/tmp/walk-finance` (outside the repository): Playwright Chromium, one fresh browser context per run, starting at the sign-in page and then Home. Language and theme set through `prefs` in localStorage, the same way the e2e helpers do it. In Arabic the sign-in button is "تسجيل الدخول باسم كريم سعادة".
- **Taps:** every click counts once, including "Back to Home" and menu openings. Typing a route in the address bar is not counted; the search box and a typed route are noted where used. Finished means the task's last step reached its result with no error on screen.
- **Screens:** JPEG, quality 70, 1x, CSS pixels, 56 files in `docs/walk/finance/shots/`, named `<task>-<size>-<lang>-<step>.jpg`. Largest 139 KB.
- **Measured on every screen:** sideways scroll; visible controls under 44 x 44 px; text under 12 px; cut-off text (ellipsis or hidden overflow with scrollWidth above clientWidth); English-only text on Arabic screens (heuristic: any Latin word of three or more letters).
- **Control check for the amount test:** before hiding, the check page shows 4 money values; after hiding, none. The masked form is "AED ••••••".
- **Judgement:** I looked at these screenshots myself: `2-desktop-en-check.jpg`, `6-desktop-en-claim.jpg`, `7-desktop-en-journal.jpg`, `1-desktop-ar-home.jpg`. I also looked at the phone Home in an earlier probe image, which was not kept. Everything else is judged from the page text that the walk read, and the measurements.
- **Demo data written during the walk** (each in its own browser session; the demo keeps this server-side, so later runs saw it): the October statement `ZDB-PAYROLL-2026-10.csv` was loaded and matched on the demo feed; one open exception was marked "Mark as a bank charge" (open exceptions went from 6 to 5). The walk did not save the new supplier-bill form, and it changed no expense claim or pay figure.
- **Dates:** the demo's clock reads Tuesday 27 October 2026 and the pay date is 30 October. The walk used the demo's date.
- **Not covered:** the Accountant seat; the GM side; keyboard and screen-reader use; colour contrast; Arabic beyond tasks 1, 3 and 6; PDF and Excel exports with amounts shown (only checked with amounts hidden).

## Task table: taps from Home, and result

| # | Desktop EN taps / result | Phone EN taps / result | Desktop AR | Phone AR |
|---|---|---|---|---|
| 1 | 3 / finished; the expense card misleads (P1-1) | 3 / finished | 3 / finished | 3 / finished |
| 2 | 3 / finished; the month comparison is on another page (P2-2) | 3 / finished | – | – |
| 3 | 1 / explained: already checked by this seat on 27 October 09:38; the next step is the GM; no finance sign-off action is offered | 1 / explained | 1 / explained | 1 / explained |
| 4 | 1 / NOT finished: the bank channel is closed to this seat (P1-4) | 1 / NOT finished | – | – |
| 5 | 4 / finished: TT-2026-221 is Booked and in payment batch PB-0002; "Enter a bill" opens the form at `#/payables/bills/new` (not saved) | 4 / finished | – | – |
| 6 | 2 / explained: the claim waits for the GM, who alone can decide it; no approve or decline action for finance | 2 / explained | 2 / explained | 2 / explained |
| 7 | 2 / partly: the journal is shown, but nothing is posted; the salaries accounts have no balance (P1-3) | 2 / partly | – | – |
| 8 | 5 / finished, but the reconciliation shows two different differences (P1-5); 5 exceptions still open after one marked | 5 / finished | – | – |
| 9 | 3 / finished: Excel `cost-budget-2026.xlsx`, 9,555 bytes; figures agree with the page | 3 / finished | – | – |
| 10 | 1 / finished: no figure readable on the seven pages; PDF masked; CSV and Excel disabled while hidden | 2 / finished (two taps: the person menu, then Hide amounts) | – | – |

## Ranked findings

P1 blocks the task or misleads. P2 slows daily use. P3 polish. Page addresses are the app's hash routes. "Seen" means I saw the screenshot myself; "text" means judged from page text and the walk's readings.

### P1

1. **Home says a finance decision is waiting, but the only claim waits for the General manager.** Home, Finance officer card "Expense claims": "1 waiting for sign-off", "Taxi and parking, client visits, AED 1,180.00", "Open claims". The claim (`#/pay-run/expenses/exp-002`) reads "Waiting for Khalid Al Nuaimi"; the page says "Only Khalid Al Nuaimi can decide this claim." Expected: a finance officer expects to act on it, or the card says it waits for the GM. Desktop and phone, English; Arabic card the same. Shots: `6-desktop-en-claim.jpg` (seen), `1-desktop-en-home.jpg`, `1-desktop-en-claims.jpg` (text).

2. **Home reports two people on stop pay, but the run holds back one.** Home, "October pay run": "2 stop pay", "HR is fixing bank details for Priya Nair, Juma Al Zaabi, since 27 Oct. Next step: nudge HR." The reconciliation (`#/pay-run/recon`) takes out "Less pay held out of the salary file, no bank account yet (people: 1)", AED 25,300.00; the check page (`#/pay-run/check`) says "In the file, 30 people" of 31. Expected: one held payment, or both numbers explained. Desktop, English (phone shows the same card). Shots: `1-desktop-en-home.jpg`, `2-desktop-en-check.jpg` (seen), `2-desktop-en-recon-oct.jpg`.

3. **The October payroll journal looks posted and is not; the salaries accounts have no balance.** `#/reports/journal`: status "Ready", title "October 2026, a view for the finance team", "Debits and credits balance, exactly AED 938,680.94", primary button "Download PDF". Nothing on the page says it is not posted. `#/ledger/journals` says "What posts next: Salary file marked as paid", and that step is HR's. `#/ledger/trial` ("Everything posted, to the demo's today") lists 20 accounts and none of the payroll accounts (5010 Salaries, 2110 Salaries payable). Expected: the journal says "not posted yet, posts when the salary file is marked paid", and the ledger balance of salaries is readable or explained. Desktop, English. Shots: `7-desktop-en-journal.jpg` (seen), `7-desktop-en-trial.jpg` (text).

4. **The bank file is not reachable from the finance seat, and the page that should explain it points to an HR step.** The command bar search "bank file" returns "Bank reconciliation", "The bank statement is not loaded yet" and "Invoice file import", but no bank file. `#/bankchan` reads "The bank channel is for HR and the General Manager. Your seat does not open it." The reconciliation says "Mark it on the Pay step" (HR-only, `#/pay-run/pay` reads "This page is for HR"). The only view of what is held back is the totals on the reconciliation. This may be by design; if so, the page should say what finance can see instead. Desktop and phone, English. Shots: `4-desktop-en-search.jpg`, `4-desktop-en-bankchan-direct.jpg` (text).

5. **The reconciliation gives two different differences for October on one page.** `#/pay-run/recon` (October): "Unexplained difference AED 68,440.00" in the summary; in the bridge, "Payroll expected AED 1,100,558.21", "Less what the bank shows −AED 1,032,193.21", "Difference AED 68,365.00", with a rounding line "−AED 75.00" between them. Expected: one figure, with the rounding shown as one line. Desktop, English (read from page text; the phone was not checked for this line). Shots: `2-desktop-en-recon-oct.jpg`, `8-desktop-en-matched.jpg` (text).

6. **The check page contradicts itself and Home still says the run is in preparation.** Check page, "Checked": "Checked by Finance: Karim Saade, Finance manager, 27 October 2026 at 09:38", with a "Take back my check" link and "Waiting for the General Manager". Under "What you are checking": "6 checks are not reviewed yet." and then, in a box, "The run is already checked." Home's title reads "Pay run for October: in preparation." and Month end says "Next: pay run signed off". Expected: one state, and the six unreviewed checks either listed or gone. Desktop and phone, English; Arabic heading the same. Shots: `2-desktop-en-check.jpg` (seen), `1-desktop-ar-home.jpg` (seen).

### P2

7. **The sidebar "Pay" for the finance seat opens the officer's own payslip.** Desktop sidebar, Money, "Pay" (count 3) goes to `#/people/emp-026/payslip` ("My payslip"). The pay run is reached only through "Finance check" in the seat's "What this seat opens" list. On the phone, "Pay" opens the employee Pay sheet (`#/s/pay`: "Your net pay AED 56,350.00"). Expected: the finance seat's Pay opens the run. Desktop and phone, English. Shots: `1-desktop-en-home.jpg` (text for the link), `2-desktop-en-check.jpg` (seen).

8. **The check page does not show the change from last month.** September, from the reconciliation's September tab (`#/pay-run/recon/2026-09`): "Net pay on the run (payslips: 30) AED 953,400.00", "Salary file (people: 29) AED 928,100.00", "Payroll expected AED 928,100.00", "Difference −AED 75.00". October (`#/pay-run/check`): net pay to 31 people AED 933,730.94; in the file 30 people AED 908,430.94. The salary file falls by AED 19,669.06 and net pay by the same amount while payslips rise by one. Expected: the check page shows the last run beside this one, and says why the total fell. Desktop and phone, English. Shots: `2-desktop-en-recon-sept.jpg`, `2-phone-en-recon-sept.jpg` (text).

9. **Four departments show actual to October equal to budget to October, to the cent.** `#/reports/cost-budget`, Excel and screen: Executive office AED 1,119,000.00; Credit and risk AED 1,059,000.00; Finance AED 754,000.00; Human resources AED 722,500.00, each "On budget". A finance officer would ask whether these actuals are real or set to budget before this goes to management. This is inferred from the figures; the walk did not check the source. Desktop, English. Shot: `9-desktop-en-report.jpg` (text for the figures).

10. **On the phone, "Hide amounts" is two taps away, in the person menu.** Phone header: search, notifications, messages, the "Suggested next steps" icon, "العربية" and the avatar. The eye icon and "Display and language" control are on desktop only. The toggle is under the avatar, after "Notifications, 8 unread" and before "Switch to dark theme". Phone, English. Shot: `10-phone-en-home-hidden.jpg`.

11. **Arabic screens are mostly English.** On the Arabic Home, 40 English strings: "Finance officer", the cards, "Expense claims", "Pays claims, reconciles the bank…", "Data: expense claims, bank statement…" (`1-desktop-ar-home.jpg`, seen). Across the 12 Arabic screens, 172 English strings in all. The sign-in list in Arabic also shows English names (Vikram Rao, Arjun Menon, Jose Reyes, Rafiq Hossain, James Whitfield, Nimal Perera). The HR walk found the same. Desktop and phone, Arabic.

12. **The reconciliation's exception counts are given in four forms.** Header "6 exceptions", filter "Open (6)", "All (7)", summary "Done for you: 30 lines matched and 1 settled by a rule you taught. By hand: 37 lines to check before, 7 steps now (one tap for each exception, then the sign off)". After one mark: "5 open of 7", "6 steps now". "37 lines to check before" reads as if all 37 lines are open. Desktop, English. Shots: `8-desktop-en-exceptions.jpg`, `8-desktop-en-explained.jpg` (text).

13. **The active tab on the check page is cut off.** On `#/pay-run/check` the active tab "Finance check" is cut at the right edge of the tab strip ("Fi"). Desktop, English. Shot: `2-desktop-en-check.jpg` (seen).

### P3

14. The Home page title tab "Pay run for October: in preparation." is cut at its right edge (sw210 / cw193). Desktop, English; the same in the search results (`4-desktop-en-search.jpg`).
15. The "Focus" button at the top right of the check and claim pages has no clear meaning (`2-desktop-en-check.jpg`, `6-desktop-en-claim.jpg`). The HR walk found the same.
16. On the claim page, the demo button "Demo: switch to Khalid Al Nuaimi, General manager" sits beside the real decision text. It is demo-only, but it is on a real page (`6-desktop-en-claim.jpg`, seen).
17. The statement page's source text repeats itself: "Demo feed Or read the Demo feed: nothing real is contacted, and the statement lines arrive by themselves. Nothing real is contacted." (`8-desktop-en-recon.jpg`, text).
18. The Excel export stores the variance column as text ("AED 3,899.32 over", "On budget"), so it cannot be summed or filtered in a spreadsheet. The budget columns are numbers. Desktop, English, from the workbook (`cost-budget-2026.xlsx`, 9,555 bytes).
19. On the phone, the disabled CSV item in the export menu reads "Show amounts to do", which is cut or unclear; the Excel item reads "Show amounts to download". Checked in the text only. Desktop, English.
20. The "Pay" and "Reports" count badges (3 and 3) in the sidebar do not say what they count. I did not identify them. Desktop, English.
21. Phone, reconciliation: the heading "How lines are matched" is 308 x 26 px, and a 13 x 13 px "on" sits beside it. Phone, English.
22. The Arabic banner "Arabic text is checked by an automated method and has not been reviewed by a native speaker" shows on every Arabic screen. It is honest, and it also tells a finance user the Arabic labels may be wrong. Arabic, both sizes.

Surprisingly good, one line: the bank reconciliation matches 30 of 37 statement lines on its own, the Excel export agrees with the page (Whole company actual to October, AED 9,509,429.79, in both), and "Hide amounts" masks every amount on the seven pages I checked, including the PDF export.

## Measurement lists

Screens measured: 56 (desktop English 22, phone English 22, Arabic desktop 6, Arabic phone 6). Shots saved: 56, largest 139 KB.

- **Sideways scroll:** none on any screen.
- **Text under 12 px:** none on any screen.
- **Cut-off text:** three items, all the open tab title "Pay run for October: in preparation." on the desktop Home, the Home after hiding amounts, and the search result (P3-15).
- **Controls under 44 x 44 px:** 40 screens. The desktop header and sidebar carry most of them: notifications, messages and the "Hide amounts" control at 34 px high; the language control at 34 px; sidebar "All pages" and "All pages in ..." at 32 x 32 px; links in "What this seat opens" at 19 px high. On the phone only three items are under 44 px: "How lines are matched" (308 x 26), a 13 x 13 "on" and the Arabic "كيف تتم مطابقة الأسطر" (308 x 29).
- **English on Arabic screens (heuristic):** 12 Arabic screens, 172 English strings. The worst are the Arabic Home (40) and the claim page (12); the rest are English labels inside Arabic text.
- **Page errors (pageerror events):** none on any walk.
- **Amount test:** 7 pages checked with amounts hidden (check, reconciliation, supplier bills, expense claims, payroll journal, trial balance, cost and budget): no money figure found; the PDF export masks every figure ("AED ••••••"). CSV and Excel are disabled while amounts are hidden, with the reason on each item.

### Per screen

| Screen | Sideways scroll | Controls < 44 px | Text < 12 px | Cut-off text | English on Arabic (heuristic) | Final address |
|---|---|---|---|---|---|---|
| 1-desktop-ar-home.jpg | no | 22 | 0 | 0 | 40 | / |
| 1-desktop-ar-claims.jpg | no | 13 | 0 | 0 | 7 | /#/pay-run/expenses |
| 1-desktop-ar-recon.jpg | no | 22 | 0 | 0 | 18 | /#/pay-run/recon |
| 1-desktop-en-home.jpg | no | 22 | 0 | 1 | 0 | / |
| 1-desktop-en-claims.jpg | no | 13 | 0 | 0 | 0 | /#/pay-run/expenses |
| 1-desktop-en-recon.jpg | no | 22 | 0 | 0 | 0 | /#/pay-run/recon |
| 1-phone-ar-home.jpg | no | 1 | 0 | 0 | 40 | / |
| 1-phone-ar-claims.jpg | no | 0 | 0 | 0 | 7 | /#/pay-run/expenses |
| 1-phone-ar-recon.jpg | no | 1 | 0 | 0 | 18 | /#/pay-run/recon |
| 1-phone-en-home.jpg | no | 1 | 0 | 0 | 0 | / |
| 1-phone-en-claims.jpg | no | 0 | 0 | 0 | 0 | /#/pay-run/expenses |
| 1-phone-en-recon.jpg | no | 1 | 0 | 0 | 0 | /#/pay-run/recon |
| 10-desktop-en-home-hidden.jpg | no | 22 | 0 | 1 | 0 | /#/ |
| 10-phone-en-home-hidden.jpg | no | 1 | 0 | 0 | 0 | /#/ |
| 2-desktop-en-check.jpg | no | 21 | 0 | 0 | 0 | /#/pay-run/check |
| 2-desktop-en-recon-oct.jpg | no | 22 | 0 | 0 | 0 | /#/pay-run/recon |
| 2-desktop-en-recon-sept.jpg | no | 12 | 0 | 0 | 0 | /#/pay-run/recon/2026-09 |
| 2-phone-en-check.jpg | no | 0 | 0 | 0 | 0 | /#/pay-run/check |
| 2-phone-en-recon-oct.jpg | no | 1 | 0 | 0 | 0 | /#/pay-run/recon |
| 2-phone-en-recon-sept.jpg | no | 1 | 0 | 0 | 0 | /#/pay-run/recon/2026-09 |
| 3-desktop-ar-signoff.jpg | no | 21 | 0 | 0 | 2 | /#/pay-run/check |
| 3-desktop-en-signoff.jpg | no | 21 | 0 | 0 | 0 | /#/pay-run/check |
| 3-phone-ar-signoff.jpg | no | 0 | 0 | 0 | 2 | /#/pay-run/check |
| 3-phone-en-signoff.jpg | no | 0 | 0 | 0 | 0 | /#/pay-run/check |
| 4-desktop-en-search.jpg | no | 24 | 0 | 1 | 0 | / |
| 4-desktop-en-bankchan-direct.jpg | no | 18 | 0 | 0 | 0 | /#/bankchan |
| 4-phone-en-search.jpg | no | 1 | 0 | 0 | 0 | / |
| 4-phone-en-bankchan-direct.jpg | no | 0 | 0 | 0 | 0 | /#/bankchan |
| 5-desktop-en-list.jpg | no | 25 | 0 | 0 | 0 | /#/payables/bills |
| 5-desktop-en-bill.jpg | no | 20 | 0 | 0 | 0 | /#/payables/bills/bill-s3 |
| 5-desktop-en-enter-form.jpg | no | 18 | 0 | 0 | 0 | /#/payables/bills/new |
| 5-phone-en-list.jpg | no | 0 | 0 | 0 | 0 | /#/payables/bills |
| 5-phone-en-bill.jpg | no | 0 | 0 | 0 | 0 | /#/payables/bills/bill-s3 |
| 5-phone-en-enter-form.jpg | no | 0 | 0 | 0 | 0 | /#/payables/bills/new |
| 6-desktop-ar-list.jpg | no | 13 | 0 | 0 | 7 | /#/pay-run/expenses |
| 6-desktop-ar-claim.jpg | no | 9 | 0 | 0 | 12 | /#/pay-run/expenses/exp-002 |
| 6-desktop-en-list.jpg | no | 13 | 0 | 0 | 0 | /#/pay-run/expenses |
| 6-desktop-en-claim.jpg | no | 9 | 0 | 0 | 0 | /#/pay-run/expenses/exp-002 |
| 6-phone-ar-list.jpg | no | 0 | 0 | 0 | 7 | /#/pay-run/expenses |
| 6-phone-ar-claim.jpg | no | 0 | 0 | 0 | 12 | /#/pay-run/expenses/exp-002 |
| 6-phone-en-list.jpg | no | 0 | 0 | 0 | 0 | /#/pay-run/expenses |
| 6-phone-en-claim.jpg | no | 0 | 0 | 0 | 0 | /#/pay-run/expenses/exp-002 |
| 7-desktop-en-journal.jpg | no | 25 | 0 | 0 | 0 | /#/reports/journal |
| 7-desktop-en-trial.jpg | no | 25 | 0 | 0 | 0 | /#/ledger/trial |
| 7-phone-en-journal.jpg | no | 0 | 0 | 0 | 0 | /#/reports/journal |
| 7-phone-en-trial.jpg | no | 0 | 0 | 0 | 0 | /#/ledger/trial |
| 8-desktop-en-recon.jpg | no | 22 | 0 | 0 | 0 | /#/pay-run/recon |
| 8-desktop-en-matched.jpg | no | 12 | 0 | 0 | 0 | /#/pay-run/recon |
| 8-desktop-en-exceptions.jpg | no | 12 | 0 | 0 | 0 | /#/pay-run/recon |
| 8-desktop-en-explained.jpg | no | 11 | 0 | 0 | 0 | /#/pay-run/recon |
| 8-phone-en-recon.jpg | no | 1 | 0 | 0 | 0 | /#/pay-run/recon |
| 8-phone-en-matched.jpg | no | 1 | 0 | 0 | 0 | /#/pay-run/recon |
| 8-phone-en-exceptions.jpg | no | 1 | 0 | 0 | 0 | /#/pay-run/recon |
| 8-phone-en-explained.jpg | no | 1 | 0 | 0 | 0 | /#/pay-run/recon |
| 9-desktop-en-report.jpg | no | 25 | 0 | 0 | 0 | /#/reports/cost-budget |
| 9-phone-en-report.jpg | no | 0 | 0 | 0 | 0 | /#/reports/cost-budget |

## Commit and push

Report and screenshots only, on branch claude/walk-finance. No code changed, no pull request, no deploy.
