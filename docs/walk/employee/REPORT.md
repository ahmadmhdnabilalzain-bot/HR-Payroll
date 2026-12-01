STATUS: COMPLETE

# Employee walk: MubinFlow (Zarqan Demo Bank), branch claude/v2-integration

Seat: ordinary employee, **Jose Reyes** (Payments officer, grade 3; no extra seat). Ten daily tasks from Home, each run in a fresh browser session signed in as that person. Desktop 1280 × 800 and phone 390 × 844 (touch, device scale 1), English for all ten; Arabic for tasks 1, 2 and 4 at both sizes. Data is fictional. Every walk step is in `shots/`. The screens behind each finding were viewed before judging; the other steps were judged from their measurements and their recorded text. The walk script was kept outside the repository, as the brief asked.

Taps are counted from Home. Filling a field counts as one tap. Switching to Arabic is a setup step, not counted.

## 1. The ten tasks

| Task | Taps, desktop | Taps, phone | Finished (desktop EN / phone EN) | Arabic (desktop / phone) | Note |
|---|---|---|---|---|---|
| 01 Open Home and see what needs doing | 0 | 0 | yes | yes / yes | Home answers net pay and leave, but the to-do list is below the first screen (F3). |
| 02 Open the latest payslip | 1 | 1 | yes | yes / yes | One tap from the Pay button or the Home card. |
| 03 Check leave balance | 1 (0 on Home) | 1 | yes | not in Arabic scope | Home shows 22½ days already. The page is reached through "Operations" (F4). |
| 04 Ask for two days annual leave | 2 | 2 | yes, submitted | yes / yes | The sheet opens with 16–17 Nov already filled in (F5). |
| 05 Clock in (clock out not tried) | 2 | 2 | yes (in only) | not in Arabic scope | A consent sheet with a long text sits between the tap and the clock-in (F1, F6). |
| 06 Expense claim, one line | 7 | 6 | yes | not in Arabic scope | The route is All pages → Me → My expenses on desktop; More → My expenses on phone (F7–F9). |
| 07 Change phone number | 6 | 5 | yes, sent | not in Arabic scope | Sent as a second request while the first is still waiting (F10). |
| 08 Find a colleague and see how to contact them | 2 (search → Message) | 2 | partly: contact is only a chat | not in Arabic scope | Top search hit is a demo switch that changes the signed-in person (F2). Org-chart route: 2 taps, no contact details (F12). |
| 09 Open and read a notice | 2 | 2 | text read on list at 1 tap; the title link is a dead end | not in Arabic scope | The title link opens My payslips, not the notice (F13). |
| 10 Request a salary certificate | 4 | 4 | yes, sent | not in Arabic scope | Letters → Salary certificate → tick the read box → Send. Purpose is pre-set to "Personal loan" (F14). |

Clock-out was not tried. The Arabic runs cover tasks 1, 2 and 4 only, as the brief asked.

## 2. Ranked findings

P1 blocks the task or misleads. P2 slows daily use. P3 is polish.

### F1 · P1 · Clock-in consent sheet shows "Provisional wording. Not reviewed by counsel" to the employee

- **Page:** #/home, "Log arrival" sheet ("Before you log attendance")
- **Size and language:** desktop and phone; English
- **What happens:** Above the two buttons, a box reads "Provisional wording. Not reviewed by counsel. Questions for counsel: Is an attendance photo biometric or sensitive personal data? Does consent hold when the employer requires the photo? Which retention period fits the purpose?"
- **What the person expects:** Approved, final consent text. A person clocking in should not see counsel questions, so they cannot tell whether the consent they give is binding.
- **Screenshots:** `05-time-card-desktop-en-clock-dialog.jpg`, `05-time-card-phone-en-clock-dialog.jpg`

### F2 · P1 · Searching a colleague's name puts a demo "switch to" action first; using it changes who is signed in

- **Page:** #/home, command bar ("Ask, search or run a command"), typed "Arjun Menon"
- **Size and language:** desktop (reproduced) and phone (first hit seen); English
- **What happens:** The first hit is under "Do": "Demo: switch to Arjun Menon, Team manager". Pressing Enter on it (reproduced) signs the employee in as Arjun Menon; the top bar then reads "Signed in as Arjun Menon" and Home becomes his team view ("One leave request waits for you."). The "Message Arjun Menon" result sits under "People" below it. I did not tap the switch on phone.
- **What the person expects:** The colleague as a person (People group first), with a way to contact them. A real employee should not see a control that changes their identity.
- **Screenshots:** `08-colleague-desktop-en-search-typed.jpg`, `08-colleague-phone-en-search-typed.jpg`
- **Note:** The post-switch screen is not in the shot set: it came from an earlier run and a follow-up check, not from the final walk.

### F3 · P2 · Home does not say what needs doing today

- **Page:** #/home
- **Size and language:** desktop and phone; English
- **What happens:** The headline is "Pay run for October: in preparation." followed by net pay and leave. The to-dos ("Sign 3 documents", "Send your residence visa papers to HR", due 1 Nov) sit below the first screen on desktop and below the fold on phone; on phone the clock-in is below the fold too.
- **What the person expects:** A short "To do today" block near the top, with the clock-in and anything due.
- **Screenshots:** `01-home-desktop-en-home.jpg`, `01-home-phone-en-home.jpg`

### F4 · P2 · Leave is under the "Operations" label

- **Page:** #/time-off (side nav "Operations 3"; phone bottom bar "Operations")
- **Size and language:** desktop and phone; English
- **What happens:** The nav item for leave and time off is called "Operations", with a count of 3 that is not explained. The page is "Time off" with the annual leave balance.
- **What the person expects:** A "Leave" or "Time off" label on the nav item a staff member would look for.
- **Screenshots:** `03-leave-balance-desktop-en-balance.jpg`, `03-leave-balance-phone-en-balance.jpg`

### F5 · P2 · Leave request arrives with two dates already chosen

- **Page:** #/home, "Request leave" sheet
- **Size and language:** desktop and phone; English (Arabic on the same sheet)
- **What happens:** The sheet opens with Type "Annual leave", First day 11/16/2026 and Last day 11/17/2026 already set. "Send request" submits those dates as they are.
- **What the person expects:** Dates the employee picks, or empty fields. A quick tap on Send should not submit dates the employee did not choose.
- **Screenshots:** `04-leave-request-desktop-en-sheet-open.jpg`, `04-leave-request-desktop-en-submitted.jpg`

### F6 · P2 · Clock-in reads like a policy page before one tap

- **Page:** #/home, "Log arrival" sheet
- **Size and language:** desktop and phone; English
- **What happens:** Nine paragraphs of text (camera photo, location read once, 90-day deletion, manager view) sit above two buttons: "Agree and continue" and "Continue without the photo". Logging arrival takes two taps. After it, a "Time tracking is on" bar appears at the top with Pause.
- **What the person expects:** A short, plain confirmation. The photo choice shown as a yes or no, with the detail behind a link.
- **Screenshots:** `05-time-card-desktop-en-clock-dialog.jpg`, `05-time-card-desktop-en-clocked-in.jpg`, `08-colleague-desktop-en-search-typed.jpg (shows the Time tracking bar)`

### F7 · P2 · The "Me" nav item opens the organisation chart; personal pages are three taps down

- **Page:** Side nav "Me" → #/people/team/org/emp-017. Expenses: All pages → Me → #/me/expenses. Details: All pages → Me → #/me/change-details
- **Size and language:** desktop; English
- **What happens:** "Me 5" opens the organisation chart, not a personal page. The list of personal pages (My expenses, Change my details, letters) is only in the All pages drawer, behind a Me tab.
- **What the person expects:** A "Me" page that lists the employee's own tasks, or the personal items on the side nav.
- **Screenshots:** `08b-colleague-orgchart-desktop-en-orgchart.jpg`, `06-expense-desktop-en-drawer.jpg`

### F8 · P2 · The expenses page opens with a document reader, not the claim

- **Page:** #/me/expenses
- **Size and language:** desktop and phone; English
- **What happens:** The top of the page is "Drop a document" with Choose a file, Take a photo, "Try a sample" and a sample list, and a line "Demo reader: reads the sample documents…". "New claim" is lower in the list header. A person who only wants to claim a taxi fare meets an OCR tool first.
- **What the person expects:** "New claim" at the top; the reader offered as an option when a receipt is held.
- **Screenshots:** `06-expense-desktop-en-claim-form.jpg`, `06-expense-phone-en-claim-form.jpg`

### F9 · P2 · Phone "More" opens a 73-page list for personal tasks

- **Page:** Bottom bar "More" → drawer titled "Me" ("73 pages, 11 waiting")
- **Size and language:** phone; English
- **What happens:** The drawer opens on a long list. My expenses and Change my details are rows 8 to 11, below a filter box. The first screen of the drawer does not show them without a scroll.
- **What the person expects:** The few items a staff member uses most near the top, or a search that finds "expense" in one step.
- **Screenshots:** `06-expense-phone-en-drawer.jpg`

### F10 · P2 · A second mobile-number request is added with no warning

- **Page:** #/me/change-details, "Ask for a change"
- **Size and language:** desktop; English
- **What happens:** A mobile change for +971 55 555 0163 was already waiting (26 Oct). The new request for +971 50 123 4567 is added beside it (27 Oct); both now show "Waiting". The toast says "Change sent to HR."
- **What the person expects:** A notice that a change is already waiting, and whether the new one replaces it.
- **Screenshots:** `07-change-phone-desktop-en-sent.jpg`

### F11 · P2 · The hint under "The new value" talks about dependants for every choice

- **Page:** #/me/change-details, "Ask for a change" sheet
- **Size and language:** desktop and phone; English
- **What happens:** With "What should change" set to Mobile number, the hint under "The new value" reads "For a dependant: the name and the relationship."
- **What the person expects:** A hint for the chosen item (for a mobile number: the number in international form).
- **Screenshots:** `07-change-phone-desktop-en-ask-open.jpg`

### F12 · P2 · No phone or email for a colleague on any route I tried

- **Page:** Command bar "Message Arjun Menon" → #/messages/to/emp-016; organisation chart card for Arjun Menon
- **Size and language:** desktop and phone; English
- **What happens:** "Message" opens the chat thread with Arjun (history and a message box). The org-chart card shows the role description, "Reports to", grade, department and "Held by", with no phone or email.
- **What the person expects:** The colleague's work email and desk phone, or at least the way to reach them, on their profile.
- **Screenshots:** `08-colleague-phone-en-colleague.jpg`, `08b-colleague-orgchart-desktop-en-role-card.jpg`

### F13 · P2 · The notice title opens My payslips instead of the notice

- **Page:** #/home/notices → "October salary date and cut-off" → #/me/payslips
- **Size and language:** desktop and phone; English
- **What happens:** The notice text ("Payday for October is planned for 30 Oct 2026…") is printed on the All notices list. Tapping its title opens the payslip list.
- **What the person expects:** The notice itself, with its title as the heading.
- **Screenshots:** `09-notice-desktop-en-list.jpg`, `09-notice-desktop-en-notice.jpg`

### F14 · P2 · Salary certificate starts on "Personal loan"

- **Page:** #/me/ask/new/tpl-salary-certificate
- **Size and language:** desktop and phone; English
- **What happens:** "What it is for" is preset to Personal loan, and the letter preview reads "Purpose: personal loan". Sending without looking changes what the bank reads.
- **What the person expects:** The purpose left empty until chosen, or a purpose that matches the request.
- **Screenshots:** `10-letter-desktop-en-letter-form.jpg`

### F15 · P2 · The Arabic Home keeps many English labels and statuses

- **Page:** #/home in Arabic
- **Size and language:** desktop and phone; Arabic
- **What happens:** Still in English: the "Log arrival" card, "Your shift today: Head office day, 08:00 to 17:00", "Weekly team stand-up", "One-to-one: Arjun and Jose", "Annual home-leave ticket", "What is the overtime line on my payslip?", "Mobile number · Change of details · Waiting", "Emergency contact", "Record updated", "Overtime days for September", "Send your residence visa papers to HR", "October salary date and cut-off", "Annual review 2026 is open", "Ask a question about your records".
- **What the person expects:** Arabic for the labels, statuses and item titles, as the heading and the nav already are.
- **Screenshots:** `01-home-desktop-ar-home.jpg`, `01-home-phone-ar-home.jpg`

### F16 · P3 · Dates in the leave sheet use US order (mm/dd/yyyy)

- **Page:** #/home, "طلب إجازة" sheet
- **Size and language:** desktop; Arabic (and English)
- **What happens:** The First day and Last day fields show 11/16/2026 and 11/17/2026.
- **What the person expects:** The UAE order, dd/mm/yyyy, or a date picker that follows the language.
- **Screenshots:** `04-leave-request-desktop-ar-sheet-open.jpg`

### F17 · P3 · Demo-only labels are visible to the employee

- **Page:** #/home ("Demo controls" under Log attendance); #/me/expenses ("Demo reader", "Try a sample"); footers on every page
- **Size and language:** desktop and phone; English
- **What happens:** "Demo controls", "Demo reader: reads the sample documents and text PDFs; the live product uses a document-AI service.", and "Fictional demo data. Rules as we read them." appear in the staff view.
- **What the person expects:** None of these in the staff view of a bank build (they belong to the demo, not to the employee).
- **Screenshots:** `05-time-card-desktop-en-clock-dialog.jpg`, `06-expense-desktop-en-claim-form.jpg`

### F18 · P3 · Desktop top-bar and nav icons are under 44 px

- **Page:** #/home top bar and side nav
- **Size and language:** desktop; English
- **What happens:** Notifications, Messages, info, Display and language, and the All pages icons measure 32–34 px; "Hide amounts" is 123 × 34 px. On phone every control I measured was at least 44 × 44 px.
- **What the person expects:** At least 44 × 44 px on desktop too, as the phone already does.
- **Screenshots:** `01-home-desktop-en-home.jpg`

### F19 · P3 · Browser tab title is cut off

- **Page:** #/home tab strip
- **Size and language:** desktop; English
- **What happens:** The tab reads "Pay run for October: in prepar…" and the page name is cut.
- **What the person expects:** A shorter tab title, such as "Home".
- **Screenshots:** `01-home-desktop-en-home.jpg`

Surprising, one line each:
- Surprising and good: the Arabic layout mirrors correctly on desktop and phone (side nav on the right, bottom bar reversed, sheets from the start side, Monday at the right of the calendar).
- Surprising and good: every phone control I measured was at least 44 × 44 px, and the salary certificate gate (read, tick, send) is clear.

## 3. Measurements

Measured on every screen in the walk. A control counts when it is visible and on screen; screen-reader-only elements (under 3 px) are left out. Lists show the first 10 per screen, with the text and size.

Sideways scroll (`documentElement.scrollWidth > clientWidth`): **none** on any screen in any run.

Text under 12 px (computed font size): **none** on any screen in any run.

### 3.1 desktop EN

**01-home · home** (`01-home-desktop-en-home.jpg`, 52 KB, h1: ["Pay run for October: in preparation."], dir: ltr/en)

- Controls under 44 × 44 px: 15
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 1
  - "Pay run for October: in preparation." scroll 210 / client 193

**02-payslip · payslip** (`02-payslip-desktop-en-payslip.jpg`, 58 KB, h1: ["October 2026 payslip"], dir: ltr/en)

- Controls under 44 × 44 px: 21
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**03-leave-balance · balance** (`03-leave-balance-desktop-en-balance.jpg`, 58 KB, h1: ["Time off"], dir: ltr/en)

- Controls under 44 × 44 px: 19
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**04-leave-request · sheet-open** (`04-leave-request-desktop-en-sheet-open.jpg`, 70 KB, h1: ["Pay run for October: in preparation."], dir: ltr/en)

- Controls under 44 × 44 px: 15
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 1
  - "Pay run for October: in preparation." scroll 210 / client 193

**04-leave-request · submitted** (`04-leave-request-desktop-en-submitted.jpg`, 54 KB, h1: ["Pay run for October: in preparation."], dir: ltr/en)

- Controls under 44 × 44 px: 16
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 1
  - "Pay run for October: in preparation." scroll 210 / client 193

**05-time-card · clock-dialog** (`05-time-card-desktop-en-clock-dialog.jpg`, 88 KB, h1: [], dir: ltr/en)

- Controls under 44 × 44 px: 15
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**05-time-card · clocked-in** (`05-time-card-desktop-en-clocked-in.jpg`, 58 KB, h1: [], dir: ltr/en)

- Controls under 44 × 44 px: 16
  - "Pause" 63 × 36
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**06-expense · drawer** (`06-expense-desktop-en-drawer.jpg`, 41 KB, h1: ["Pay run for October: in preparation."], dir: ltr/en)

- Controls under 44 × 44 px: 24
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 1
  - "Pay run for October: in preparation." scroll 210 / client 193

**06-expense · claim-form** (`06-expense-desktop-en-claim-form.jpg`, 71 KB, h1: ["My expenses"], dir: ltr/en)

- Controls under 44 × 44 px: 23
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**06-expense · claim-filled** (`06-expense-desktop-en-claim-filled.jpg`, 73 KB, h1: ["My expenses"], dir: ltr/en)

- Controls under 44 × 44 px: 23
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**06-expense · claim-sent** (`06-expense-desktop-en-claim-sent.jpg`, 67 KB, h1: ["My expenses"], dir: ltr/en)

- Controls under 44 × 44 px: 23
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 1
  - "" scroll 16 / client 12

**07-change-phone · form** (`07-change-phone-desktop-en-form.jpg`, 54 KB, h1: ["Change my details"], dir: ltr/en)

- Controls under 44 × 44 px: 22
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**07-change-phone · ask-open** (`07-change-phone-desktop-en-ask-open.jpg`, 51 KB, h1: ["Change my details"], dir: ltr/en)

- Controls under 44 × 44 px: 22
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**07-change-phone · filled** (`07-change-phone-desktop-en-filled.jpg`, 53 KB, h1: ["Change my details"], dir: ltr/en)

- Controls under 44 × 44 px: 22
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**07-change-phone · sent** (`07-change-phone-desktop-en-sent.jpg`, 60 KB, h1: ["Change my details"], dir: ltr/en)

- Controls under 44 × 44 px: 22
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**08-colleague · search-typed** (`08-colleague-desktop-en-search-typed.jpg`, 53 KB, h1: ["Pay run for October: in preparation."], dir: ltr/en)

- Controls under 44 × 44 px: 17
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 1
  - "Pay run for October: in preparation." scroll 210 / client 193

**08-colleague · colleague** (`08-colleague-desktop-en-colleague.jpg`, 69 KB, h1: ["Messages"], dir: ltr/en)

- Controls under 44 × 44 px: 25
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 4
  - "Fatima: Poll: Year-end gathering: which evening suits you be" scroll 366 / client 227
  - "You: Found it, all clear. I will send the swap request this " scroll 386 / client 257
  - "That copy is clear, thank you. We have started the renewal; " scroll 494 / client 231
  - "Arjun: Reminder: the payments desk opens at 08:00 sharp this" scroll 402 / client 227

**09-notice · list** (`09-notice-desktop-en-list.jpg`, 73 KB, h1: ["Notices"], dir: ltr/en)

- Controls under 44 × 44 px: 20
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**09-notice · notice** (`09-notice-desktop-en-notice.jpg`, 53 KB, h1: ["My payslips"], dir: ltr/en)

- Controls under 44 × 44 px: 30
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**10-letter · letter-form** (`10-letter-desktop-en-letter-form.jpg`, 71 KB, h1: ["Salary certificate"], dir: ltr/en)

- Controls under 44 × 44 px: 15
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**10-letter · letter-sent** (`10-letter-desktop-en-letter-sent.jpg`, 68 KB, h1: ["Salary certificate"], dir: ltr/en)

- Controls under 44 × 44 px: 15
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**08b-colleague-orgchart · orgchart** (`08b-colleague-orgchart-desktop-en-orgchart.jpg`, 57 KB, h1: [], dir: ltr/en)

- Controls under 44 × 44 px: 14
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**08b-colleague-orgchart · role-card** (`08b-colleague-orgchart-desktop-en-role-card.jpg`, 63 KB, h1: ["Organisation chart"], dir: ltr/en)

- Controls under 44 × 44 px: 26
  - "(no text)" 184 × 26
  - "Ask, search or run a command Search people and actions ⌘K" 519 × 40
  - "Notifications, 11 unread" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "العربية Arabic text is checked by an automated method and ha" 53 × 34
  - "Display and language" 34 × 34
  - "Hide amounts" 123 × 34
  - "JR Signed in as Jose Reyes , Employee" 143 × 34
  - "All pages in Pay" 32 × 32
  - "All pages in Operations" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

### 3.2 phone EN

**01-home · home** (`01-home-phone-en-home.jpg`, 28 KB, h1: ["Pay run for October: in preparation."], dir: ltr/en)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**02-payslip · payslip** (`02-payslip-phone-en-payslip.jpg`, 32 KB, h1: ["October 2026 payslip"], dir: ltr/en)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**03-leave-balance · balance** (`03-leave-balance-phone-en-balance.jpg`, 25 KB, h1: ["Operations"], dir: ltr/en)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**04-leave-request · sheet-open** (`04-leave-request-phone-en-sheet-open.jpg`, 33 KB, h1: ["Pay run for October: in preparation."], dir: ltr/en)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**04-leave-request · submitted** (`04-leave-request-phone-en-submitted.jpg`, 29 KB, h1: ["Pay run for October: in preparation."], dir: ltr/en)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**05-time-card · clock-dialog** (`05-time-card-phone-en-clock-dialog.jpg`, 53 KB, h1: [], dir: ltr/en)

- Controls under 44 × 44 px: 1
  - "on" 13 × 13
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**05-time-card · clocked-in** (`05-time-card-phone-en-clocked-in.jpg`, 32 KB, h1: [], dir: ltr/en)

- Controls under 44 × 44 px: 2
  - "Pause" 63 × 36
  - "on" 13 × 13
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**06-expense · drawer** (`06-expense-phone-en-drawer.jpg`, 20 KB, h1: ["Pay run for October: in preparation."], dir: ltr/en)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**06-expense · claim-form** (`06-expense-phone-en-claim-form.jpg`, 29 KB, h1: ["My expenses"], dir: ltr/en)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**06-expense · claim-filled** (`06-expense-phone-en-claim-filled.jpg`, 31 KB, h1: ["My expenses"], dir: ltr/en)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**06-expense · claim-sent** (`06-expense-phone-en-claim-sent.jpg`, 42 KB, h1: ["My expenses"], dir: ltr/en)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 1
  - "" scroll 16 / client 7

**07-change-phone · form** (`07-change-phone-phone-en-form.jpg`, 32 KB, h1: ["Change my details"], dir: ltr/en)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**07-change-phone · ask-open** (`07-change-phone-phone-en-ask-open.jpg`, 17 KB, h1: ["Change my details"], dir: ltr/en)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**07-change-phone · filled** (`07-change-phone-phone-en-filled.jpg`, 19 KB, h1: ["Change my details"], dir: ltr/en)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**07-change-phone · sent** (`07-change-phone-phone-en-sent.jpg`, 34 KB, h1: ["Change my details"], dir: ltr/en)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**08-colleague · search-typed** (`08-colleague-phone-en-search-typed.jpg`, 14 KB, h1: ["Pay run for October: in preparation."], dir: ltr/en)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**08-colleague · colleague** (`08-colleague-phone-en-colleague.jpg`, 35 KB, h1: ["Messages"], dir: ltr/en)

- Controls under 44 × 44 px: 1
  - "Send" 40 × 40
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**09-notice · list** (`09-notice-phone-en-list.jpg`, 43 KB, h1: ["Notices"], dir: ltr/en)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**09-notice · notice** (`09-notice-phone-en-notice.jpg`, 28 KB, h1: ["My payslips"], dir: ltr/en)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**10-letter · letter-form** (`10-letter-phone-en-letter-form.jpg`, 30 KB, h1: ["Salary certificate"], dir: ltr/en)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

**10-letter · letter-sent** (`10-letter-phone-en-letter-sent.jpg`, 34 KB, h1: ["Salary certificate"], dir: ltr/en)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0

### 3.3 desktop AR

**01-home · home** (`01-home-desktop-ar-home.jpg`, 47 KB, h1: ["دورة رواتب أكتوبر: قيد الإعداد."], dir: rtl/ar)

- Controls under 44 × 44 px: 15
  - "(no text)" 184 × 26
  - "اسأل أو ابحث أو نفّذ أمرًا ابحث عن الموظفين والإجراءات ⌘K" 495 × 40
  - "الإشعارات، 11 جديدًا" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "English يُفحص النص العربي بطريقة آلية، ولم يراجعه متحدث أصلي" 66 × 34
  - "العرض واللغة" 34 × 34
  - "إخفاء المبالغ" 102 × 34
  - "JR تم تسجيل الدخول باسم Jose Reyes , موظف" 175 × 34
  - "كل صفحات الرواتب" 32 × 32
  - "كل صفحات العمليات" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0
- Latin words left on this Arabic screen: AED, Your, shift, today, Head, office, day, Log, arrival, Weekly, team, stand-up, One-to-one, Arjun, and, Jose, Annual, home-leave, ticket, Air, book, What, the, overtime, line, payslip, Question, Needs, reply, Mobile, number, Change, details, Waiting, Emergency, contact, Record, updated, Overtime, days

**02-payslip · payslip** (`02-payslip-desktop-ar-payslip.jpg`, 54 KB, h1: ["قسيمة راتب أكتوبر 2026"], dir: rtl/ar)

- Controls under 44 × 44 px: 19
  - "(no text)" 184 × 26
  - "اسأل أو ابحث أو نفّذ أمرًا ابحث عن الموظفين والإجراءات ⌘K" 495 × 40
  - "الإشعارات، 11 جديدًا" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "English يُفحص النص العربي بطريقة آلية، ولم يراجعه متحدث أصلي" 66 × 34
  - "العرض واللغة" 34 × 34
  - "إخفاء المبالغ" 102 × 34
  - "JR تم تسجيل الدخول باسم Jose Reyes , موظف" 175 × 34
  - "كل صفحات الرواتب" 32 × 32
  - "كل صفحات العمليات" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0
- Latin words left on this Arabic screen: Jose, Reyes, ZB-, AED, PDF

**04-leave-request · sheet-open** (`04-leave-request-desktop-ar-sheet-open.jpg`, 62 KB, h1: ["دورة رواتب أكتوبر: قيد الإعداد."], dir: rtl/ar)

- Controls under 44 × 44 px: 15
  - "(no text)" 184 × 26
  - "اسأل أو ابحث أو نفّذ أمرًا ابحث عن الموظفين والإجراءات ⌘K" 495 × 40
  - "الإشعارات، 11 جديدًا" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "English يُفحص النص العربي بطريقة آلية، ولم يراجعه متحدث أصلي" 66 × 34
  - "العرض واللغة" 34 × 34
  - "إخفاء المبالغ" 102 × 34
  - "JR تم تسجيل الدخول باسم Jose Reyes , موظف" 175 × 34
  - "كل صفحات الرواتب" 32 × 32
  - "كل صفحات العمليات" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0
- Latin words left on this Arabic screen: AED, Your, shift, today, Head, office, day, Log, arrival, Weekly, team, stand-up, One-to-one, Arjun, and, Jose, Menon, Annual, home-leave, ticket, Air, book, What, the, overtime, line, payslip, Question, Needs, reply, Mobile, number, Change, details, Waiting, Emergency, contact, Record, updated, Overtime

**04-leave-request · submitted** (`04-leave-request-desktop-ar-submitted.jpg`, 49 KB, h1: ["دورة رواتب أكتوبر: قيد الإعداد."], dir: rtl/ar)

- Controls under 44 × 44 px: 16
  - "(no text)" 184 × 26
  - "اسأل أو ابحث أو نفّذ أمرًا ابحث عن الموظفين والإجراءات ⌘K" 495 × 40
  - "الإشعارات، 11 جديدًا" 34 × 34
  - "Messages, 4 unread" 34 × 34
  - "English يُفحص النص العربي بطريقة آلية، ولم يراجعه متحدث أصلي" 66 × 34
  - "العرض واللغة" 34 × 34
  - "إخفاء المبالغ" 102 × 34
  - "JR تم تسجيل الدخول باسم Jose Reyes , موظف" 175 × 34
  - "كل صفحات الرواتب" 32 × 32
  - "كل صفحات العمليات" 32 × 32
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0
- Latin words left on this Arabic screen: AED, Your, shift, today, Head, office, day, Log, arrival, Weekly, team, stand-up, One-to-one, Arjun, and, Jose, Menon, Annual, home-leave, ticket, Air, book, What, the, overtime, line, payslip, Question, Needs, reply, Mobile, number, Change, details, Waiting, Emergency, contact, Record, updated, Overtime

### 3.4 phone AR

**01-home · home** (`01-home-phone-ar-home.jpg`, 26 KB, h1: ["دورة رواتب أكتوبر: قيد الإعداد."], dir: rtl/ar)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0
- Latin words left on this Arabic screen: AED, Your, shift, today, Head, office, day, Log, arrival, Weekly, team, stand-up, One-to-one, Arjun, and, Jose, Annual, home-leave, ticket, Air, book, What, the, overtime, line, payslip, Question, Needs, reply, Mobile, number, Change, details, Waiting, Emergency, contact, Record, updated, Overtime, days

**02-payslip · payslip** (`02-payslip-phone-ar-payslip.jpg`, 29 KB, h1: ["قسيمة راتب أكتوبر 2026"], dir: rtl/ar)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0
- Latin words left on this Arabic screen: Jose, Reyes, ZB-, AED, PDF

**04-leave-request · sheet-open** (`04-leave-request-phone-ar-sheet-open.jpg`, 29 KB, h1: ["دورة رواتب أكتوبر: قيد الإعداد."], dir: rtl/ar)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0
- Latin words left on this Arabic screen: AED, Your, shift, today, Head, office, day, Log, arrival, Weekly, team, stand-up, One-to-one, Arjun, and, Jose, Menon, Annual, home-leave, ticket, Air, book, What, the, overtime, line, payslip, Question, Needs, reply, Mobile, number, Change, details, Waiting, Emergency, contact, Record, updated, Overtime

**04-leave-request · submitted** (`04-leave-request-phone-ar-submitted.jpg`, 27 KB, h1: ["دورة رواتب أكتوبر: قيد الإعداد."], dir: rtl/ar)

- Controls under 44 × 44 px: 0
- Text under 12 px: 0
- Text cut off (overflow hidden or ellipsis, scrollWidth > clientWidth): 0
- Latin words left on this Arabic screen: AED, Your, shift, today, Head, office, day, Log, arrival, Weekly, team, stand-up, One-to-one, Arjun, and, Jose, Menon, Annual, home-leave, ticket, Air, book, What, the, overtime, line, payslip, Question, Needs, reply, Mobile, number, Change, details, Waiting, Emergency, contact, Record, updated, Overtime

## 4. Files

- `shots/` holds 52 JPEGs (quality 70, device scale 1), each under 300 KB.
- Shot names: `<task>-<size>-<lang>-<step>.jpg`.

