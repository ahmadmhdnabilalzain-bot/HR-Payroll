# Six vertical reels (9:16, about 60 seconds each): plan and scripts

30 Nov 2026. Owner's request: six Instagram Reels, one module group each, titled "MubinFlow - <group>", same
look, voice, music and limits as the main film. This is the plan and the words. **Nothing is rendered**: the
render of any video is waiting for the owner's own go-ahead in the film session's chat.

Shape of every reel (58 to 60 s): hook (3 s, footage) · the pain (one sentence, designed type) · two or three
product-proof moments (the real screen as a card in depth, 6 to 8 s each) · one closing line · end card with
the group name (8 s). Built with the main film's components (`kit/src/main`), which already lay out for 9:16.

## What can be shown truthfully today

"Recorded from the real app screens" holds for some groups and not for others. Checked against the app code
(`apps/web/src`) and the feature inventory.

| Reel | Real screens in the app | Film-only screens already made | Missing |
|---|---|---|---|
| 1 HR and Payroll | People, pay run, fix, sign-off, payslip, why this number, time off, attendance | Salary file sent, entities | nothing |
| 2 CRM and Sales | **None.** There is no CRM in the app and none in the feature inventory. Sales commissions exist (statements, clawbacks). | A sales invoice with e-invoicing checks | Leads, pipeline, customers, quotes |
| 3 Purchase and Inventory | Supplier bills and payables exist. Purchase-order matching exists in the engine only, with no screen. | One inventory tile | Purchase orders, stock, receiving |
| 4 Finance and Bookkeeping | Journals, trial balance, payables, bank reconciliation, supplier statements | Bank feed matching, VAT pack, expense scan, finance tiles | nothing essential |
| 5 Hiring and Talent | Hiring requests, candidate pipeline, interviews, offers, appraisals, calibration, objectives | Learning, engagement, 360 and nine-box | nothing essential |
| 6 Insights and Reports | Reports, audit trail, ask for reports, analysis builder, the ideas desk | Scheduled reports, website and social insights | nothing essential |

**Reels 2 and 3 need an owner decision before they are made.** A reel titled "CRM and Sales" would advertise a
module that does not exist and is not on the committed list; the same holds for purchase orders and stock.
Three honest ways forward: (a) the owner confirms these modules are committed, and the screens are drawn for
the film as the other film-only screens were (about a day of screen work each, then the build must follow before
public release); (b) the two reels are retitled to what exists: "MubinFlow - Sales commissions and invoicing"
and "MubinFlow - Suppliers and bills"; (c) they are dropped and four reels are made. My recommendation is (b):
it can be made now and says nothing untrue. Reels 1, 4, 5 and 6 can be made as asked.

## Reel 1. MubinFlow - HR and Payroll

| Time | Picture | Voice |
|---|---|---|
| 0 to 3 | Footage: the manager late at the desk (F05a, cropped) | Every month, it all comes down to one figure. |
| 3 to 8 | Type: Why is it this number? | And someone has to ask: why is it this number? |
| 8 to 11 | Wordmark | This is MubinFlow. |
| 11 to 16 | The figure rolls: AED 933,730.94 | Payday. One figure, for thirty-one people. |
| 16 to 22 | Proof: two things missing, one corrected | Before anyone signs, it checks for what is missing. |
| 22 to 29 | Proof: lower than September by AED 19,669.06, and why | And the answer is on the page: who left, who joined, and what changed. |
| 29 to 35 | Proof: the signature, the seal, a second name | So the one who asked can sign. One signs off, another releases. |
| 35 to 41 | The salary file travels the line | And where your bank's channel is connected, the salary file is sent over it. |
| 41 to 46 | Footage: a phone lights up, a small smile | Ready for the day you promised. |
| 46 to 58 | Wordmark, end card "HR and Payroll" | MubinFlow. Everything in its place. Everything in flow. |

This reel is already built and voiced as `Reels60`; only the group name on the end card is to be added.

## Reel 4. MubinFlow - Finance and Bookkeeping

| Time | Picture | Voice |
|---|---|---|
| 0 to 3 | Footage: papers squared up on a desk (F14b) | Month end. The books have to agree with the bank. |
| 3 to 9 | Type: Who checked this? | And every month someone asks: who checked this? |
| 9 to 12 | Wordmark | This is MubinFlow. |
| 12 to 19 | Proof: the pay run's journal, posted when it is signed off (AED 938,680.94) | When payroll is signed off, it goes into your books by itself. |
| 19 to 27 | Proof: bank lines meeting their matches, four of five; one left to decide | Bank lines are matched for you. What does not match is left for you to decide. |
| 27 to 34 | Proof: a receipt read, its VAT held until someone decides | A receipt is read in. Its VAT waits for a person. |
| 34 to 41 | Proof: the VAT pack, "Items to check before filing" | And the pack for your tax return is prepared, with what still needs checking. |
| 41 to 46 | Footage: two people talk at a table (F27, cropped; vertical retake V27) | So when someone asks, there is an answer. |
| 46 to 58 | Wordmark, end card "Finance and Bookkeeping" | MubinFlow. Everything in its place. Everything in flow. |

Limits kept: "prepared", "matched", "left for you to decide"; nothing is filed, accepted or compliant.

## Reel 5. MubinFlow - Hiring and Talent

| Time | Picture | Voice |
|---|---|---|
| 0 to 3 | Footage: a new colleague is welcomed (F10b; vertical retake V10b) | A good hire is easy to lose in a spreadsheet. |
| 3 to 9 | Type: Where is this candidate? | Who is waiting on whom? Nobody is sure. |
| 9 to 12 | Wordmark | This is MubinFlow. |
| 12 to 19 | Proof: a hiring request and who it is waiting on | Every request shows who it is waiting on. |
| 19 to 26 | Proof: candidates by stage, an interview with its scores | Candidates move stage by stage, with their interviews and scores beside them. |
| 26 to 33 | Proof: an offer signed off and turned into an employee record | An accepted offer becomes the employee's record. Nothing is typed twice. |
| 33 to 41 | Proof: objectives, an appraisal, a course completed | And from the first day: objectives, reviews and learning, in the same place. |
| 41 to 46 | Footage: the team at a table (F10a, cropped) | People grow in the system that pays them. |
| 46 to 58 | Wordmark, end card "Hiring and Talent" | MubinFlow. Everything in its place. Everything in flow. |

Captures to add from the real app: pipeline, interview scorecard, offer, objectives, appraisal.

## Reel 6. MubinFlow - Insights and Reports

| Time | Picture | Voice |
|---|---|---|
| 0 to 3 | Footage: the city at first light (F01, cropped) | Monday morning. The board wants numbers. |
| 3 to 9 | Type: Where did this figure come from? | And the first question is always: where did this figure come from? |
| 9 to 12 | Wordmark | This is MubinFlow. |
| 12 to 19 | Proof: a report with its sources line | Every report says where its figures come from. |
| 19 to 26 | Proof: ask for a report in plain words; the request and its answer | Ask in plain words. The request and the answer are both kept. |
| 26 to 33 | Proof: a scheduled report arriving, "New" | Reports arrive on schedule, made from that month's data. |
| 33 to 40 | The audit chain (3D), "Chain checked" | And every change leaves a trail. |
| 40 to 46 | Footage: the manager leaves in the evening (F31a; vertical retake V31a) | So the numbers can be trusted, and so can the people who bring them. |
| 46 to 58 | Wordmark, end card "Insights and Reports" | MubinFlow. Everything in its place. Everything in flow. |

"Ask your data" is shown as the product has it today: a request for a report, answered and recorded. It is not
shown as a chatbot that answers anything. Captures to add: a report's sources line, the ask form and record.

## Reels 2 and 3, as they could be made truthfully now (option b)

**2. MubinFlow - Sales commissions and invoicing.** Hook: "The sale is done. Now, who is owed what?" Proof:
a commission statement entered and signed off; a clawback recorded; a sales invoice with its e-invoicing
checks ("Checks to run before you send"). Close: "What was sold, what is owed, and who signed."

**3. MubinFlow - Suppliers and bills.** Hook: "The invoice arrives. Is it the one you agreed?" Proof: a
supplier bill and what it is waiting on; the payable matched to a bank line; the supplier's statement. Close:
"Nothing paid twice. Nothing paid unseen."

## Production notes

- Voice: am_fenrir working voice, one stem per reel. Music: the film's stem, cut so the three-note mark lands
  on each end card. Each reel about 90 words.
- Sixteen-by-nine variants of the reels are cheap, because every component lays out for both; they are
  rendered only if wanted.
- Order once rendering is allowed: the main film in 16:9, the main film in 9:16, then reels 1, 4, 5, 6, then
  2 and 3 after the owner's decision. Each gets an independent review before it is sent.
