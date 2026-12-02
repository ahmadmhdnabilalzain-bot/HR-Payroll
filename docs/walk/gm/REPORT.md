STATUS: COMPLETE

# GM usability walk: MubinFlow, claude/v2-integration (checkout 0e121ca), branch claude/walk-gm

All ten tasks were walked as the General manager (Khalid Al Nuaimi), each from a fresh browser session starting at Home, on desktop (1440 x 900) and phone (390 x 844) in English. Tasks 1, 2 and 5 were also walked in Arabic on both sizes. Two tasks did not finish as the GM would want: task 2 (the pay run cannot be signed; the walk confirms exactly what blocks it) and task 8 (the expiring-documents page is blank). Task 6 had no case waiting for the GM in the seed data, so a case was created as HR and then decided as the GM (see method).

## Scope and method

- **Seat:** General manager, signed in the way the e2e helpers do: `localStorage` `signedIn = gm`, `opening = seen`, `prefs = { lang, theme: "light" }`. Set with an init script in each fresh browser context.
- **Served:** `node scripts/e2e-shard.mjs serve` from `apps/web`, http://localhost:4173. `pnpm install --frozen-lockfile` passed. Walk scripts are in `/tmp/walk-gm` (not in the repository), with JSON run logs in `/tmp/walk-gm/out/`.
- **Demo clock:** the app treats 27 October 2026 as today; the real date here is 2 December 2026. Figures are quoted as the app shows them.
- **Taps:** every click counts once. Typing a command-bar query counts as one, and so does a field fill. A command-bar route is therefore 3 taps (open, type, pick). Scrolling is not counted. Dead taps on disabled buttons are counted.
- **Finished** means the task's last step succeeded, with no validation message left on screen.
- **Writes made during the walk** (each in its own browser session; the state did not carry into later fresh sessions, which I checked): a letter signed (Hessa Al Mheiri, salary certificate); the AML analyst hiring request signed off and, separately, declined with a reason; a "Mark done" probe on that same hiring task; a resignation for Lina Khoury, recorded by HR (Fatima Al Ketbi) in the same tab, then decided by the GM.
- **Task 6 set-up:** no resignation or end-of-service case waits for the GM in the seed data (the only exit is James Whitfield, "On record"). To walk the decision, HR recorded one in the same browser tab, then the tab's seat was switched to the GM (a `sessionStorage` flag read by the init script). The GM walk starts at Home after the switch. This is a constructed case, not a seed case.
- **Screenshots:** JPEG, quality 70, 1x, CSS pixels, in `docs/walk/gm/shots/`, named `<task>-<size>-<lang>-<step>.jpg`. 116 files, largest 96 KB, all under 150 KB. Shots from superseded runs were removed, so every name in this report exists.
- **Measured on every screen:** sideways scroll; controls under 44 x 44 px (interactive elements that are visible); text under 12 px; cut-off text (clipped elements, with boxes of at least 4 px); English-only text on Arabic screens (heuristic; it also catches names and some proper nouns); page errors (`pageerror` and `console.error`).
- **Judged from screenshots I looked at:** the Home decisions and letters cards; the tasks list after "Mark done"; the letters list after a sign-off; the expiring page on phone (and on desktop in an exploration capture); the pay approval page's sign-off step; the hiring decline drawer; the End employment list after the HR send. Everything else below is inferred from page text in the run logs, and each finding says which.
- **Not covered:** other seats; keyboard and screen-reader use; colour contrast; the Arabic text beyond tasks 1, 2 and 5; the documents report as a screenshot (its figures come from page text); the hiring cost breakdown behind its "How this is worked out" links.

## Task table

Taps are from Home (desktop / phone). "No" means the walk stopped at the point the GM could not finish, and the reason is given.

| # | Task | Desktop EN taps / done | Phone EN taps / done | Desktop AR | Phone AR |
|---|---|---|---|---|---|
| 1 | What needs my decision today | 6 / yes | 6 / yes | 6 / yes | 6 / yes |
| 2 | Sign off the pay run, or see what blocks it | 5 / no: blocked by two bank details and six checks not yet marked reviewed; the blocker and its owner (HR, Fatima Al Ketbi) are visible | 5 / no (same) | 5 / no (same) | 5 / no (same) |
| 3 | Why pay differs from last month | 1 / yes | 1 / yes | - | - |
| 4 | Sign a letter waiting for the GM | 3 / yes | 3 / yes | - | - |
| 5a | Hiring request: sign off | 3 / yes | 3 / yes | 3 / yes | 3 / yes |
| 5b | Hiring request: decline with reason | 6 / yes | 6 / yes | - | - |
| 6a | Exit case waiting for the GM (seed data) | 4 / no: none waits in the seed | 4 / no (same) | - | - |
| 6b | Exit case waiting for the GM (constructed, HR then GM) | 10 / yes (5 by HR, 5 by GM) | 10 / yes (5 by HR, 5 by GM) | - | - |
| 7 | Headcount, joiners, leavers, absent today | 5 / yes | 5 / yes | - | - |
| 8 | Expired or expiring documents and who is dealing | 4 / no: the page is blank; the list is on another tab, and the Compliance row goes elsewhere | 4 / no (same) | - | - |
| 9 | One person's record: pay, grade, manager, leave, performance | 5 / yes | 4 / yes | - | - |
| 10 | Hide amounts, then check no money is readable | 1 / yes | 2 / yes (account menu) | - | - |

Notes on the table:
- Task 1 route: All priorities (expands the rest of Home), the taxi decision, back to Home, All priorities, Letters to sign, then Inbox. The last two taps are the "Mark done" probe, not a decision.
- Task 4 route: All priorities, Letters to sign, Sign off on the first letter row. The letter is signed from the list, with a toast "Signed off. Undo".
- Task 5a route: Home link to the request, Sign off, Sign off in the drawer.
- Task 5b route: More actions, Decline, the reason box, Decline. With no reason it stops with "Say what should change, or why."
- Task 6b GM route: the command bar "Leavers", the End employment tab, Sign off on the row. It accepts in one tap, with no drawer, and shows "Accepted".
- Task 8 route: the Home "HR is handling" card, the command bar "Documents expiring", which lands on the blank page. The working route is the Compliance row "Documents expiring" (`#/reports/documents`), which lists the papers. I did not walk the report to completion.
- Task 10 phone: "Hide amounts" is not in the phone top bar. It is in the account menu, "Signed in as", then "Hide amounts".

## Ranked findings

Page addresses are the app's hash routes. Size is desktop or phone; language is EN or AR. "[shot]" means I saw it in a screenshot; "[text]" means it is inferred from the page text in the run logs.

### P1: blocks the task or misleads

1. **Home's "4 waiting for you" leaves out what the GM must decide.** On `#/` (desktop and phone, EN), the decisions card says 4. On the same Home, the "Letters to sign" card says "3 not yet issued", with "Waiting to sign 2" (Hessa's salary certificate and Sara Haddad's no-objection letter). That card is inside "All priorities and the rest of Home", which is collapsed by default. On phone, the card is not rendered until that section is expanded. After HR sent Lina Khoury's resignation to the GM, Home still said "4 waiting for you" and did not list it. The resignation reached the GM only through End employment (`#/people/moves/end`). Expected: one count of everything waiting for the GM, with the letters and exits on it. [shot: `t1-desktop-en-decisions.jpg`, `t6b-desktop-en-end.jpg`; the 4 count and the post-send count are [text]]

2. **"Mark done" on a decision clears it without the decision.** `#/home/tasks` (desktop, phone and Arabic). The task "Sign off the hiring request for AML analyst" has a "Mark done" action. Clicking it shows the toast "Marked done: Sign off the hiring request for AML analyst", with Undo. The task leaves the open list, Home drops from 4 waiting to 3, and the request itself (`#/people/hiring/requests/hreq-006`) still reads "Waiting for sign-off". Expected: a decision is made on the request, or the task is not a decision the GM can close. [shot: `t1-desktop-en-inbox-after-markdone.jpg`; the Home and request counts are [text]]

3. **The October pay run is described three ways, and the people count differs.** On `#/` the card says "29 ready, 2 need bank details" with AED 25,300 held out (Priya Nair). On `#/pay-run/approve` it says "Goes to the file, 30 people" and "Held back: 1 person has no valid payment account" (AED 25,300). On `#/pay-run/review` it says "People who cannot be paid in the file (2)": Juma Al Zaabi and Priya Nair, and it also lists Juma under "In the file". On `#/pay-run/fix` the file is "30 people" and Juma is under "Before sign-off". The total, AED 908,430.94, does not change, so the GM cannot tell whether Juma's pay is in the file or held. Expected: one status per person, the same on every page. [shot: `t2-desktop-en-approve-step.jpg` for "30 people" and "Held back 1 person" [shot]; the other three are [text]]

4. **The expiring-documents page is blank.** `#/people/papers/expiring` (desktop and phone, EN). The tab strip shows "Expiring" and "HR is handling: 27", then nothing. The same page's "Expiry list" tab has 113 papers (16 within 90 days). The Compliance row "Documents expiring" goes to `#/reports/documents`, which does list papers, but that report has no owner column (see finding 6). Expected: the GM sees the expired and expiring papers and who is dealing with each one. The HR walk (`claude/walk-hr`) listed documents at this route on another checkout, so the cause may be the data or a later change; I did not find which. [shot: `t8-phone-en-expiring.jpg`, `t8-desktop-en-expiring.jpg`]

### P2: slows daily use or misleads on a detail

5. **Headcount and attendance disagree.** Home's pay card says "29 at work today", and its team card says "29 of 30 at work". The attendance page (`#/time-off/today`, reached from "Open attendance today") says "29 of 30 in", with Present 27, Late 2, Absent 0, Not recorded 1. The People overview (`#/people/team/overview`) says "People working today: 30" and "30 active (1 left on 15 October)". Home's "People on payroll: 31" counts the leaver. Home's digest says "1 person is out, 0 on leave", which is not the attendance split of Absent 0 and Not recorded 1. Expected: one working-today number, and a headcount label that says whether it includes leavers. [shot: `t7-desktop-en-overview.jpg`, `t7-desktop-en-attendance.jpg`; the figures are [text]]

6. **Document counts differ, and the documents report does not say who deals with each paper.** Home's "Documents expiring, 30 days" is 9, and the Compliance row says "9 documents expire within 30 days". The documents report (`#/reports/documents`) has 8 rows "Within 30 days" and 4 "Expired". Its "Within 90 days" count is 6, while the Expiry list header says 16. Home says "HR is handling: 28"; the expiring page says 27. The report's subtitle says "Residence visas and Emirates IDs, soonest first", but its rows include passports, medical insurance and about 14 company-vehicle rows. Its columns are Employee, Document, Expires, Days left and Status, with no owner. Expected: one count per scope, a subtitle that matches the rows, and an owner. [text]

7. **The variance explanation does not add up to the net change it states.** `#/reports/variance` (desktop, EN). It says "Net pay changed by −AED 19,669.06. The causes ... add up to the change." The cause list adds to the gross change of −AED 14,719.06 exactly (I checked: −22,141.93 + 5,787.10 − 1,180.64 + 1,000 + 1,000 + 816.41). The loan deduction of −AED 4,950 is in neither the cause list nor the sentence. A GM reading it would expect the causes to reach −19,669.06. [text]

8. **The Home sign-off button is disabled, and tapping it does nothing.** `#/` (desktop and phone). "Sign off October pay" is `aria-disabled`. A tap gives no feedback. The reason is in the card text above it ("Sign-off waits for bank details for Priya Nair and Juma Al Zaabi"), so the reason is visible; the tap is the dead part. The approval page's "Sign off pay run" is also disabled after the review box is ticked, with the reason "Bank details still need fixing..." [shot: `t2-desktop-en-home-disabled.jpg`; the disabled state and reason are [text]]

9. **A letter is signed from the list in one tap, with no preview.** `#/people/papers/letters` (desktop and phone, EN). "Sign off" on Hessa Al Mheiri's salary certificate signs it at once. The row then reads "Signed", and a toast says "Signed off. Undo". The letter is not opened, and nothing asks the GM to confirm. Expected: open the letter, then sign. [shot: `t4-desktop-en-signed.jpg` (the toast and row) [shot]; no preview step is [text]]

10. **Decision cards carry no urgency.** Home's decisions card (`#/`) shows the item, the person, the date and a Decide button. The only urgency cue is the item's own text: the taxi claim says "Expected within 3 working days" and the hiring request says "Urgency: Normal" on its page. The GM cannot tell from the list what is late. [shot: `t1-desktop-en-decisions.jpg` [shot]]

11. **Crew overtime decision names the GM in the HR manager row.** `#/item/decision/pre-1`. The responsibility table reads "HR manager | Acts on it | Khalid Al Nuaimi, General manager", while the item says "This one is yours. HR is handling: 27." A GM cannot tell from this whether HR or the GM acts. [text]

12. **Hide amounts is not on the phone top bar.** On phone it is an icon with a desktop-only tool wrapper, zero size. It appears inside the account menu ("Signed in as ..."). The desktop top bar shows it. Expected: one control on both sizes, for a meeting room. Once found, it hides every money figure on the pages used (see the measurement list). [text; the phone route is confirmed by the run]

13. **Phone controls are small.** Every one of the 58 phone screens has controls under 44 x 44 px (up to 56 on one screen). The worst are "Go to Fix" (52 x 17), "Net pay to 31 people" (122 x 20), the month chart labels (18 to 23 x 28), and the tab strip items (32 px high). [measurement]

14. **Arabic decision screens show English where the GM must act.** On the Arabic hiring request the buttons are "Sign off" and "Ask for changes", and the sign-off drawer is in English. The Arabic Home item titles are English: "Joined, sick day unpaid", "Loan deduction", "Bank details missing", and "Sign off the hiring request for AML analyst". After sign-off the status reads "Open position" in English. On the Arabic approval page, names are mixed into Arabic sentences. [measurement; the buttons are [text]; `t5-sign-desktop-ar-hire.jpg` is in the shots but not viewed]

15. **Nav badges do not agree with the pages.** "Pay" shows 3 on Home and 7 on other pages (for example Documents expiring). "Inbox" shows 4 while the Tasks page lists 9 open items, of which two are decisions the GM has to make. [shot: Pay 3 in `t1-desktop-en-decisions.jpg`; Pay 7 on the expiring page is [text]]

### P3: polish

16. Cut-off text on Home: "18 documents expiring, 3 government cases, 7 anomaly checks" is clipped on desktop and phone; "1 person, payment account" and "Next: Rafiq Hossain, from 16 Nov" are clipped in the decisions card; on phone, "Payday for October is planned for 30 Oct 2026. Cha..." is clipped. [measurement]

17. The decline drawer says "Say what should change, or why." on a decline. That fits "Ask for changes", not "Decline". The Decline action is under "More actions", while Sign off and Ask for changes sit on the page. [shot: `t5-decline-desktop-en-decline-no-reason.jpg`]

18. Desktop person search needs "Open full record" after choosing the result (one extra tap). Phone opens the full record directly. [text]

19. The variance chart's note says "Axis starts at AED 920k", which makes the monthly change look larger than it is. [text]

## Measurement lists

Screens measured: 58 desktop and 58 phone (English and Arabic, all tasks run, 30 runs). Page errors: none on any run.

### Per size

| Measure | Desktop (58 screens) | Phone (58 screens) |
|---|---|---|
| Sideways scroll | none | none |
| Controls under 44 x 44 px | every screen (up to 71 on one) | every screen (up to 56 on one) |
| Text under 12 px | none | none |
| Cut-off text (screens with at least one) | 11 screens (at most 3 items on one) | 11 screens (at most 6 items on one) |

### Phone controls under 44 x 44 px (most frequent)

- Pay chart month labels, 18 to 23 x 28 px (Jun, Jul, Aug, Sep, Oct).
- "Go to Fix" 52 x 17; "Net pay to 31 people" 122 x 20; "planned pay date 30 Oct" 143 x 20; "29 ready 2 need bank details" 292 x 20.
- Tab strip items on the Leaver pages, 68 to 125 x 32 ("Probation", "Joiners", "Leavers", "End employment" and others).
- "Pay run" 44 x 24. The header search and icons, and an unlabelled control at 78 x 19.

### Cut-off text samples

- Home (desktop and phone): "18 documents expiring, 3 government cases, 7 anoma..." (clipped at 235 px desktop, 145 px phone).
- Home decisions (desktop): "1 person, payment account"; "Next: Rafiq Hossain, from 16 Nov" and "Then Rafiq Hossain, 15 Oct" (clipped at 208 px).
- Home (phone): "Payday for October is planned for 30 Oct 2026. Cha..." (clipped in the Arabic decisions card as well).
- People list (phone): names such as "Hamdan Al Dhaheri" and "Saeed Al Mazrouei" clipped in their cards.

### English on Arabic screens (heuristic, sampled)

- Home (Arabic): "Joined, sick day unpaid", "Loan deduction", "Loan deduction capped", "Bank details missing", "Bank account number has a typo", "Overtime above the daily limit", "Expense claim", "Waiting for a decision".
- Tasks and approval (Arabic): "Sign off the hiring request for AML analyst", "Sign off a budget change for Relationship manager", eight "Review ... self-assessment" titles, "Final settlement needs notice pay", "Residence visa expires soon", "Emirates ID expires soon".
- Hiring request (Arabic): "Sign off", "Ask for changes", "Waiting for sign-off", "Open position" after sign-off, "Line manager", "Overview".
- Letters (Arabic): "Senior specialist", "Salary certificate", "Tenancy contract", "For signature", "Officer", "No-objection letter", "Travel visa application", "Experience letter", "End of service".
- Approval (Arabic): "Juma Al Zaabi's IBAN does not add up: one digit is probably ...", "Residence visa expires soon", "Emirates ID expires soon", "Final settlement needs notice pay".

### Page errors

None on any of the 30 runs.

## Anything surprisingly good

The variance causes reconcile to the gross change to the cent (−AED 14,719.06), and "Hide amounts" removes every money figure I checked on Home, approval, variance, hiring and the person record, on both sizes.

Other things that worked: the hiring decline will not submit without a reason; the hiring sign-off shows "Open position" with Undo; a resignation sent by HR arrives on the GM's End employment list as "Waiting for Khalid Al Nuaimi", with Sign off, Decline and Withdraw.
