# MubinFlow launch film v3: script and claim check

Voice am_fenrir (Kokoro, en-us), 3:24 total (203.7 s), speech from 0:10 to 3:16 in 31 lines, 399 words. The film opens with ten silent seconds. TTS-only respellings are in `vo/script.json` (`say`), never on screen. All figures and people are the product's fictional demo data, labelled "Sample data · Zarqan Demo Bank" on every product scene. Source of truth for timing: `vo/vo.json`. Scene order is the film order; one ribbon tick per module.

| # | Scene (shots) | Voiceover | On screen (real captures) |
|---|---|---|---|
| 1 | open (4) | Every month, a company pays its people. And every month, the same question comes back. Why is it this number? The hours sit in one tool. The leave in another. The salaries in a spreadsheet. | Ten silent seconds of one-word cards over a month ruler; then each line as type; Hours / Leave / Salaries |
| 2 | reveal | MubinFlow. HR, payroll and finance, for companies in the UAE. One system. | Real wordmark (docs/brand), Home capture rising |
| 3 | People (2) | It starts with people. One record for each person, from the day they join. Their hours, their leave, their papers. All in one place. | People list, person record |
| 4 | Documents and letters (2) | Documents and letters are made from that record. Salary certificates and no-objection letters carry a code anyone can check. | Letters; Check a letter |
| 5 | Leave and time | Leave is asked for, decided, and counted against a balance. | Time off (employee) |
| 6 | Attendance and shifts (2) | Attendance and shifts come from the clocks and the roster. What does not match is flagged, not hidden. | Attendance today; Shifts roster |
| 7 | Expenses (2) | Expenses are claimed, checked and decided in the same place, with the VAT held until someone decides it. Supplier bills follow. | Expense claims; Supplier bills |
| 8 | Hiring | Hiring starts as a request, and each request shows who it is waiting on. | Hiring requests |
| 9 | Operations and tasks | Operations and tasks keep the daily work moving: who is in today, what is overdue, and who owns it. | Tasks |
| 10 | Payroll | Payroll starts from all of it. Net pay for October: nine hundred and thirty-three thousand, seven hundred and thirty dirhams. | Home, 933,730.94 |
| 11 | Explain every figure (2) | And every figure explains itself: the rule, the inputs, and where each one came from. Every payslip also says, plainly, what was not calculated. | Why this number panel; payslip |
| 12 | WPS salary file checks (2) | The WPS salary file is built and checked before anyone sends it. Two people with no valid account are held back, and shown. | Finance check; people who cannot be paid in the file |
| 13 | Sign-off and audit trail (3) | One person signs off. A different person releases. Every step lands in an audit trail that is chained, so a changed line is caught. Anyone can run the check, and it says so plainly when an entry no longer fits. | Sign-off chain; audit trail; chain checked |
| 14 | Accounting inside the product (2) | When a run is signed off, it posts to the company's own ledger. The books live inside the product. Supplier bills, and the check against the bank statement, sit in the same place. | What posts next; statement check |
| 15 | Reports and PDFs (2) | Reports carry a sources line, and leave as PDFs. | Variance; payroll summary (Download PDF visible) |
| 16 | Hide amounts / IT (2) | One switch hides every amount. And the IT role never sees pay at all. On screen, in exports, and on the PDF. | Home with amounts hidden; IT role's audit trail with masked amounts |
| 17 | UAE workforce (2) | For the UAE workforce, Emiratisation is counted, with what one hire or one departure would change. Pension for UAE nationals says, plainly, Not computed. | Emiratisation optimiser; Pension page |
| 18 | Arabic and English | In Arabic and English. On a desktop, and on a phone. | Arabic (right to left) pay run; phone layout of the web product |
| 19 | close (2) | Any figure can be questioned. Any change can be traced. MubinFlow. Figures you can question, and a trail you can check. | Type, wordmark, month ruler |

## Claim check (evidence-map.md rows, code and screens)

| Statement | Basis |
|---|---|
| Letters carry a code anyone can check | Row 31 (salary certificates and no-objection letters); the Check a letter page says anyone can use it and that it is not a check by any authority |
| Attendance flags | Attendance today "Needs a look" filter; roster coverage checks (screens) |
| VAT held until decided | Row 19 (expense claims, pending VAT) |
| Supplier bills, statement check | Row 18; Supplier statement check screen |
| Hiring requests show who they wait on | Hiring requests screen (Waiting on me, With HR, On hold) |
| Tasks: overdue, owner | Tasks screen (Overdue filter, person named per task) |
| 933,730.94 net pay | Home and pay-run screens; LEDGER headline |
| Every figure explains itself; payslip lists what is not calculated | Why this number panel; payslip "Not computed" lines (inventory 24.01, 24.02) |
| WPS salary file built and checked; two people held back | Review screen "People who cannot be paid in the file (2)"; nothing is sent to a bank (inventory 8.05, 8.06), and the film does not say it is |
| One signs off, a different person releases; chained audit trail; anyone can run the check | Inventory 24.03, 24.08; Audit trail page ("Chain checked: all 58 entries fit") |
| Posts to the ledger on sign-off | Inventory 20.06; the ledger screen shows the posting matrix ("What posts next"), journals posted 0 in the demo until a run is signed off |
| Hide amounts; IT role sees no pay | Row 7; docread/access.ts ("the IT role sees and edits no amounts") |
| Emiratisation counted, what one hire or departure changes | Row 6 (optimiser) |
| Pension for UAE nationals: Not computed | Pension screen and pay-run note "Pension for UAE nationals is not included" |
| Arabic and English; phone | Visible options; the Arabic review status is stated in the product (automated, not native-reviewed), so the film never says "fully"; phone is the phone layout of the web product |

Not in the film (rules): prices, customer names, vendor names, regulator or compliance claims, "certified", "approved", direct bank payment, scheduled reports, held-until-built items (suspension, deduction basis, work-from-home agent, sector profiles).
