# Walkthrough walk-a: HR and General manager seats, elnilein tenant

Build under test: merged build on port 4440 (read-only). Seats: Fatima Al
Ketbi (HR manager), Khalid Al Nuaimi (General manager), with Karim Saade
(Finance) for the middle step of the chain. Desktop 1440, Paper theme
unless stated. Screens: `/tmp/claude-0/walk/walk-a/`.

Severity: blocker, major, minor, polish. Status: fixed (commit),
open (reason).

| id | role/tenant/device | route | what I did | expected | actual | severity | status |
|---|---|---|---|---|---|---|---|
| A01 | HR, elnilein, 1440 | #/home | Home headline numbers on first load | net 933,730.94, file 908,430.94, held 25,300.00, HR waiting 4 | All match | pass | none |
| A02 | HR | #/home | Fixed both IBANs (Priya, then Juma) | held amount, file total, Home sentence move with each | After Priya: held "None", file 933,730.94, sentence "1 bank detail is missing. Pay is held until it is fixed" while Juma (typo) is already in the file at full pay. After Juma: "October pay is ready for sign-off", held 0.00 | minor | open: the typo account is counted as "needs bank details" and "pay is held" although its pay is already inside the file total; a client will ask what is held |
| A03 | HR | #/home | Why this number drawer | opens, closes on Esc | Opens with 5-line build-up, closes on Esc | pass | none |
| A04 | HR | #/pay-run/review, /fix, /approve | Walked Review, Fix, Sign off | tracker matches the page | Tracker marks "Sign off: You are here" while on the Review and Fix pages; Review CTA reads "Continue to Fix" although nothing needs fixing | minor | open |
| A05 | HR then GM | #/pay-run/approve | HR waits; switched to GM; ticked acknowledgement; Sign off | button disabled until tick; a dialog lists 6 unreviewed checks; "Sign off anyway" releases | All correct; recorded name and time; Undo offered | pass | none |
| A06 | GM | #/pay-run/approve after sign-off | Read the page after signing | right column says what happened | Still headed "Sign off and send for release" and "Khalid Al Nuaimi signs this run off" after it is done; button "Continue to Pay" leads to the File step | polish | open |
| A07 | GM | #/pay-run/pay | "Download salary file" before HR issued it | file downloads | Downloads and says "Downloaded at 09:44. Upload it to El Nilein Bank", while the file's life says "Not issued yet" | minor | open |
| A08 | HR | #/pay-run/pay | Issue the salary file | confirmation before an irreversible step | Issues at once, no confirm dialog; toast "File issued. It is not taken back." | minor | open |
| A09 | HR | #/pay-run/pay | Where it went: Demo channel, Send, Read status, Mark as paid | file life steps fill in, journal posts | Works: submitted, 31 paid 0 returned, "Marked as paid. The clearing journal is posted." | pass | none |
| A10 | HR | #/pay-run/pay | Tracker after Mark as paid | Paid step current | Tracker still shows File "You are here" and Paid "Next"; page title still "File October pay" | minor | open |
| A11 | HR | #/pay-run/recon | Recon waiting text | "Waiting for the bank statement" | "Waiting for the the bank statement." (double "the") | minor | fixed (ledger/words.ts) |
| A12 | HR | #/pay-run/recon | Loaded ENB-PAYROLL-2026-10.csv, accepted all 5 proposals | exceptions settle | Matched 31 of 38; 5 settled; 1 left (Shamma Al Zaabi, credit returned, 15,000.00) | pass | none |
| A13 | HR | #/pay-run/recon/2026-10/x:ret:... | Settle the returned credit via Other payment rectification, then try to finish recon and close month | exception can be settled once a paid rectification exists; month closes | Dead end: the page only says "The file is issued: use a rectification", even after OP-0001 is signed off and recorded as paid. "Send for sign off" stays disabled ("Settle the 1 open exceptions first"), so reconciliation cannot be signed and the pay run cannot be closed | major | fixed (recon/ExceptionPage.tsx), see below |
| A14 | HR | #/otherpay/new | Rectification "A line the institution returned" | the returned line is listed | The "returned line" list is empty: it only knows lines returned in the channel result, not credits the statement returned | major | open (the pay-error route works; linking statement returns to a file line needs a data change) |
| A15 | HR, GM, Finance | #/otherpay/OP-0001 | Send for sign-off, Finance check, GM sign off, HR record as paid | chain HR, Finance, GM; payment record | Works across the three seats; PDF/Download buttons offered | pass | none |
| A16 | GM | #/otherpay/OP-0001 | Page chrome | tab title is the page | Tab strip still shows "File October pay"; "Take back my step" link is centred oddly; left rail scrolls ~32px under the bar on a long page | polish | open |
| A17 | HR | Pay group tabs | Tab strip on #/otherpay | all tabs readable | 20 tabs; the last visible one is clipped ("R") with no fade or arrow | polish | open |
| A18 | HR | person menu | Open menu | clear | "HR manager . HR manager" duplicated; "Access requests to sign" carries a tick icon that looks like a selected state | polish | open |
| A19 | HR, GM | #/home, #/pay-run/* | After issue, send, mark paid and close | Home sentence, step tracker and "Step n of 5" follow the run to Paid | Home kept "October salary file is next" and "Step 4 of 5"; tracker kept File "You are here" | major | fixed (home/PaySpine.tsx, StatusLead.tsx, HomeHr.tsx; Arabic string added) |
| A20 | HR | #/pay-run/pay, close | Close the pay run (Finance or GM) after reconciliation sign-off | closes | Works once A13 is cleared (verified end to end on the fixed build: exception settled, "Sign off reconciliation" by GM, "Close the pay run" shows Closed) | pass | none |
| A21 | HR | #/people/papers/letters, #/doc/letter/lt-4 | Open the draft Experience letter for James Whitfield (leaver) | letter opens | "Document: It may have been removed, or the link is old." Every letter for a person who has left was unreachable | major | fixed (docs/catalogue.ts) |
| A22 | HR | command surface (Ctrl+K) | 15 queries: Noora, leave balance, payslip, sign off pay run, salary file, new employee, warnings, resign, overtime, bank reconciliation, IBAN, visa expiring, why is net pay down, send a letter to Maria Santos, nonsense | sensible results | All real queries resolve with the right page or answer. "No match" suggestions offered "Explain Ahmad's net pay" (no Ahmad on this tenant). "send a letter to Maria Santos" finds nothing | minor | Ahmad fixed (shell/actions/registry.ts); letter phrasing open |
| A23 | HR | Hide amounts | 32 routes with Hide amounts on; summary PDF | no figure visible anywhere | No digits leaked on any route; PDF shows "AED ••••••"; salary file download is disabled while hidden | pass | none |
| A24 | HR | reports | Opened 28 reports and pressed every Download | PDF opens | All 28 give a PDF of plausible size; no CSV or Excel exists on most; "Download" beside "Download PDF" gives the same PDF (journal export gives a CSV) | polish | open (label which format) |
| A25 | HR | #/people/moves/new | Faisal Chaudhry (offer) and a hand-added joiner; out-of-band basic pay | validation, sign-off chain | 99,999 for grade 4 refused with the band; GM sign-off from Inbox row; both join on their start date | pass | none |
| A26 | HR | #/home, #/people/papers/letters, #/item/decision/ap-002 | Read "Waiting for a decision" and "To do" lists | only what waits on me | HR lists include items waiting on the line manager or the GM (leave for Rafiq, letters "Waiting for Khalid"); the item page says "nothing is waiting on you" | minor | open |
| A27 | GM | #/home vs #/home/tasks | Compare Home and Inbox | same count | GM Home shows "Waiting for a decision 2" while the Inbox holds 4 sign-offs (hiring request, budget change, two new employees); "All 7 priorities" against 2 + 6 | minor | open |
| A28 | Leaver (James Whitfield), HR | #/exitdoc, #/pay-run/settlements/emp-014 | HR issued the settlement document; James signed in, wrong name refused, right name signed; PDF; back as HR | gated, signed, cancellation unlocked | All correct; PDF reads well; total 191,702.27 matches the statement | pass | none |
| A29 | Leaver | #/pay-run | Open a page the seat may not use | clear message | Message is clear; the tab label shows the raw slug "pay-run"; the Me tab strip lists about 45 tabs | polish | open |
| A30 | HR | #/people/moves/leavers/emp-014 | Checklist vs bank statement | consistent | Checklist says "Final settlement paid: To do, due 29 Oct" while the bank statement matched the same payment on 29 Oct | minor | open |
| A31 | HR | #/time-off/overtime | Accept a claim | consistent word | Button "Accept", toast "The claim signed off." | polish | open |
| A32 | HR | iPhone 14, 9 routes | Home, pay run steps, people, profile, report, Other payment, leaver | no horizontal scroll | No horizontal scroll on any; sticky "Log arrival" bar covers content on every page for HR | polish | open |
| A33 | HR | Ink theme, 1440 | Home, sign-off page, profile | readable | Fine; Sunlit and OLED not opened | pass | partial |
| A34 | all | 309 routes from the All pages index (HR seat) | Visited every one | no blank, no console error, no sideways scroll | None found; six intelligence pages contain "not found" as normal wording | pass | none |

## Not covered (be straight about it)

Not walked: Arabic and RTL, Sunlit and OLED themes, Galaxy S22, webkit;
salary change request and its chain; letters desk (paper, QR page);
history drawer; shift swaps and attendance corrections; resignation,
withdrawal of a settlement document, termination routes; warnings
(settings, book, statement, letter); hiring requisition, offer and leave
salary in advance; CSV or Excel exports beyond the above; Setup areas
beyond the route crawl; pins and rail fold; the Finance-seat middle step
beyond Other payments. The route crawl (A34) only proves each page opens.
