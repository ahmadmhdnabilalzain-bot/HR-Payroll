# Six vertical reels (9:16, about 60 seconds each): plan and scripts

30 Nov 2026. Owner's request: six Instagram Reels, one module group each, titled "MubinFlow - <group>", same
look, voice, music and limits as the main film. This is the plan and the words. **Nothing is rendered**: the
render of any video is waiting for the owner's own go-ahead in the film session's chat.

## The house standard for every MubinFlow marketing video (owner, 30 Nov)

These are marketing films for owners, executives and managers. None of them is a tour of the dashboard. Every
video, long or short, is made of three kinds of picture in turn, in about the proportions of the main film:

| Kind | Share | What it is |
|---|---|---|
| Footage | about a fifth to a third | People, offices, the city: the human problem and the human result |
| Designed motion | about half | The line, large type, a figure rolling into place, stages lighting in turn, 3D |
| Product proof | about a quarter at most | The real screen as one large, close card in depth, 6 to 8 seconds, never a page being browsed |

Shape of a 60-second reel: hook (footage) · the question (type) · the wordmark · the problem (footage) · a
designed moment · proof · a designed moment or a second proof · proof · the human result (footage) · a closing
line · end card with the group name. Plain words throughout; no feature lists.

As built on 30 Nov (measured from the reel definitions in `media/launch-film-v3/reels/build.py`):

| Reel | Length | Footage | Designed motion | Product proof |
|---|---|---|---|---|
| 1 HR and Payroll | 57 s | 23 % | 54 % | 23 % (two moments) |
| 2 CRM and Sales | 61 s | 20 % | 57 % | 23 % (two moments) |
| 4 Finance and Bookkeeping | 58 s | 21 % | 53 % | 26 % (two moments) |
| 5 Hiring and Talent | 58 s | 21 % | 55 % | 24 % (two moments) |
| 6 Insights and Reports | 59 s | 20 % | 56 % | 24 % (two moments) |
| Main film, for comparison | 3:07 | 33 % | 49 % | 18 % |

The scripts further down were written before this standard was fixed and list more proof moments than are
now used; `reels/build.py` is the current definition of each reel.

## What can be shown from the real app (checked 30 Nov on `origin/claude/integration-wave8`)

The film branch is older than the product. On the integration branch the CRM, sales, purchase and stock modules
are built; I built that branch, ran it and captured the screens (15 captures, `w8-*.png`). My first version of
this plan said reels 2 and 3 had no real screens: that was true of the film branch only and is withdrawn.

| Reel | Real screens found | State of the demo data | Consequence |
|---|---|---|---|
| 1 HR and Payroll | People, pay run, fix, sign-off, why this number, phone | Full | Ready (built as `Reels60`) |
| 2 CRM and Sales | CRM overview, leads, pipeline board, quotations, sales reports | Full: five opportunities by stage, open pipeline AED 579,000.00, weighted forecast AED 380,550.00, one quotation waiting for sign-off | Can be recorded as asked |
| 3 Purchase and Inventory | Purchase overview, requisitions, supplier quotes, orders, bills to match; stock locations, transfers, low stock, valuation | **Purchase is empty** ("No requisition yet", "No purchase orders yet"). Stock has places and a valuation (AED 12,120.00) but nothing low and no transfers | The purchase journey must first be walked in the app (requisition, order, receipt, bill, match) so there is something to record; the product's own end-to-end test does this walk and can drive the capture. Nothing is drawn for the film |
| 4 Finance and Bookkeeping | Journals, trial balance, payables, bank reconciliation; the branch also has bank feed, budgets, assets, e-invoicing and tax returns to re-capture from the real app | To be captured | Recorded from real screens, replacing the film-only finance screens where the real one exists |
| 5 Hiring and Talent | Hiring requests, pipeline, interviews, offers, appraisals, objectives; the branch also has learning, engagement and 360 | To be captured | As asked |
| 6 Insights and Reports | Reports, audit trail, ask for reports, the ideas desk; the branch also has insights | To be captured | As asked |

Rule kept for every reel: if a screen named in a script turns out to be missing or empty, the moment is dropped
from the script; nothing is drawn for the film.

A consequence for the main film: several of its nine product-proof moments use film-only screens made before
these modules existed (bank matching, the salary file sent, entities, learning). Where the integration branch
now has the real screen, the proof moment should be re-captured from it before the final render.

## Reel 2. MubinFlow - CRM and Sales

| Time | Picture | Voice |
|---|---|---|
| 0 to 3 | Footage: the team at a table (F10a, cropped) | A sale starts as a conversation. Then it has to be remembered. |
| 3 to 9 | Type: Who is following this up? | Who is following it up? What is it worth? When will it close? |
| 9 to 12 | Wordmark | This is MubinFlow. |
| 12 to 20 | Proof: the pipeline board, opportunities stage by stage, each with its value and its chance | Every opportunity sits at its stage, with its value and its chance beside it. |
| 20 to 27 | Proof: open pipeline AED 579,000.00 and the weighted forecast AED 380,550.00 | So the forecast is a figure you can explain, not a guess. |
| 27 to 35 | Proof: a quotation waiting for sign-off | A quotation above the limit waits for a second person to sign off. |
| 35 to 41 | Proof: sales reports (pipeline, forecast, win rate, renewals due) | And the questions you ask every week are already answered. |
| 41 to 46 | Footage: two people talk at a table (F27, cropped; vertical retake V27) | From the first conversation to the invoice. |
| 46 to 58 | Wordmark, end card "CRM and Sales" | MubinFlow. Everything in its place. Everything in flow. |

Figures are the demo's own and are labelled Sample data. "Chance" is the product's stage percentage; the voice
does not promise a forecast will come true.

## Reel 3. MubinFlow - Purchase and Inventory (script; recording waits for the walked journey)

| Time | Picture | Voice |
|---|---|---|
| 0 to 3 | Footage: papers squared up on a desk (F14b) | The invoice arrives. Is it the one you agreed? |
| 3 to 9 | Type: Did we order this? Did it arrive? | Did we order this? Did it arrive? Is the price right? |
| 9 to 12 | Wordmark | This is MubinFlow. |
| 12 to 19 | Proof: a requisition and its sign-off route by amount | A request to buy goes to the right people, by amount. |
| 19 to 27 | Proof: supplier quotes compared line by line, one awarded with a reason | Quotes are compared line by line, and the choice is recorded with its reason. |
| 27 to 35 | Proof: order, receipt and bill matched three ways | The order, the goods received and the supplier's bill are matched before anything is paid. |
| 35 to 41 | Proof: stock by place and its value | And what arrived is in stock, by place, with its value. |
| 41 to 46 | Footage: a colleague looks up from work (F17; vertical retake V17) | Nothing paid twice. Nothing paid unseen. |
| 46 to 58 | Wordmark, end card "Purchase and Inventory" | MubinFlow. Everything in its place. Everything in flow. |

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

## Production notes

- Voice: am_fenrir working voice, one stem per reel. Music: the film's stem, cut so the three-note mark lands
  on each end card. Each reel about 90 words.
- Sixteen-by-nine variants of the reels are cheap, because every component lays out for both; they are
  rendered only if wanted.
- Order once rendering is allowed: the main film in 16:9, the main film in 9:16, then reels 1 to 6 in order.
  Reel 3 follows the walked purchase journey. Each gets an independent review before it is sent.
