STATUS: INCOMPLETE: task 3 (decline a leave request with a reason) cannot be finished as asked: the decline takes effect on one click and no reason field or dialog appears at any point, on desktop or phone. The other nine tasks were walked to their end on both sizes; task 8 ends at a saved draft, and task 9 ends with a request sent under the form's default role (see F1).

# Manager walk: Team manager seat, MubinFlow (branch claude/v2-integration)

**Seat:** Arjun Menon, Operations manager, signed in as "Team manager" (the demo sign-in card; the role menu reads "Signed in as Arjun Menon, Team manager"). His team has four reports (Jose Reyes, Rafiq Hossain, Shamma Al Zaabi, Nimal Perera); the team list adds himself, so it shows five.

**Build and run:** `pnpm install --frozen-lockfile` at the repo root; `node scripts/e2e-shard.mjs serve` from `apps/web` on http://localhost:4173 (built app, one preview server). The server was stopped at the end. Walk script: `/tmp/walk/walk.js` (outside the repository, Playwright from the existing install). Sign-in and language were set the way the e2e helpers do it: the sign-in card is picked, the language is set in the `prefs` local-storage key (`lang`), and the Arabic runs use `html[lang=ar][dir=rtl]`.

**Method:**
- Each task starts from Home in a fresh browser context, as this person would arrive at the day.
- Clicks and taps count from Home. Sign-in, hovering and typing in a filter are not counted. "All pages in <section>" is the small button that appears beside a section in the desktop rail on hover; it counts as one click.
- Desktop is 1280×800 with a mouse; phone is 390×844 with touch (`tap`). Arabic was walked for tasks 1, 2 and 4 only, as asked.
- Screenshots are JPEG at quality 70, device scale 1, all under 90 KB. Step 1 of tasks 2 to 10 is the Home screen, which is the same screen as the task-1 shot for that size and language (`t01-<size>-<lang>-s1-home.jpg`), so it is not saved again.
- After every step the page was measured in-page: sideways scroll, controls under 44 × 44 px (first 10 with their text), text under 12 px (first 10), clipped text (first 10), and visible Latin text inside `main` in Arabic.
- Each screenshot was looked at before the judgement below.

## 1. Task table

Clicks / finished. Desktop = 1280×800, phone = 390×844.

| Task | Desktop EN | Phone EN | Desktop AR | Phone AR | Path and where it stops |
|---|---|---|---|---|---|
| 1. Home: what waits for my decision | 0 / yes (misleading, F4, F3) | 0 / yes | 0 / yes | 0 / yes | Home lands on it. No click needed. The headline says one leave request; see F4. |
| 2. Sign off a team leave request | 2 / yes | 2 / yes | 2 / yes | 2 / yes | "My team's requests" card → Book on Rafiq Hossain's row. Row changes to Booked; the bell count falls 13 → 12. |
| 3. Decline a leave request with a reason | 2 / **no** | 2 / **no** | not walked | not walked | "My team's requests" → Decline. Decline is immediate; no reason field; toast with Undo. Stuck at the reason step (F2). |
| 4. Who is in, out or late today | 3 / yes | 3 / yes | 3 / yes | 3 / yes | Desktop: "Open attendance today" → All pages in Operations → Team today. Phone: "My team today" card → Operations tab → Team today. The three numbers do not agree (F3). |
| 5. Team time or claim waiting for me | 3 / yes | 3 / yes | not walked | not walked | Desktop: All pages in Operations → Overtime (2 waiting) → Accept on Rafiq Hossain's 27 Oct claim. Phone: Operations tab → Overtime → Accept. No team member's time card is reachable from Home; the overtime claim is the item that waits. |
| 6. Team leave over the coming weeks | 2 / yes (one month at a time, F7) | 2 / yes | not walked | not walked | "My team's requests" → Who is off → next month. |
| 7. Team member's contact details and job | 2 / yes | 2 / yes | not walked | not walked | Jose Reyes (My team today) → Job and grade tab. The contact card is on the first screen. |
| 8. Record a review rating for a team member | 4 / yes (draft only) | 4 / yes (draft only) | not walked | not walked | "Reviews due" → Jose Reyes's review → Use 4 → Save draft ("Draft saved."). Send to calibration stays disabled until a comment is written, which this walk did not do. |
| 9. Raise a request to hire for my team | 4 / yes, wrong role sent (F1) | 4 / yes, wrong role sent (F1) | not walked | not walked | All pages in Requests → Request a hire (list) → Request a hire (new form) → Send for sign-off. The form sends "Archive clerk, Grade 1" with one click. |
| 10. Open and clear notifications | 2 / yes | 2 / yes | not walked | not walked | Bell → Mark all read. The bell count goes to none; each item stays in the list. |

Notes on the table:
- Desktop and phone take the same number of clicks or taps for every task. The desktop hover button and the phone's section tab each count as one step.
- Team today costs three steps from Home on either size. The Home link "Tasks and deadlines" points straight at Team today (one step; its target was checked on the link, not walked), which a person would not find first; see F5.

## 2. Ranked findings

Each finding gives: page address, size and language, what happens, what the person expected, and the screenshot file.

### P1 (blocks the task or misleads)

**F1. Hire request goes to HR with the form's defaults: Archive clerk, Grade 1, reason "A new role", AED 82,132.27 first-year cost.**
- Page: `#/people/hiring/requests/new` (Requests → Request a hire → Request a hire). Desktop and phone, English.
- What happens: the new form opens with Position "A new position (needs a budget)", Role "Archive clerk", Grade 1, Reason "A new role" and a cost summary. Send for sign-off goes straight away; the result is a request HR-REQ-2026-0007 "With HR" for Archive clerk, with the toast "sent to HR, then to the General manager for sign-off" and an Undo. Nothing asks the manager to confirm the role, and the team's role is never offered.
- Expected: the manager picks the role for the team (or the form starts empty and asks for it), sees a summary, and confirms before anything goes to HR and the General manager.
- Screenshots: `t09-desktop-en-s4-form.jpg`, `t09-desktop-en-s5-after-send.jpg`, `t09-phone-en-s4-form.jpg`, `t09-phone-en-s5-after-send.jpg`.

**F2. Decline a leave request with no way to give a reason.**
- Page: `#/time-off` (Requests list, and the Home card "Decline" button). Desktop and phone, English.
- What happens: Decline on Rafiq Hossain's request declines it at once. No text field, no dialog. The only other element is the toast "Rafiq Hossain's request is declined" with Undo. The leave-request profile tab (`#/people/emp-018/requests`) has the same two buttons and nothing else. The before-decline and after-decline counts of visible text fields are both zero on the page.
- Expected: a reason box before the decline is sent, because the task is to decline with a reason and the employee will ask why.
- Screenshots: `t03-desktop-en-s2-requests.jpg`, `t03-desktop-en-s3-after-decline.jpg`, `t03-phone-en-s3-after-decline.jpg`.

**F3. The team's attendance is given three different answers on the same morning.**
- Page: Home `#/home` ("My team today"), `#/time-off/attendance` ("Attendance today"), `#/time-off/team-today` ("Team today"). Desktop and Arabic (also phone).
- What happens:
  - Home: "2 of 4 at work", and "Jose Reyes: No attendance logged yet".
  - Attendance today: "4 of 5 in, 27 October". Jose Reyes is In at 08:03, and Nimal Perera is "Not recorded".
  - Team today: "Now: 3 in, 0 late, 1 absent", "Absent: Nimal Perera", "Attendance 60%", headcount 5.
- Expected: one number. A manager who reads Home would chase Jose for not clocking in, when the attendance page shows him in. "Not recorded" and "absent" are not the same thing, and the page uses both for Nimal.
- Screenshots: `t01-desktop-en-s1-home.jpg`, `t04-desktop-en-s2-attendance-today.jpg`, `t04-desktop-en-s3-team-today.jpg`.

### P2 (slows daily use)

**F4. The Home headline and card chips understate what is waiting, and a pending decision is labelled "Watch".**
- Page: `#/home`. Desktop and phone, English.
- What happens: the headline says "One leave request waits for you." The rail badges say Operations 7, Requests 1, Me 6. The Operations catalogue says Overtime 2 waiting, Check-ins 3 waiting, Traffic fines 5 waiting and Attendance logged today 1 waiting. None of those appear on Home. The "My team's requests" card shows "1 to decide" with a "Watch" chip, and "Reviews due" also says "Watch", while only "My team today" says "Needs action".
- Expected: Home lists what needs a decision, the chip says the same as the number, and the headline matches the count.
- Screenshots: `t01-desktop-en-s1-home.jpg`, `t05-desktop-en-s2-operations.jpg`.

**F5. The desktop rail names do not match the pages they open, and the section hub is hidden behind a hover button.**
- Page: left rail, desktop, English and Arabic. The rail's "Operations" and "Requests" items both link to `#/time-off` (the Time off page). The hub is reached only through a small button ("All pages in Operations") that appears on hover, which opens a catalogue. Team today costs three clicks from Home (card → hub → Team today), where the Home link "Tasks and deadlines" goes straight there.
- Expected: "Operations" opens the Operations page; the catalogue is findable without hovering.
- Screenshots: `t04-desktop-en-s2-attendance-today.jpg`, `t05-desktop-en-s2-operations.jpg` (the catalogue opened from the rail), `t04-desktop-ar-s3-team-today.jpg`.

**F6. The reviews count on Home does not match the review page.**
- Page: Home `#/home` ("Reviews due: 4 to finish, 2 ready to rate now") and `#/me/team-reviews` ("Reviews to do: 2", with four people listed, two of them "Not started"). Desktop, English.
- Expected: one number. The manager has two reviews to do this cycle; the other two people have not started and are not yet the manager's to rate.
- Screenshots: `t01-desktop-en-s1-home.jpg`, `t08-desktop-en-s2-team-reviews.jpg`.

**F7. "Who is off" shows one month at a time, so the coming weeks take several clicks.**
- Page: `#/time-off` (Who is off section, under the request list). Desktop and phone, English.
- What happens: the calendar opens on November 2026 and shows one team member's leave in it (Rafiq Hossain, Waiting). "Next month" then shows "No one is off in December 2026." The request list above it still mixes 2025 leave with the coming weeks. Home's "Your team's leave" card covers today and tomorrow only ("No other leave in your team from today").
- Expected: a view that shows the team's leave for the next four to six weeks on one screen.
- Screenshots: `t06-desktop-en-s2-who-is-off.jpg`, `t06-desktop-en-s3-next-month.jpg`, `t06-phone-en-s2-who-is-off.jpg`.

**F8. Notifications: one click clears all 13, and the list holds items that are not this manager's to act on.**
- Page: notifications panel (bell), desktop and phone, English.
- What happens: "Mark all read" clears the count to none with no review of the items. The list includes "At risk: Reconciliation breaks cleared in 2 days", "At risk: Unmatched bank lines older than 5 days" and "At risk: a personal key result", which belong to finance and to the person's own objectives, plus Jose Reyes's residence visa and an announcement. Only some items point to a team action (the leave request, the self-assessments).
- Expected: the items are for this manager's team, and clearing a notification is per item or keeps the item until it is read.
- Screenshots: `t10-desktop-en-s2-panel.jpg`, `t10-desktop-en-s3-after-clear.jpg`, `t10-phone-en-s2-panel.jpg`.

**F9. On the phone a sticky "Log arrival" button sits on every page, covers the content, and stays in English in Arabic.**
- Page: every phone page for this person. Checked on Home, Requests and Jose Reyes's profile; English and Arabic.
- What happens: the primary bottom action logs the manager's own arrival, even on another person's profile, where it sits over the "Job and grade" heading. In Arabic the same button reads "Log arrival" in English.
- Expected: a manager's Home shows the team's actions; the personal clock-in is in "Me", not as the page's main action.
- Screenshots: `t01-phone-en-s1-home.jpg`, `t07-phone-en-s2-profile.jpg`, `t01-phone-ar-s1-home.jpg`.

**F10. Arabic: most of the Home screen and many lists stay in English.**
- Page: `#/home` and the leave, attendance and team-today lists. Desktop and phone, Arabic.
- What happens (English text inside `main` in Arabic, from the in-page check): "My team", "Ordered by urgency: overdue and expired first." (with its full stop on the wrong side), "My team today", "Needs action", "Watch", "OK", "Open attendance today", "Open leave requests", "Jose Reyes: No attendance logged yet", "Rafiq Hossain: 16 Nov to 20 Nov", "Annual review 2026: manager reviews by 4 Dec", "Arjun Menon thanked Jose Reyes for ownership". Lists show job and grade words in English: "Officer", "Manager", "Operations manager", "Entry", and the reader location "Head office reader". Task titles on team-today ("Reconcile yesterday's settlements", "Process standing order changes", "1 day overdue") are also English.
- Expected: the interface words are Arabic; data words that are truly data (a reader name, a task title) can stay, but job titles and status words should match the Arabic UI.
- Screenshots: `t01-desktop-ar-s1-home.jpg`, `t01-phone-ar-s1-home.jpg`, `t02-desktop-ar-s2-requests.jpg` (role line "يتبع Operations manager ," with the comma reversed), `t04-desktop-ar-s3-team-today.jpg`, `t04-phone-ar-s2-attendance-today.jpg`.

**F11. Phone touch targets under 44 px on the profile and the team-today page.**
- Page: `#/people/emp-017` (profile) and `#/time-off/team-today`. Phone, English (and Arabic for the link on team-today).
- Measured: the work email link 228×22 px; two 14×14 px review icon links ("Annual review 2025: 5, Outstanding. Open the review" and "Mid-year review 2026: 3, Meets expectations"); "See the recognition wall" 182×22 px; "Ask for a replacement" 128×17 px; on team-today "Decide on Home" 96×17 px, and in Arabic "اتخذ القرار في الرئيسية" 102×17 px.
- Expected: 44 px targets on a phone, as the rest of the phone screens achieve (the other 24 phone screens measured zero).
- Screenshots: `t07-phone-en-s2-profile.jpg`, `t04-phone-en-s3-team-today.jpg`.

### P3 (polish)

**F12. Desktop header and rail controls are 32 to 34 px tall.**
- Page: every desktop screen. Notifications, Messages, "Display and language", "Hide amounts", the language switch and the account button are 34 px high; the rail's "All pages in …" buttons are 32 × 32 px. 17 to 41 controls per desktop screen are under 44 px, most of them these.
- Expected: no change needed for a mouse; flagged because the 44 px rule was asked for.
- Screenshot: `t01-desktop-en-s1-home.jpg`.

**F13. The left rail highlights the Pay section on pages that are not about pay.**
- Page: appraisal `#/people/appraisal/apr-cyc-2026-emp-017` (desktop, rail "Pay" highlighted); Jose Reyes's profile on phone (bottom bar "Pay" looks selected). English.
- Expected: the section that owns the page is highlighted (Operations or People).
- Screenshots: `t08-desktop-en-s4-after-save.jpg`, `t07-phone-en-s2-profile.jpg`.

**F14. "Decide on Home" is an unclear link name.**
- Page: `#/time-off/team-today`, "Waiting on me: 2 · Decide on Home". Desktop and phone, English and Arabic ("اتخذ القرار في الرئيسية").
- Expected: the link says what is waiting (for example "2 decisions on Home").
- Screenshot: `t04-desktop-en-s3-team-today.jpg`.

**F15. The profile's contact card has the work email and a masked Emirates ID and no phone number.**
- Page: `#/people/emp-017`. Phone, English.
- Expected: the card shows how to reach the person (a phone number, if one is held) or says none is held.
- Screenshot: `t07-phone-en-s2-profile.jpg`.

**Worked well, and surprising:** Accept on the overtime claim takes effect at once with an Undo, and the Operations badge falls from 7 to 6 on the same screen (`t05-desktop-en-s4-after-accept.jpg`).

## 3. Measurements

Every screen was measured. Summary across the 56 screens:
- Sideways page scroll (`scrollWidth > clientWidth`): **none** on any screen, desktop or phone, English or Arabic.
- Text with a computed font size under 12 px: **none** on any screen.
- Clipped text (overflow hidden or ellipsis with `scrollWidth > clientWidth`, ignoring visually hidden elements): **none** on any screen.
- Controls under 44 × 44 px: on the phone, none on 24 of 28 phone screens; the other 4 hold the links listed under F11. On the desktop, 17 to 41 per screen (all 28 desktop screens), mostly the header and rail controls listed under F12.
- Arabic direction (`<html dir>`): `rtl` on all Arabic screens, and the page-level direction is correct. The untranslated text is listed under F10.

Per-screen lists (first 10 controls under 44 px, with their text, and the visible Latin text in Arabic `main`, as recorded):

```
| 1. Home: what waits for my decision | 0 / yes | 0 / yes | 0 / yes | 0 / yes |
| 2. Sign off a team leave request | 2 / yes | 2 / yes | 2 / yes | 2 / yes |
| 3. Decline a leave request with a reason | 2 / no | 2 / no | — | — |
| 4. See who is in, out or late today | 3 / yes | 3 / yes | 3 / yes | 3 / yes |
| 5. Team time or claim waiting for me | 3 / yes | 3 / yes | — | — |
| 6. Team leave over the coming weeks | 2 / yes | 2 / yes | — | — |
| 7. Team member contact details and job | 2 / yes | 2 / yes | — | — |
| 8. Record a review rating for a team member | 4 / yes | 4 / yes | — | — |
| 9. Raise a request to hire for my team | 4 / yes | 4 / yes | — | — |
| 10. Open and clear notifications | 2 / yes | 2 / yes | — | — |

--- MEASUREMENTS

### t01 desktop en (clicks 0, finished true)
- t01-desktop-en-s1-home.jpg [] sideways=false (1280/1280) small-controls=30 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"

### t01 desktop ar (clicks 0, finished true)
- t01-desktop-ar-s1-home.jpg [] sideways=false (1280/1280) small-controls=29 fonts<12=0 clipped=0 dir=rtl
  controls<44: a 184x26 ""; button 495x40 "اسأل أو ابحث أو نفّذ أمرًا ابحث عن الموظفين والإجر"; button 34x34 "الإشعارات، 13 جديدًا"; a 34x34 "Messages, 3 unread"; button 66x34 "English - التبديل إلى الإنجليزية (من اليسار إلى ال"; button 34x34 "العرض واللغة"; button 102x34 "إخفاء المبالغ"; button 175x34 "AM تم تسجيل الدخول باسم Arjun Menon , مدير الفريق"; button 32x32 "كل صفحات الرواتب"; button 32x32 "كل صفحات العمليات"
  latin in AR main: My team | Ordered by urgency: overdue and expired first. | My team today | Needs action | of 4 at work | Jose Reyes: No attendance logged yet | Open attendance today | My team's requests | Watch | to decide | Rafiq Hossain: 16 Nov to 20 Nov | Open leave requests

### t01 phone en (clicks 0, finished true)
- t01-phone-en-s1-home.jpg [] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr

### t01 phone ar (clicks 0, finished true)
- t01-phone-ar-s1-home.jpg [] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=rtl
  latin in AR main: My team | My team today | Needs action | of 4 at work | Jose Reyes: No attendance logged yet | My team's requests | Watch | to decide | Rafiq Hossain: 16 Nov to 20 Nov | Reviews due | Watch | to finish

### t02 desktop en (clicks 2, finished true)
- t02-desktop-en-s2-requests.jpg [#/time-off] sideways=false (1280/1280) small-controls=24 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"
- t02-desktop-en-s3-after-book.jpg [#/time-off] sideways=false (1280/1280) small-controls=25 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 12 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"

### t02 desktop ar (clicks 2, finished true)
- t02-desktop-ar-s2-requests.jpg [#/time-off] sideways=false (1280/1280) small-controls=23 fonts<12=0 clipped=0 dir=rtl
  controls<44: a 184x26 ""; button 495x40 "اسأل أو ابحث أو نفّذ أمرًا ابحث عن الموظفين والإجر"; button 34x34 "الإشعارات، 13 جديدًا"; a 34x34 "Messages, 3 unread"; button 66x34 "English - التبديل إلى الإنجليزية (من اليسار إلى ال"; button 34x34 "العرض واللغة"; button 102x34 "إخفاء المبالغ"; button 175x34 "AM تم تسجيل الدخول باسم Arjun Menon , مدير الفريق"; button 32x32 "كل صفحات الرواتب"; button 32x32 "كل صفحات العمليات"
  latin in AR main: Rafiq Hossain | Officer | Arjun Menon | Manager | , Operations manager | Arjun Menon | Manager | Nimal Perera | Entry | Arjun Menon | Manager | , Operations manager
- t02-desktop-ar-s3-after-book.jpg [#/time-off] sideways=false (1280/1280) small-controls=24 fonts<12=0 clipped=0 dir=rtl
  controls<44: a 184x26 ""; button 495x40 "اسأل أو ابحث أو نفّذ أمرًا ابحث عن الموظفين والإجر"; button 34x34 "الإشعارات، 12 جديدًا"; a 34x34 "Messages, 3 unread"; button 66x34 "English - التبديل إلى الإنجليزية (من اليسار إلى ال"; button 34x34 "العرض واللغة"; button 102x34 "إخفاء المبالغ"; button 175x34 "AM تم تسجيل الدخول باسم Arjun Menon , مدير الفريق"; button 32x32 "كل صفحات الرواتب"; button 32x32 "كل صفحات العمليات"
  latin in AR main: Rafiq Hossain | Officer | Arjun Menon | Manager | , Operations manager | حجزها Arjun Menon، مدير العمليات، 27 أكتوبر | Arjun Menon | Manager | Nimal Perera | Entry | Arjun Menon | Manager

### t02 phone en (clicks 2, finished true)
- t02-phone-en-s2-requests.jpg [#/time-off] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr
- t02-phone-en-s3-after-book.jpg [#/time-off] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr

### t02 phone ar (clicks 2, finished true)
- t02-phone-ar-s2-requests.jpg [#/time-off] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=rtl
  latin in AR main: Rafiq Hossain | Officer | Arjun Menon | Manager | , Operations manager | Arjun Menon | Manager | Nimal Perera | Entry | Arjun Menon | Manager | , Operations manager
- t02-phone-ar-s3-after-book.jpg [#/time-off] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=rtl
  latin in AR main: Rafiq Hossain | Officer | Arjun Menon | Manager | , Operations manager | حجزها Arjun Menon، مدير العمليات، 27 أكتوبر | Arjun Menon | Manager | Nimal Perera | Entry | Arjun Menon | Manager

### t03 desktop en (clicks 2, finished false, stuck: Decline records at one click; no reason field or dialog appeared, so the reason step could not be done)
- t03-desktop-en-s2-requests.jpg [#/time-off] sideways=false (1280/1280) small-controls=24 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"
- t03-desktop-en-s3-after-decline.jpg [#/time-off] sideways=false (1280/1280) small-controls=25 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 12 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"

### t03 phone en (clicks 2, finished false, stuck: Decline records at one click; no reason field or dialog appeared, so the reason step could not be done)
- t03-phone-en-s2-requests.jpg [#/time-off] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr
- t03-phone-en-s3-after-decline.jpg [#/time-off] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr

### t04 desktop en (clicks 3, finished true)
- t04-desktop-en-s2-attendance-today.jpg [#/time-off/attendance] sideways=false (1280/1280) small-controls=26 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"
- t04-desktop-en-s3-team-today.jpg [#/time-off/team-today] sideways=false (1280/1280) small-controls=41 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"

### t04 desktop ar (clicks 3, finished true)
- t04-desktop-ar-s2-attendance-today.jpg [#/time-off/attendance] sideways=false (1280/1280) small-controls=25 fonts<12=0 clipped=0 dir=rtl
  controls<44: a 184x26 ""; button 495x40 "اسأل أو ابحث أو نفّذ أمرًا ابحث عن الموظفين والإجر"; button 34x34 "الإشعارات، 13 جديدًا"; a 34x34 "Messages, 3 unread"; button 66x34 "English - التبديل إلى الإنجليزية (من اليسار إلى ال"; button 34x34 "العرض واللغة"; button 102x34 "إخفاء المبالغ"; button 175x34 "AM تم تسجيل الدخول باسم Arjun Menon , مدير الفريق"; button 32x32 "كل صفحات الرواتب"; button 32x32 "كل صفحات العمليات"
  latin in AR main: Arjun Menon | Head office reader | Jose Reyes | Head office reader | Rafiq Hossain | Head office reader | Head office reader | Nimal Perera
- t04-desktop-ar-s3-team-today.jpg [#/time-off/team-today] sideways=false (1280/1280) small-controls=33 fonts<12=0 clipped=0 dir=rtl
  controls<44: a 184x26 ""; button 495x40 "اسأل أو ابحث أو نفّذ أمرًا ابحث عن الموظفين والإجر"; button 34x34 "الإشعارات، 13 جديدًا"; a 34x34 "Messages, 3 unread"; button 66x34 "English - التبديل إلى الإنجليزية (من اليسار إلى ال"; button 34x34 "العرض واللغة"; button 102x34 "إخفاء المبالغ"; button 175x34 "AM تم تسجيل الدخول باسم Arjun Menon , مدير الفريق"; button 32x32 "كل صفحات الرواتب"; button 32x32 "كل صفحات العمليات"
  latin in AR main: المتأخرون: لا أحد. الغائبون: Nimal Perera. | Reconcile yesterday's settlements | Release outgoing payments before cut-off | Clear the payment exception queue | Process standing order changes | Officer | Rafiq Hossain | Reconcile yesterday's settlements | 1 day overdue | Officer | Process standing order changes | Manager

### t04 phone en (clicks 3, finished true)
- t04-phone-en-s2-attendance-today.jpg [#/time-off/attendance] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr
- t04-phone-en-s3-team-today.jpg [#/time-off/team-today] sideways=false (390/390) small-controls=1 fonts<12=0 clipped=0 dir=ltr
  controls<44: a 96x17 "Decide on Home"

### t04 phone ar (clicks 3, finished true)
- t04-phone-ar-s2-attendance-today.jpg [#/time-off/attendance] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=rtl
  latin in AR main: Arjun Menon | Head office reader | Jose Reyes | Head office reader | Rafiq Hossain | Head office reader | Head office reader | Nimal Perera
- t04-phone-ar-s3-team-today.jpg [#/time-off/team-today] sideways=false (390/390) small-controls=1 fonts<12=0 clipped=0 dir=rtl
  controls<44: a 102x17 "اتخذ القرار في الرئيسية"
  latin in AR main: المتأخرون: لا أحد. الغائبون: Nimal Perera. | Reconcile yesterday's settlements | Release outgoing payments before cut-off | Clear the payment exception queue | Process standing order changes | Officer | Rafiq Hossain | Reconcile yesterday's settlements | 1 day overdue | Officer | Process standing order changes | Manager

### t05 desktop en (clicks 3, finished true)
- t05-desktop-en-s2-operations.jpg [] sideways=false (1280/1280) small-controls=40 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"
- t05-desktop-en-s3-overtime.jpg [#/time-off/overtime] sideways=false (1280/1280) small-controls=18 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"
- t05-desktop-en-s4-after-accept.jpg [#/time-off/overtime] sideways=false (1280/1280) small-controls=19 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"

### t05 phone en (clicks 3, finished true)
- t05-phone-en-s2-operations.jpg [#/s/time] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr
- t05-phone-en-s3-overtime.jpg [#/time-off/overtime] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr
- t05-phone-en-s4-after-accept.jpg [#/time-off/overtime] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr

### t06 desktop en (clicks 2, finished true)
- t06-desktop-en-s2-who-is-off.jpg [#/time-off] sideways=false (1280/1280) small-controls=24 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"
- t06-desktop-en-s3-next-month.jpg [#/time-off] sideways=false (1280/1280) small-controls=24 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"

### t06 phone en (clicks 2, finished true)
- t06-phone-en-s2-who-is-off.jpg [#/time-off] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr
- t06-phone-en-s3-next-month.jpg [#/time-off] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr

### t07 desktop en (clicks 2, finished true)
- t07-desktop-en-s2-profile.jpg [#/people/emp-017] sideways=false (1280/1280) small-controls=23 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"
- t07-desktop-en-s3-job.jpg [#/people/emp-017/job] sideways=false (1280/1280) small-controls=17 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"

### t07 phone en (clicks 2, finished true)
- t07-phone-en-s2-profile.jpg [#/people/emp-017] sideways=false (390/390) small-controls=5 fonts<12=0 clipped=0 dir=ltr
  controls<44: a 228x22 "jose.reyes@zarqan-demo.test"; a 14x14 "Annual review 2025: 5, Outstanding. Open the revie"; a 14x14 "Mid-year review 2026: 3, Meets expectations. Open "; a 182x22 "See the recognition wall"; a 128x17 "Ask for a replacement"
- t07-phone-en-s3-job.jpg [#/people/emp-017/job] sideways=false (390/390) small-controls=1 fonts<12=0 clipped=0 dir=ltr
  controls<44: a 182x22 "See the recognition wall"

### t08 desktop en (clicks 4, finished true)
- t08-desktop-en-s2-team-reviews.jpg [#/me/team-reviews] sideways=false (1280/1280) small-controls=27 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"
- t08-desktop-en-s3-appraisal.jpg [#/people/appraisal/apr-cyc-2026-emp-017] sideways=false (1280/1280) small-controls=17 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"
- t08-desktop-en-s4-after-save.jpg [#/people/appraisal/apr-cyc-2026-emp-017] sideways=false (1280/1280) small-controls=17 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"

### t08 phone en (clicks 4, finished true)
- t08-phone-en-s2-team-reviews.jpg [#/me/team-reviews] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr
- t08-phone-en-s3-appraisal.jpg [#/people/appraisal/apr-cyc-2026-emp-017] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr
- t08-phone-en-s4-after-save.jpg [#/people/appraisal/apr-cyc-2026-emp-017] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr

### t09 desktop en (clicks 4, finished true)
- t09-desktop-en-s2-requests.jpg [] sideways=false (1280/1280) small-controls=40 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"
- t09-desktop-en-s3-hire-list.jpg [#/people/hiring/requests] sideways=false (1280/1280) small-controls=25 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"
- t09-desktop-en-s4-form.jpg [#/people/hiring/requests/new] sideways=false (1280/1280) small-controls=18 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"
- t09-desktop-en-s5-after-send.jpg [#/people/hiring/requests/hreq-new-1] sideways=false (1280/1280) small-controls=17 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"

### t09 phone en (clicks 4, finished true)
- t09-phone-en-s2-requests.jpg [#/s/requests] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr
- t09-phone-en-s3-hire-list.jpg [#/people/hiring/requests] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr
- t09-phone-en-s4-form.jpg [#/people/hiring/requests/new] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr
- t09-phone-en-s5-after-send.jpg [#/people/hiring/requests/hreq-new-1] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr

### t10 desktop en (clicks 2, finished true)
- t10-desktop-en-s2-panel.jpg [] sideways=false (1280/1280) small-controls=30 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications, 13 unread"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"
- t10-desktop-en-s3-after-clear.jpg [] sideways=false (1280/1280) small-controls=31 fonts<12=0 clipped=0 dir=ltr
  controls<44: button 140x43 "Skip to the page"; a 184x26 ""; button 509x40 "Ask, search or run a command Search people and act"; button 34x34 "Notifications"; a 34x34 "Messages, 3 unread"; button 53x34 "العربية - Switch to Arabic (right to left)"; button 34x34 "Display and language"; button 123x34 "Hide amounts"; button 153x34 "AM Signed in as Arjun Menon , Team manager"; button 32x32 "All pages in Pay"

### t10 phone en (clicks 2, finished true)
- t10-phone-en-s2-panel.jpg [] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr
- t10-phone-en-s3-after-clear.jpg [] sideways=false (390/390) small-controls=0 fonts<12=0 clipped=0 dir=ltr

```

## 4. Shots

56 files in `docs/walk/manager/shots/`, named `<task>-<size>-<lang>-<step>.jpg` (for example `t09-desktop-en-s4-form.jpg`). Step 1 of tasks 2 to 10 is the Home screen, which is the task-1 screen of the same size and language (`t01-<size>-<lang>-s1-home.jpg`).
