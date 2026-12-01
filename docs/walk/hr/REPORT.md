STATUS: INCOMPLETE: task 9 (issue a letter) could not be finished from the HR seat. The only salary certificate waits for the General manager's signature, and no HR action issues a letter to the employee. Every task was walked on the desktop and phone in English, and tasks 1, 3 and 8 in Arabic. Nine of ten tasks finished on both sizes; task 9 is the one that did not.

# HR usability walk: MubinFlow, claude/v2-integration (checkout dfbdb70)

## Scope and method

- **Seat:** HR. Signed in as Fatima Al Ketbi, HR manager, the persona that holds the HR seat in the app (the e2e helpers sign in the same way). The data also has Grace Wanjiru titled "HR officer"; she is not the HR seat and only appears as the assignee on some requests.
- **Served:** `node scripts/e2e-shard.mjs serve` at http://localhost:4173. Walk scripts are in `/tmp/walk-hr` (not in the repository). Each task ran in a fresh browser session, starting from the sign-in page and then Home.
- **Language:** set the same way as the e2e helpers (`prefs` in localStorage: `lang` and `theme`). Arabic was walked for tasks 1, 3 and 8 only.
- **Taps:** every click or tap counts once. A field fill, a dropdown choice and a search query each count as one action. Keystrokes inside a field are not counted. Finished means the task's last step succeeded with no validation message left on screen.
- **Screens:** JPEG, quality 70, 1x, CSS pixels, 66 files, largest 88 KB, in `docs/walk/hr/shots/`. Named `<task>-<size>-<lang>-<step>.jpg`.
- **Measured on every screen:** sideways scroll; controls under 44 x 44 px; text under 12 px; cut-off text (overflow hidden or ellipsis with scrollWidth above clientWidth, and vertical clipping); English-only text on Arabic screens (heuristic).
- **Judgement:** I looked at the screenshots for tasks 1 to 10 on desktop in English, the Arabic desktop Home and checks pages, and the phone Home, checks and record pages. The rest were judged from the page text and the measurements.
- **Demo data written during the walk** (each in its own browser session): a joiner, Noor Al Mansoori, sent for sign-off; a resignation for Hessa Al Mheiri sent to the General manager; sick leave for Maria Santos, 7 to 8 December, sent to her manager; Lina Khoury's home-address change applied; annual leave set to 31 days in Setup.
- **Not covered:** other seats, the GM and employee sides, keyboard and screen-reader use, colour contrast, and any Arabic beyond tasks 1, 3 and 8.

## Task table: taps from Home, and finished

| # | Desktop EN taps / done | Phone EN taps / done | Desktop AR | Phone AR |
|---|---|---|---|---|
| 1 | 3 / yes | 4 / yes | 3 / yes | 4 / yes |
| 2 | 12 / yes | 13 / yes | – | – |
| 3 | 4 / yes | 4 / yes | 4 / yes | 4 / yes |
| 4 | 4 / yes | 4 / yes | – | – |
| 5 | 2 / yes | 2 / yes | – | – |
| 6 | 9 / yes | 10 / yes | – | – |
| 7 | 12 / yes | 12 / yes | – | – |
| 8 | 3 / yes | 4 / yes | 3 / yes | 4 / yes |
| 9 | 3 / NO | 3 / NO | – | – |
| 10 | 8 / yes | 11 / yes | – | – |

## Ranked findings

P1 blocks the task or misleads. P2 slows daily use. P3 polish. Page addresses are the app's hash routes.

### P1

1. **The Setup change is saved, but the page says it is recorded and I could not find it.** Setup, Leave policies, Annual leave, Edit, set to 31 days, Save. The drawer closes and the page says "Saved". The page at `#/config-versions` says "Every change to the company's settings is kept as a numbered version", but its newest version is 5, dated 2 November 2026. The change from 1 December is not there. The Audit trail (`#/reports/audit`), filtered on "leave", shows nothing either. The rules page's own "Changes" block lists only the 2022 rule-set versions. Expected: a new numbered version with who and when. Desktop, English, and phone, English. Shots: `10-desktop-en-saved.jpg`, `10-desktop-en-recorded.jpg`, `10-phone-en-recorded.jpg`. Caveat: checked in these two places only.

2. **HR cannot issue a letter, and the letter page contradicts itself.** Home, Requests open, Letters tab, then "Salary certificate" for Hessa Al Mheiri. The row says "For signature", "Waiting for Khalid Al Nuaimi". The document page has a Download button and no issue action. The same page says "Issued 26 October 2026" and, a few lines lower, "Source: Draft, not yet issued", with status "Open". The draft Experience letter for James Whitfield offers only "Send to a colleague", and every name in that list reads "(may not open this)". I found no way for HR to send a letter to the employee. Task 9 is marked not finished. Desktop and phone, English. Shots: `9-desktop-en-letters.jpg`, `9-desktop-en-letter.jpg`, `9-phone-en-letter.jpg`.

### P2

3. **Starting a leaver's exit is hidden.** People, the Leavers filter and the person's record (More actions) have no exit action. The route that worked is the command bar: search "Leavers", then End employment, then Record a resignation. On the phone it is the header's search button. Expected: an exit action on the person's record. Desktop, English, 12 taps including the figure. Shots: `7-desktop-en-form-filled.jpg`, `7-desktop-en-sent.jpg`.

4. **No end-of-service figure for the leaver just started.** After sending, the list shows Hessa Al Mheiri as "Waiting for Khalid Al Nuaimi" with a Withdraw link and no figure. The figure appears only on another leaver's Final settlement tab: James Whitfield, AED 191,702.27 in total, of which AED 173,928.08 is gratuity. The page says "Notice pay and other dues are added by HR." Desktop, English. Shots: `7-desktop-en-sent.jpg`, `7-desktop-en-end-of-service.jpg`.

5. **The sick-leave send says two things.** Operations, Record leave, Maria Santos, Sick leave, 7 to 8 December, Send to their manager. The toast says "Leave recorded; Mariam Al Suwaidi decides." The row says "Waiting", and the page says "It goes to their manager like any request." HR asked to record leave, and the page does not say it is still waiting for a decision. In the first run, 2 to 3 December gave "That range has no working days." with no reason; those are the UAE National Day holidays, and the message does not say so. The screenshot of that error was overwritten by the final run. Desktop, English. Shot: `6-desktop-en-sent.jpg`.

6. **Documents expiring: the row's buttons do not line up with the person.** The Open, Start renewal and Share with PRO buttons sit above and beside the name rows, so it is unclear which button belongs to which person. The tab strip also cuts off "Dependa…". Desktop, English. Shot: `5-desktop-en-expiring.jpg`.

7. **Document counts differ between Home and the list.** Home's "Documents expiring" card reads 18 in the next 60 days. The list reads Expired 4, 30 days 8, 60 days 6, 90 days 6. The Home card's 30-day figure (9, from the first pass) does not match the list's 30-day figure (8) or the list's 30 days plus expired (12). The page does not say whether "30 days" includes expired papers. Desktop, English. Shots: `1-desktop-en-decisions.jpg`, `5-desktop-en-expiring.jpg`.

8. **"All 13 priorities" on Home does not list the 13 items.** It scrolls to the digest chips. A person looking for the decisions waiting for them, which Home calls "Waiting for a decision 4", gets chips and cards. Desktop, English. Shot: `1-desktop-en-decisions.jpg`.

9. **The pay check HR needs is one tab inside Finance.** From the pay run, the "Check" step opens "Finance check of the pay run". Its tabs include Supplier bills, Purchase orders and Bank reconciliation. "Checks before pay" is a sub-tab (`#/pay-run/gate`), so the path is Pay, Check, Checks before pay: 3 taps on desktop, 4 on the phone. Desktop, English. Shots: `8-desktop-en-check.jpg`, `8-desktop-en-checks-before-pay.jpg`.

10. **Arabic screens still show English where HR needs the words.** On the checks page the check names and findings are English: "Bank details for everyone paid", "IBAN missing or mistyped", "Changes over the usual limit" (`8-desktop-ar-checks-before-pay.jpg`). On Home: "Joined, sick day unpaid", "Loan deduction", "Bank details missing", "Overtime above the daily limit", and chart labels "June 2026:" (`1-desktop-ar-home.jpg`). On the decisions block: "Ordered by urgency: overdue and expired first." and "Needs you today" (`1-desktop-ar-decisions.jpg`). On the phone record: the sticky button "Log arrival" and job titles "Operations manager" (`3-phone-ar-record.jpg`).

11. **On the phone, a sticky "Log arrival" button sits over the work.** It covers the bottom of Home, the record and the checks list, and it is a "Log arrival" action that is not part of the checks or record work on these pages. Phone, English. Shots: `1-phone-en-home.jpg`, `8-phone-en-checks-before-pay.jpg`.

12. **The phone reaches Setup through a cut-off tab.** Setup is only in the More sheet, as a tab at the right edge of the tab strip. The sheet calls the page "Leave" and the Setup hub calls it "Leave policies". Phone, English. The probe screenshot of the sheet is not in the shot set; the phone flow is in `10-phone-en-edit-annual.jpg`.

13. **The joiner's start date reads month first.** The native date field uses the browser's locale, so 4 January 2027 shows as `01/04/2027`. A UAE user who reads day first can easily enter the wrong date. Desktop, English. Shot: `2-desktop-en-form-filled.jpg`.

14. **Person search behaves differently on the two sizes.** On the desktop, choosing a result opens a preview, and "Open full record" is a second tap. On the phone the same tap opens the full record. Shot: `3-desktop-en-search.jpg`, `3-desktop-en-record.jpg`.

15. **On the phone, Pay goes through an index.** The bottom Pay tab opens the Pay index, and "Pay run" is a second tap. On the desktop the sidebar goes straight to the review step. Phone, English and Arabic. Shot: `8-phone-en-pay-run.jpg`.

### P3

16. Cut-off text on the phone Home and decisions: "Emily Carter: Air ticket for annual leave, waiting" and "Payday for October is planned for 30 Oct 2026. Cha…" (`1-phone-en-home.jpg`, `1-phone-en-decisions.jpg`).
17. The joiner's pay field says "It must sit in the band for the grade" but does not show the band (`2-desktop-en-form-filled.jpg`).
18. The toast after saving a joiner covers the status text of the row beneath it (`2-desktop-en-saved.jpg`).
19. A demo-only control, "Demo: switch to Khalid Al Nuaimi, General manager", sits in the People header (`2-desktop-en-saved.jpg`).
20. The "Focus" button at the top right of the checks page has no clear meaning (`8-desktop-en-checks-before-pay.jpg`).
21. The document viewer's toolbar wraps "Full screen" onto its own line (`5-desktop-en-document.jpg`). The Configuration versions tab strip is also cut off at "C…" (`10-desktop-en-recorded.jpg`).
22. The Arabic sign-in list mixes names: some personas show in English and Fatima Al Ketbi in Arabic. Text from the DOM; no shot.
23. On the phone in Arabic the filter chips ("الكل 8", "كل الأولويات 13") are 24 px high (`1-phone-ar-home.jpg`).

Surprising and good, one line: the profile-change request closes with "Record updated for Lina Khoury" and an Undo button (`4-desktop-en-updated.jpg`).

## Measurement lists

Screens measured: 66. Shots saved: 66; largest 88 KB.

### Per screen (all sizes)

| Screen | Sideways scroll | Controls < 44px | Text < 12px | Cut-off text | Final URL |
|---|---|---|---|---|---|
| 1-desktop-ar-home.jpg | no | 67 | 0 | 1 |  |
| 1-desktop-ar-decisions.jpg | no | 83 | 0 | 3 |  |
| 1-desktop-ar-overdue.jpg | no | 18 | 0 | 0 | #/home/tasks |
| 1-desktop-en-home.jpg | no | 73 | 0 | 1 |  |
| 1-desktop-en-decisions.jpg | no | 85 | 0 | 3 |  |
| 1-desktop-en-overdue.jpg | no | 20 | 0 | 0 | #/home/tasks |
| 1-phone-ar-home.jpg | no | 6 | 0 | 1 |  |
| 1-phone-ar-decisions.jpg | no | 6 | 0 | 4 |  |
| 1-phone-ar-overdue.jpg | no | 1 | 0 | 0 | #/home/tasks |
| 1-phone-en-home.jpg | no | 6 | 0 | 2 |  |
| 1-phone-en-decisions.jpg | no | 6 | 0 | 5 |  |
| 1-phone-en-overdue.jpg | no | 1 | 0 | 0 | #/home/tasks |
| 10-desktop-en-edit-annual.jpg | no | 25 | 0 | 0 | #/setup/rules/leave |
| 10-desktop-en-saved.jpg | no | 26 | 0 | 0 | #/setup/rules/leave |
| 10-desktop-en-recorded.jpg | no | 42 | 0 | 0 | #/config-versions |
| 10-phone-en-edit-annual.jpg | no | 0 | 0 | 0 | #/setup/rules/leave |
| 10-phone-en-saved.jpg | no | 0 | 0 | 0 | #/setup/rules/leave |
| 10-phone-en-recorded.jpg | no | 0 | 0 | 0 | #/config-versions |
| 2-desktop-en-form-filled.jpg | no | 18 | 0 | 0 | #/people/more |
| 2-desktop-en-saved.jpg | no | 18 | 0 | 0 | #/people/more |
| 2-phone-en-form-filled.jpg | no | 0 | 0 | 0 | #/people/more |
| 2-phone-en-saved.jpg | no | 0 | 0 | 0 | #/people/more |
| 3-desktop-ar-search.jpg | no | 34 | 0 | 0 | #/people |
| 3-desktop-ar-record.jpg | no | 36 | 0 | 0 | #/people |
| 3-desktop-en-search.jpg | no | 35 | 0 | 0 | #/people |
| 3-desktop-en-record.jpg | no | 23 | 0 | 1 | #/people/emp-018 |
| 3-phone-ar-search.jpg | no | 0 | 0 | 0 | #/people |
| 3-phone-ar-record.jpg | no | 3 | 0 | 1 | #/people/emp-018 |
| 3-phone-en-search.jpg | no | 0 | 0 | 0 | #/people |
| 3-phone-en-record.jpg | no | 3 | 0 | 1 | #/people/emp-018 |
| 4-desktop-en-requests.jpg | no | 35 | 0 | 0 | #/people/requests/changes |
| 4-desktop-en-request-open.jpg | no | 17 | 0 | 0 | #/people/requests/changes/pc-001 |
| 4-desktop-en-updated.jpg | no | 18 | 0 | 0 | #/people/requests/changes/pc-001 |
| 4-phone-en-requests.jpg | no | 1 | 0 | 0 | #/people/requests/changes |
| 4-phone-en-request-open.jpg | no | 0 | 0 | 0 | #/people/requests/changes/pc-001 |
| 4-phone-en-updated.jpg | no | 0 | 0 | 0 | #/people/requests/changes/pc-001 |
| 5-desktop-en-expiring.jpg | no | 45 | 0 | 0 | #/people/papers/expiring |
| 5-desktop-en-document.jpg | no | 21 | 0 | 0 | #/doc/passport/exp-005-passport/expiry |
| 5-phone-en-expiring.jpg | no | 18 | 0 | 0 | #/people/papers/expiring |
| 5-phone-en-document.jpg | no | 1 | 0 | 0 | #/doc/passport/exp-005-passport/expiry |
| 6-desktop-en-form-filled.jpg | no | 32 | 0 | 0 | #/time-off/more/leave-for |
| 6-desktop-en-sent.jpg | no | 32 | 0 | 0 | #/time-off/more/leave-for |
| 6-phone-en-form-filled.jpg | no | 0 | 0 | 0 | #/time-off/more/leave-for |
| 6-phone-en-sent.jpg | no | 0 | 0 | 0 | #/time-off/more/leave-for |
| 7-desktop-en-form-filled.jpg | no | 35 | 0 | 0 | #/people/moves/end |
| 7-desktop-en-sent.jpg | no | 36 | 0 | 0 | #/people/moves/end |
| 7-desktop-en-end-of-service.jpg | no | 18 | 0 | 0 | #/people/moves/leavers/emp-014 |
| 7-phone-en-form-filled.jpg | no | 0 | 0 | 0 | #/people/moves/end |
| 7-phone-en-sent.jpg | no | 0 | 0 | 0 | #/people/moves/end |
| 7-phone-en-end-of-service.jpg | no | 0 | 0 | 0 | #/people/moves/leavers/emp-014 |
| 8-desktop-ar-pay-run.jpg | no | 43 | 0 | 0 | #/pay-run/review |
| 8-desktop-ar-check.jpg | no | 40 | 0 | 0 | #/pay-run/check |
| 8-desktop-ar-checks-before-pay.jpg | no | 46 | 0 | 0 | #/pay-run/gate |
| 8-desktop-en-pay-run.jpg | no | 44 | 0 | 0 | #/pay-run/review |
| 8-desktop-en-check.jpg | no | 41 | 0 | 0 | #/pay-run/check |
| 8-desktop-en-checks-before-pay.jpg | no | 47 | 0 | 0 | #/pay-run/gate |
| 8-phone-ar-pay-run.jpg | no | 0 | 0 | 0 | #/pay-run/review |
| 8-phone-ar-check.jpg | no | 0 | 0 | 0 | #/pay-run/check |
| 8-phone-ar-checks-before-pay.jpg | no | 0 | 0 | 0 | #/pay-run/gate |
| 8-phone-en-pay-run.jpg | no | 0 | 0 | 0 | #/pay-run/review |
| 8-phone-en-check.jpg | no | 0 | 0 | 0 | #/pay-run/check |
| 8-phone-en-checks-before-pay.jpg | no | 0 | 0 | 0 | #/pay-run/gate |
| 9-desktop-en-letters.jpg | no | 34 | 0 | 0 | #/people/papers/letters |
| 9-desktop-en-letter.jpg | no | 19 | 0 | 0 | #/doc/letter/lt-2 |
| 9-phone-en-letters.jpg | no | 4 | 0 | 0 | #/people/papers/letters |
| 9-phone-en-letter.jpg | no | 1 | 0 | 0 | #/doc/letter/lt-2 |

### First 10 unique items per category (with the first screen where each appears)

**Controls smaller than 44 x 44 px**

- (no text) [184x26] — 1-desktop-ar-home.jpg
- اسأل أو ابحث أو نفّذ أمرًا ابحث عن الموظفين والإجر [495x40] — 1-desktop-ar-home.jpg
- الإشعارات، 14 جديدًا [34x34] — 1-desktop-ar-home.jpg
- Messages [34x34] — 1-desktop-ar-home.jpg
- English - التبديل إلى الإنجليزية (من اليسار إلى ال [66x34] — 1-desktop-ar-home.jpg
- العرض واللغة [34x34] — 1-desktop-ar-home.jpg
- إخفاء المبالغ [102x34] — 1-desktop-ar-home.jpg
- FK تم تسجيل الدخول باسم فاطمة الكتبي , مديرة الموا [175x34] — 1-desktop-ar-home.jpg
- كل صفحات الموظفون [32x32] — 1-desktop-ar-home.jpg
- كل صفحات العمليات [32x32] — 1-desktop-ar-home.jpg

**Text under 12 px**

- none found

**Text cut off (overflow hidden/ellipsis, scrollWidth > clientWidth)**

- sw316/cw201 sh22/ch22: Emily Carter: Air ticket for annual leave, waiting — 1-desktop-ar-home.jpg
- sw187/cw183 sh35/ch22: التالي: Rafiq Hossain، من 16 نوفمبر — 1-desktop-ar-decisions.jpg
- sw178/cw174 sh35/ch22: ثم Rafiq Hossain، 15 أكتوبر — 1-desktop-ar-decisions.jpg
- sw316/cw201 sh20/ch20: Emily Carter: Air ticket for annual leave, waiting — 1-desktop-en-home.jpg
- sw197/cw193 sh31/ch18: Next: Rafiq Hossain, from 16 Nov — 1-desktop-en-decisions.jpg
- sw178/cw174 sh31/ch18: Then Rafiq Hossain, 15 Oct — 1-desktop-en-decisions.jpg
- sw316/cw145 sh22/ch22: Emily Carter: Air ticket for annual leave, waiting — 1-phone-ar-home.jpg
- sw187/cw183 sh57/ch44: التالي: Rafiq Hossain، من 16 نوفمبر — 1-phone-ar-decisions.jpg
- sw166/cw162 sh57/ch44: ثم Rafiq Hossain، 15 أكتوبر — 1-phone-ar-decisions.jpg
- sw292/cw292 sh66/ch44: Payday for October is planned for 30 Oct 2026. Cha — 1-phone-ar-decisions.jpg

**Arabic screens: English-only UI text (heuristic)**

- Joined, sick day unpaid — 1-desktop-ar-home.jpg
- Loan deduction — 1-desktop-ar-home.jpg
- Bank details missing — 1-desktop-ar-home.jpg
- Bank account number has a typo — 1-desktop-ar-home.jpg
- Overtime above the daily limit — 1-desktop-ar-home.jpg
- Loan deduction capped — 1-desktop-ar-home.jpg
- Crew overtime for 3 people, 3 November — 1-desktop-ar-home.jpg
- Ordered by urgency: overdue and expired first. — 1-desktop-ar-decisions.jpg
- Needs you today — 1-desktop-ar-decisions.jpg
- 18
Expiring documents — 1-desktop-ar-decisions.jpg

**Page errors seen (pageerror events)**

- none

### Phone screens only (390 x 844)

Screens: 33. Sideways scroll: none. Controls under 44 x 44 px on 13 screens (unique: 38). Text under 12 px: none. Cut-off text items (unique): 10.

**First 10 controls under 44 x 44 px**

- الكل (8) [44x24] — 1-phone-ar-home.jpg
- كل الأولويات (13) [87x24] — 1-phone-ar-home.jpg
- (no text) [80x17] — 1-phone-ar-home.jpg
- (no text) [66x17] — 1-phone-ar-home.jpg
- (no text) [16x17] — 1-phone-ar-home.jpg
- (no text) [136x17] — 1-phone-ar-home.jpg
- Rafiq Hossain [80x17] — 1-phone-ar-decisions.jpg
- نورة الشامسي [66x17] — 1-phone-ar-decisions.jpg
- +2 [16x17] — 1-phone-ar-decisions.jpg
- 2 تمنع التوقيع · 6 للمراجعة [136x17] — 1-phone-ar-decisions.jpg

**First 10 cut-off text items**

- sw316/cw145 sh22/ch22: Emily Carter: Air ticket for annual leave, waiting — 1-phone-ar-home.jpg
- sw187/cw183 sh57/ch44: التالي: Rafiq Hossain، من 16 نوفمبر — 1-phone-ar-decisions.jpg
- sw166/cw162 sh57/ch44: ثم Rafiq Hossain، 15 أكتوبر — 1-phone-ar-decisions.jpg
- sw292/cw292 sh66/ch44: Payday for October is planned for 30 Oct 2026. Cha — 1-phone-ar-decisions.jpg
- sw159/cw147 sh20/ch20: 1 person, payment account — 1-phone-en-home.jpg
- sw316/cw145 sh20/ch20: Emily Carter: Air ticket for annual leave, waiting — 1-phone-en-home.jpg
- sw197/cw193 sh57/ch44: Next: Rafiq Hossain, from 16 Nov — 1-phone-en-decisions.jpg
- sw166/cw162 sh57/ch44: Then Rafiq Hossain, 15 Oct — 1-phone-en-decisions.jpg
- sw292/cw292 sh59/ch39: Payday for October is planned for 30 Oct 2026. Cha — 1-phone-en-decisions.jpg
- sw356/cw356 sh299/ch118: RH — 3-phone-ar-record.jpg
