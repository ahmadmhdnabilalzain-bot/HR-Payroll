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
