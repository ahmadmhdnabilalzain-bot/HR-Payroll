STATUS: COMPLETE

# Employee walk, second pass: MubinFlow (Zarqan Demo Bank), branch claude/v2-walkfix-b

Seat: ordinary employee, **Jose Reyes** (Payments officer, grade 3, no extra seat). Earlier report: `claude/walk-employee`, `docs/walk/employee/REPORT.md` (F1 to F19). The same ten tasks were walked again, each from a fresh browser session signed in as Jose Reyes, starting at Home. Desktop 1440 × 900 and phone 390 × 844 (touch), English for all ten tasks; Arabic for tasks 1, 2 and 4 at both sizes. Data is fictional. Every step is in `shots/` (68 JPEGs, quality 70, 1x). The screens behind each judgement were viewed; a few points were judged from page text and are marked "text".

Method: Playwright and headless Chromium against the built app served on port 4173 (`apps/web`, `e2e-shard.mjs serve`). Walk scripts were kept outside the repository. The headless browser has **no camera**, which matters for task 5 (see F1 and N1).

Taps are counted from Home. Filling a field counts as one tap. Switching to Arabic is a setup step, not counted. Taps include the extra checks where the walk went on past the task's end (noted in the table).

## 1. The ten tasks

| Task | Taps, desktop | Taps, phone | Finished (desktop EN / phone EN) | Arabic (desktop / phone) | Note |
|---|---|---|---|---|---|
| 01 Open Home and see what needs doing | 0 | 0 | yes / yes | yes / yes | To-do list still below the fold, desktop at 2466 px, phone at 2633 px (F3). |
| 02 Open the latest payslip | 1 | 1 | yes / yes | yes / yes | One tap from Open payslip. |
| 03 Check leave balance | 1 | 1 | yes / yes | not in scope | Reached through "Operations" (F4). 22½ days on Home and on the Time off page. |
| 04 Ask for two days annual leave | 2 (walk went on to check Time off and Requests: 4) | 2 (4) | yes / yes | yes / yes | Sheet still opens with 16–17 Nov filled in (F5). Request lands as "Waiting for Arjun Menon". |
| 05 Clock in (clock out not tried) | 5 | 5 | yes / yes | not in scope | No camera in the browser, so the photo path ends in a reason step (N1). Taps: Log arrival, Continue with the photo, Log arrival, reason, Confirm. With a camera the count may be lower; not tested. |
| 06 Expense claim, one line | 7 | 6 | yes / yes | not in scope | New claim is now at the top (F8 fixed). Route: All pages → Me → My expenses on desktop; More → My expenses on phone. |
| 07 Change phone number | 7 | 6 | yes / yes | not in scope | The duplicate warning now appears and offers Replace it (F10 fixed). Walk pressed Replace it; the old request became Withdrawn. |
| 08 Find a colleague and see how to contact them | 3 | 3 | partly: contact is a chat only | not in scope | Top search hit is still the demo switch that changes the signed-in person (F2). The Message route opens a chat with no phone or email (F12). |
| 09 Open and read a notice | 2 | 2 | yes / yes | not in scope | The notice title now opens the notice (F13 fixed). |
| 10 Request a salary certificate | 4 | 4 | yes / yes | not in scope | Purpose still preset to "Personal loan" and printed on the letter (F14). |

Arabic runs for tasks 1, 2 and 4 were walked at both sizes, as the brief asked. Nothing shows a raw key or a blank page in any run.

## 2. Earlier findings: status

Status: FIXED, PARTLY or STILL THERE, each with evidence.

### F1 · P1 · Clock-in consent sheet showed counsel notes to the employee: FIXED
The sheet now says "Before you log attendance", gives the photo choice as two short options, and ends with "How this is used". The text is 339 characters and has no counsel questions. Seen in `05-desktop-en-clock-dialog.jpg` and `05-phone-en-clock-dialog.jpg`, and in the walk's recorded sheet text.

### F2 · P1 · Searching a colleague puts the demo "switch to" action first: STILL THERE
Typed "Arjun Menon": the first group is "Do", and the first hit is "Demo: switch to Arjun Menon, Team manager". "Message Arjun Menon" sits under "People" below it. Seen in `08-desktop-en-search-typed.jpg` and the recorded results text. (The switch was not tapped in this pass.)

### F3 · P2 · Home does not say what needs doing today: STILL THERE
The to-do list ("Sign 3 documents", "Send your residence visa papers to HR") starts at 2466 px on desktop (viewport 900) and 2633 px on phone (viewport 844). The clock-in button is at 1010 px desktop and 1133 px phone. Seen in `01-desktop-en-home.jpg`. The to-do position was measured in the walk.

### F4 · P2 · Leave is under the "Operations" label: STILL THERE
The side nav and the phone bottom bar still say "Operations"; the page it opens is "Time off". Seen in `03-desktop-en-balance.jpg` and `03-phone-en-balance.jpg`.

### F5 · P2 · Leave request arrives with two dates already chosen: STILL THERE
The sheet opens with Annual leave, First day 11/16/2026 and Last day 11/17/2026 already set, and the calendar shows 16 and 17 selected. Seen in `04-desktop-en-sheet-open.jpg`. Send request submits them as they are.

### F6 · P2 · Clock-in reads like a policy page before one tap: PARTLY
The text is much shorter (339 characters, against nine paragraphs before) and the photo choice is now two plain buttons. But the flow still needs an extra reason step when there is no camera (N1). Seen in `05-desktop-en-clock-dialog.jpg`.

### F7 · P2 · The "Me" nav item opens the organisation chart: STILL THERE
Clicking the side-nav "Me" opens `#/people/team/org/emp-017`, the organisation chart, not the personal pages. The personal list stays in the drawer. Judged from the walk's route and page text.

### F8 · P2 · The expenses page opens with a document reader, not the claim: FIXED
"New claim" is the first button in the list header, and the page opens on "Nothing here yet ... Use New claim when you pay for something". The receipt reader is now a "Start from a receipt" button at the bottom left. Seen in `06-desktop-en-expenses-page.jpg`.

### F9 · P2 · Phone "More" opens a 73-page list: PARTLY
The drawer still opens on a 73-page list with a filter box, and "Company grades" is still first. "Change my details" (row 8) and "My expenses" (row 11) now sit inside the first screen at 390 × 844. Seen in the phone drawer probe (not saved to `shots/`; the walk's phone route is "More > My expenses").

### F10 · P2 · A second mobile-number request is added with no warning: FIXED
With a mobile change already waiting (sent 26 October), the sheet shows "A change to your mobile number is already waiting with HR, sent 26 October." with Replace it and Cancel. Replace it withdraws the old request and leaves one Waiting request for +971 50 123 4567. Seen in `07-desktop-en-duplicate-warning.jpg` and `07-desktop-en-sent.jpg`.

### F11 · P2 · The hint under "The new value" talks about dependants for every choice: FIXED
With "What should change" set to Mobile number, the hint reads "The number in international form, for example +971 5x xxx xxxx." Seen in `07-desktop-en-item-chosen.jpg` (text).

### F12 · P2 · No phone or email for a colleague on any route: STILL THERE
The Message route opens the chat with Arjun (no phone or email on the page). The organisation chart card for Arjun shows role, reports-to and grade, with no contact details. Seen in `08-desktop-en-message.jpg` and the organisation chart text.

### F13 · P2 · The notice title opens My payslips instead of the notice: FIXED
The title link goes to `#/home/notices/notice-001`, and the heading is "October salary date and cut-off". Seen in `09-desktop-en-notice.jpg`.

### F14 · P2 · Salary certificate starts on "Personal loan": STILL THERE
"What it is for" shows Personal loan before anything is chosen, and the letter reads "Purpose: personal loan". Seen in `10-desktop-en-letter-form.jpg`.

### F15 · P2 · The Arabic Home keeps many English labels and statuses: PARTLY
Translated now: the card labels (تسجيل الحضور, طلب إجازة, قسيمة الراتب, الخطابات, المستندات), the to-do heading, and the net-pay and leave headings. Still English: the tab title ("Pay run for October: in preparation"), the item titles ("Head office day", "Weekly team stand-up", "Annual home-leave ticket", "Mobile number", "Emergency contact", "Send your residence visa papers to HR", "October salary date and cut-off", "Annual review 2026 is open") and "AED" in places. The Arabic leave sheet is translated. Seen in `01-desktop-ar-home.jpg`; the list of English words is from the walk's text.

### F16 · P3 · Dates in the leave sheet use US order: STILL THERE
The First and Last day fields show 11/16/2026 and 11/17/2026 in English. Seen in `04-desktop-en-sheet-open.jpg`.

### F17 · P3 · Demo-only labels are visible to the employee: PARTLY
"Demo controls (demo only)" still sits under Log attendance on Home, and "Fictional demo data. Rules as we read them." is in every footer. The "Demo reader" line is no longer on the expenses page, which now shows "Start from a receipt". Seen in `01-desktop-en-home.jpg` and `06-desktop-en-expenses-page.jpg`.

### F18 · P3 · Desktop top bar and nav icons are under 44 px: STILL THERE
Notifications, Messages, Display and language, Hide amounts and All pages icons are 32–34 px high on desktop. Phone controls are all 44 px or more. Measured on every desktop screen.

### F19 · P3 · Browser tab title is cut off: STILL THERE
The tab reads "Pay run for October: in prepar…" on Home. Seen in `01-desktop-en-home.jpg`.

## 3. New findings

### N1 · P2 · Clock-in asks for "why below", but nothing is below
After "Continue with the photo", with no camera, the sheet says "No camera was found. You can still log attendance: choose why below." Below it there is only a Log arrival button. Tapping that shows "No photo or place: add a reason", a "Choose a reason" select and "Confirm: log arrival". The instruction points to a control that is not on screen yet, and the clock-in takes two more taps. Seen in `05-desktop-en-after-photo-choice.jpg` and `05-desktop-en-reason-open.jpg`. This was the path in this headless browser, so a real device with a camera may not reach it.

### N2 · P3 · Leave balance drops at once, with no "pending"
After the request is sent, Home and Time off both show 20½ days left (before: 22½), while the Requests list says "Waiting for Arjun Menon". The balance is not labelled as reduced by a pending request. Judged from page text (`04-desktop-en-time-off-after.jpg`, `04-desktop-en-requests-after.jpg`). The two places agree with each other.

### N3 · P3 · Phone clock bar covers the bottom of My attendance
On My attendance and My time card, the phone Log arrival bar sits above the bottom bar and covers the last calendar rows. Seen in a probe screenshot, not in `shots/`.

### N4 · P3 · Code comment and behaviour disagree (developer note)
`apps/web/src/clock/phoneBar.ts` says the phone clock "stays off" Me > Clock, because those pages carry the full card. The code returns true for `attendance` and `timecard` for every role. The walk saw the bar on those pages (N3). Either the comment or the rule is out of date. For the employee, Home correctly shows no bar.

### N5 · P3 · Chat text is cut off on the Messages page
On the chat page with Arjun, four message lines are wider than their box (for example "That copy is clear, thank you. We have started the renewal;" at 494 px in a 231 px box). Measured in `08-desktop-en-message.jpg`.

## 4. What was good

- The clock-in sheet is short and plain, and the duplicate mobile-change warning gives a real choice (Replace it, Cancel).
- The notice title now opens the notice, and the expenses page leads with New claim.
- The Arabic leave sheet and Arabic Home headings are translated and mirrored correctly.

## 5. Measurements

Measured on every screen in every run.

- Sideways scroll (`scrollWidth > clientWidth`): **none** in any run, desktop or phone, English or Arabic.
- Text under 12 px (computed font size): **none** in any run.
- Controls under 44 × 44 px:
  - Desktop, English: 15–30 per screen. Repeated on every screen: Notifications, Messages, Display and language, Hide amounts, the language switch, the signed-in name, All pages in Pay/Operations/Requests/Me (32–34 px). Also "Pay run for October" (240 × 44 but the tab title is 32 px high) and the tab title.
  - Desktop, Arabic: 15–20 per screen, the same controls with Arabic labels.
  - Phone, English and Arabic: 0 on most screens; 1–2 on the clock sheet and Me > Clock (the on/off checkbox at 13 × 13, the Pause button at 63 × 36) and 1 on the chat (Send at 40 × 40).
- Cut-off text (`overflow` hidden or ellipsis with `scrollWidth > clientWidth`): Home tab title on desktop (1 per screen); the chat messages on the Messages page (4) (N5).
- English words left on Arabic screens (from the walk's text): Home lists 60 distinct Latin words, mainly item titles and the tab title (F15). The payslip has 7 (names, the ZB- employee code, AED, PDF), which is expected for a payslip.
- Raw internal keys, "undefined", "NaN", "null" or "[object": **none** found in any run.
- The hidden heading "The demo could not start" is present in the DOM on several screens but not visible; it was not counted.

## 6. Files

- `shots/`: 68 JPEGs (quality 70, 1x), named `<task>-<size>-<lang>-<step>.jpg`. Each is under 150 KB (largest about 87 KB).
- Report branch: `claude/walk-employee-2`.
