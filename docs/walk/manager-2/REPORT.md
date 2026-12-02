STATUS: INCOMPLETE: task 3 (decline a leave request with a reason) still cannot be finished as asked: the decline takes effect on one click and no reason field or dialog appears, on desktop, phone, English or Arabic (F2, STILL THERE). The other nine tasks were walked to their end on both sizes. Task 9 ends with a request sent through the new confirmation sheet, which is the fix for F1.

# Manager walk, second pass: Team manager seat, MubinFlow

**Seat:** Arjun Menon, Operations manager, signed in as "Team manager" (demo sign-in card "Arjun Menon, Operations manager, Grade 7", role menu "Signed in as Arjun Menon, Team manager"). Team: Jose Reyes, Rafiq Hossain, Shamma Al Zaabi, Nimal Perera (four reports; the team list adds himself, so it shows five on Attendance today).

**Branch walked:** `claude/v2-walkfix-b` at `3dc4eb5` (the checkout; detached HEAD on that branch).
**Earlier report checked:** `docs/walk/manager/REPORT.md` on `claude/walk-manager` (F1 to F15; the ten tasks were reused as written).

**Build and run:** `pnpm install --frozen-lockfile` at the repo root; `node scripts/e2e-shard.mjs serve` from `apps/web`, which built the app and served it on http://localhost:4173. The server was stopped at the end. No sub-agents were used.

**Method:**
- Playwright scripts kept outside the repository (`/tmp/walk`), using the Chromium at `/opt/pw-browsers/chromium`.
- Sign-in: the "Sign in as Arjun Menon" card. Arabic: signed in in English first, then the `prefs` local-storage key was set to `{"lang":"ar"}` and the page reloaded (the sign-in card is English-only).
- Each task starts from Home in a fresh browser context. Taps are counted from Home. Phone tasks 5 and 8 open the card by tapping its title (the "Open overtime" and "Open appraisals" links are not rendered on the phone; see N6).
- Desktop 1440×900 with a mouse; phone 390×844 with touch.
- Arabic was walked for tasks 1, 3 and 5 (as the brief's method asks) and also for tasks 2 and 4 (as the earlier pass did).
- Screenshots: JPEG, quality 70, 1x, under 110 KB, in `docs/walk/manager-2/shots/`, named `t<NN>-<size>-<lang>-<step>.jpg`. Screens I looked at myself: Home (desktop EN and AR, phone EN and AR), the hire confirmation sheet (desktop and phone), the Operations hub, the attendance and team-today pages, the overtime page in Arabic after accepting, and the phone "Log arrival" sheet. Other findings are from page text read in the browser, and are marked "text" below.
- After every step the page was measured in-page: sideways scroll, controls under 44 × 44 px, text under 12 px.

## 1. Task table

Clicks / finished. Desktop = 1440×900, phone = 390×844.

| Task | Desktop EN | Phone EN | Desktop AR | Phone AR | Path and where it stops |
|---|---|---|---|---|---|
| 1. Home: what waits for my decision | 0 / yes | 0 / yes | 0 / yes | 0 / yes | Home reads "7 things wait for your decision." The six decision cards add to 7 and the rail badges add to 7 (Pay 2, Operations 2, Requests 1, Me 2). Chip wording and counts are in N3. |
| 2. Sign off a team leave request | 1 / yes | 1 / yes | 1 / yes | 1 / yes | Home → Book on Rafiq Hossain's card. Toast "Rafiq Hossain's time off is booked" with Undo. Headline 7 → 6; bell 13 → 12. |
| 3. Decline a leave request with a reason | 2 / **no** | 2 / **no** | 2 / **no** | 2 / **no** | Requests → Decline. Decline is immediate; toast "Rafiq Hossain's request is declined". No reason field, no dialog, no textarea on the page. Stops at the reason step (F2). |
| 4. Who is in, out or late today | 3 / yes | 3 / yes | 3 / yes | 3 / yes | Home card "My team today" → Attendance today → Team today. The three pages now agree on the team (3 of 4 in, Nimal Perera not recorded). Attendance today counts five, including Arjun (N1). |
| 5. Team time or claim waiting for me | 2 / yes | 2 / yes | 2 / yes | 2 / yes | Home "Overtime to decide" → Accept on Rafiq Hossain's 27 Oct claim. Toast "Claim accepted." with Undo. Headline 7 → 6; Operations rail badge 2 → 1; card 2 → 1. |
| 6. Team leave over the coming weeks | 2 / yes (one month at a time, F7) | 2 / yes | not walked | not walked | Requests → Who is off → next month: "No one is off in December 2026." |
| 7. Team member's contact details and job | 2 / yes | 2 / yes | not walked | not walked | Home → Jose Reyes → Job and grade. The contact block shows the work email and a masked Emirates ID; no phone number (F15). |
| 8. Record a review rating for a team member | 4 / yes (draft only) | 4 / yes (draft only) | not walked | not walked | Home "Reviews due" → Jose Reyes → Use 4 → Save draft ("Draft saved."). "Send to calibration" stays disabled until a comment is written, as before. |
| 9. Raise a request to hire for my team | 4 / yes | 4 / yes | not walked | not walked | Requests → Request a hire → fill Role, Grade, Reason → Send for sign-off → confirmation sheet → Send request. Toast "Payments officer: sent to HR, then to the General manager for sign-off". The form now starts empty (F1 fixed); Send stays disabled until filled, with no message naming what is missing (F1 partly). |
| 10. Open and clear notifications | 2 / yes | 2 / yes | not walked | not walked | Bell → Mark all as read. The bell count goes to none; the 13 items stay in the list (F8). |

Notes:
- Team today is not on any Home card. The walk reached it in one step through Home's "Tasks and deadlines" link, or in three steps through the Operations hub (see F5). Unchanged from the first pass.

## 2. Earlier findings, checked on this branch

Status for each of the fifteen findings from the first pass, with evidence.

**F1. Hire request goes to HR with the form's defaults. PARTLY FIXED.**
- Fixed: the form starts empty ("Choose a role", "Choose a grade", "Choose a reason"; Position "A new position (needs a budget)" is the only default). Sending now opens a confirmation sheet, "Send this request? Check the details", showing Role, Grade, How many people, Reason and First-year cost, with Back and Send request (t09-desktop-en-s3-confirm.jpg, t09-phone-en-s3-confirm.jpg; seen in the screenshots).
- Not fixed: with the form empty, Send for sign-off is disabled (aria-disabled) and no line says what is missing. Only the placeholders show. Text only: the page contains no "needed" or "required" message (t09-desktop-en-s1-empty.jpg). The manager has to guess which fields to fill.

**F2. Decline a leave request with no reason asked. STILL THERE.**
- Decline on Rafiq Hossain's request declines it at once. No dialog, no textarea was added (the only textarea on the page is the notes box that was already there). Desktop, phone, English and Arabic. Screenshots: t03-desktop-en-s2-after-decline.jpg, t03-phone-en-s2-after-decline.jpg, t03-desktop-ar-s2-after-decline.jpg.

**F3. Team attendance gives three answers. PARTLY FIXED.**
- Fixed: Home "My team today" says "3 of 4 in" with "Nimal Perera: Not recorded". Team today says "3 in, 0 late, 0 on leave, 1 not recorded, 0 absent" and "Attendance 75%". The absent/not-recorded wording is fixed: Nimal is "Not recorded" and "absent" reads 0 on both pages. Jose Reyes is "In at 08:03" on Home, Team today and Attendance today, so the earlier "No attendance logged yet" is gone.
- Not fixed: Attendance today says "4 of 5 in, 27 October" because it counts Arjun himself, and the page does not say so (N1). A manager who reads "4 of 5" on one page and "3 of 4" on the other two would see different numbers for the same morning.
- Screenshots: t01-desktop-en-s1-home.jpg, t04-desktop-en-s2-attendance.jpg, t04-desktop-en-s3-team-today.jpg.

**F4. Home understates what waits; pending decisions labelled "Watch". FIXED.**
- The headline "7 things wait for your decision." matches the decision cards and the rail badges (Pay 2 + Operations 2 + Requests 1 + Me 2 = 7). The decision cards read "Needs action", not "Watch". "Watch" is now used only for Check-ins (not a decision). Caveat: N3 and N4.
- Per-decision check (desktop, English): declining leave removed the Requests badge and moved the headline 7 → 6; accepting overtime moved the Operations badge 2 → 1 and the headline 7 → 6; booking leave moved the headline 7 → 6 and the bell 13 → 12. Accepting overtime was also checked in Arabic (headline 6, Operations 1).

**F5. Two rail items open the same page; the hub is behind a hover button. STILL THERE.**
- Rail hrefs (desktop): "Operations 2" → `#/time-off`; "Requests 1" → `#/time-off`. Both open the Time off page. The Operations hub (`#/s/time`) is reachable only through the "All pages in Operations" button, which appears on hover. Screenshot: t05-desktop-en-s2-operations-hub.jpg (opened by URL, the hover button was not clickable on a plain click).

**F6. Reviews count on Home differs from the reviews page. FIXED.**
- Home "Reviews due": "2 to rate now". Team reviews page: "2 To do" (of "4 All"). Both count the same two people (Jose Reyes and Rafiq Hossain), with Shamma Al Zaabi and Nimal Perera "Waiting on the employee". Screenshot: t08-desktop-en-s2-appraisals.jpg.

**F7. Who is off shows one month at a time. STILL THERE.**
- Requests → "Who is off" opens November 2026 (Rafiq Hossain's leave). "Next month" shows "No one is off in December 2026." Home's "Your team's leave" card still covers today and tomorrow only. Screenshots: t06-desktop-en-s2-next-month.jpg, t06-phone-en-s2-next-month.jpg.

**F8. Notifications: one click clears all, and the list holds items that are not this manager's. STILL THERE.**
- "Mark all as read" clears the count (13 → none) and the items remain. The list still includes "At risk: Reconciliation breaks cleared in 2 days", "At risk: a personal key result" and "At risk: Unmatched bank lines older than 5 days" (finance and personal objectives). Screenshots: t10-desktop-en-s2-panel.jpg, t10-desktop-en-s3-after.jpg.

**F9. Phone "Log arrival" bar on every page, in English in Arabic. PARTLY FIXED.**
- Fixed: the bar is no longer on the profile, Requests, or Time off pages (checked: no bottom action on `#/people/emp-017`, `#/time-off/requests`). In Arabic the button reads "تسجيل الوصول" (Log arrival, translated).
- Not fixed: on Home it is still the primary bottom action, and it logs the manager's own arrival (N2). Tapping it opens a sheet with "Continue with the photo" and "Continue without the photo". Screenshot: t01-phone-en-s3-after-log-arrival.jpg.

**F10. Arabic: most of the Home screen and many lists stay in English. PARTLY FIXED.**
- Fixed in Arabic Home: the headline ("7 أمور بانتظار قرارك."), the section chips ("يحتاج إجراءً", "بانتظار القرار", "للتقييم الآن", "من 4 في"), the card links, the rail (العمل/الرواتب/العمليات/الطلبات/أنا), and the team-today and attendance page text.
- Still English in Arabic: the "My team" heading, "Recent recognition", "Open the wall", "thanks in the last 30 days", "Arjun Menon thanked Jose Reyes for ownership", the job titles under names ("Officer", "Manager", "Operations manager", "Payments officer", "Archive clerk"), "Not recorded" on Home and Attendance, "Annual review 2026: …" in the reviews card, and the "Reconciliation breaks cleared in 2 days" card text. Screenshot: t01-desktop-ar-s1-home.jpg (seen).

**F11. Phone touch targets under 44 px on the profile and team-today. STILL THERE.**
- Measured: profile (EN) work-email link 228×22; two review icon links 14×14 ("Annual review 2025" and "Mid-year review 2026"); "See the recognition wall" 182×22; "Ask for a replacement" 128×17. Team today (EN) "Decide on Home" 96×17; (AR) "اتخذ القرار في الرئيسية" 102×17. Screenshots: t07-phone-en-s2-profile.jpg, t04-phone-en-s3-team-today.jpg.

**F12. Desktop header and rail controls 32 to 34 px. STILL THERE.**
- Notifications, Messages, "Display and language", "Hide amounts", the language switch and the account button measure 34 px high; the rail's "All pages in …" buttons 32×32. 24 to 39 controls per desktop screen are under 44 px (text measurement; see section 3).

**F13. Rail highlights "Pay" on a page that is not about pay. STILL THERE.**
- Appraisal page `#/people/appraisal/apr-cyc-2026-emp-017`: the rail item "Pay" carries `aria-current="page"` on both desktop and phone (checked in the DOM; screenshots t08-desktop-en-s5-appraisal-highlight.jpg and t08-phone-en-s5-appraisal-highlight.jpg).

**F14. "Decide on Home" is an unclear link name. STILL THERE.**
- Team today: "Waiting on me: 2 · Decide on Home" (EN) and "اتخذ القرار في الرئيسية" (AR). Screenshot: t04-desktop-en-s3-team-today.jpg.

**F15. Profile contact card has no phone number and no note saying none is held. STILL THERE.**
- Jose Reyes (`#/people/emp-017`) shows Work email and a masked Emirates ID, with no phone line and no note. Text; screenshot t07-desktop-en-s2-profile.jpg, t07-phone-en-s2-profile.jpg.

## 3. New findings and things the fixes made inconsistent

Ranked. "Inconsistent" means two places a manager looks give different answers, or the same label means different things.

**P2 (slows daily use or misleads)**

**N1. Attendance today counts five people, Home and Team today count four.**
- Page: `#/time-off/attendance` ("Attendance today"), Home "My team today", `#/time-off/team-today`. Desktop and phone, English and Arabic.
- What happens: Attendance today says "4 of 5 in, 27 October", with Arjun Menon in the list ("5 in the list", "5 of 5"). Home says "3 of 4 in" and Team today says "3 in … 1 not recorded", "Attendance 75%", headcount 4. Both populations are right for what they count, but nothing on the Attendance page says it includes the manager.
- Expected: the same population everywhere, or the Attendance page labels it ("including you"). Screenshots: t04-desktop-en-s2-attendance.jpg, t04-desktop-en-s3-team-today.jpg, t01-desktop-en-s1-home.jpg.

**N2. Logging your own arrival does not change the attendance record it confirms.**
- Page: phone Home, "Log arrival" → "Continue without the photo" → toast "Arrival logged, 07:55." Then `#/time-off/attendance`.
- What happens: the toast gives a time (07:55) that is not on the record. Attendance today still shows Arjun Menon "In 08:05" and "4 of 5 in" before and after. Team today and Home are unchanged (correct, he is not in the team count). Only Arjun's own arrival can be logged; the attendance rows have no action for a manager to log someone else (the page's only control is "Filter"), so the "log arrival for someone" check could not be made.
- Expected: the confirmation time matches the record, or the record changes. Screenshots: t01-phone-en-s3-after-log-arrival.jpg, t04-phone-en-s4-attendance-after-log.jpg.

**N3. Home's headline and its "Needs action" chips count different things.**
- Page: `#/home`. Desktop and phone, English.
- What happens: the headline says "7 things wait for your decision." Five cards on the same screen are labelled "Needs action": My team's requests 1, Reviews due 2, My team today 3 ("of 4 in", Nimal not recorded), Overtime to decide 2, Purchases to sign off 2. The 3 is an attendance chase, which is not counted in the 7 and is not in the rail badges. A manager adding the chips gets 10.
- Expected: either the attendance chase is counted, or its chip does not say "Needs action". Screenshot: t01-desktop-en-s1-home.jpg.

**N4. "Waiting" means different things across Home, the rail and the Operations hub.**
- Page: `#/s/time` (the Operations hub, reached by the rail's second "Operations" link). Desktop, English.
- What happens: the hub lists Traffic fines "5 waiting", Check-ins "3 waiting", Attendance logged today "1 waiting" and Overtime "2 waiting". The rail "Operations" badge shows 2 (overtime only). Home shows neither Traffic fines nor Attendance logged today, and counts Check-ins as "Watch". The Pay hub lists Purchase requisitions "2 waiting", which matches the rail "Pay 2" and Home's "Purchases to sign off 2" (consistent).
- Expected: one definition of "waiting for you" (decisions only), with the hub's counts matching the rail and Home, or labelled differently ("open" rather than "waiting"). Screenshot: t05-desktop-en-s2-operations-hub.jpg.

**P3 (polish)**

**N5. Hire form: Send is disabled with no reason shown.** Same as F1 partly: the disabled button gives no hint on hover or nearby (t09-desktop-en-s1-empty.jpg, t09-phone-en-s1-empty.jpg).

**N6. Phone Home: "Open overtime" and "Open appraisals" links are not rendered; the card title is the tap target.** The anchors exist in the DOM with zero size, so the card is tapped by its title ("Overtime to decide", "Reviews due"). Nothing on the card says it is tappable on the phone. The desktop links are visible.

**N7. Phone Home shows a large "Log arrival" bar above the tabs, even though the manager's job on Home is the team.** Covered by F9 (partly fixed); listed here because it is the first thing on the phone's Home.

**What the fixes did to the numbers a manager looks at (direct answer).** Home, Team today and the Home team cards now agree on the team (3 of 4 in, Nimal not recorded, 0 absent). The headline, the rail badges and the decision cards now agree on the decision count (7). The fixes did not make a number wrong on any page this walk checked. But three places now show different numbers for what looks like the same question, without labels: Attendance today (N1), Home's chips (N3), and the Operations hub (N4). Attendance today also does not reflect a logged arrival (N2).

## 4. Measurements

Measured on every screen walked (desktop and phone, English and Arabic). Figures are in-page measurements; the sample of controls under 44 px is in the screenshot notes above.

- Sideways page scroll (`scrollWidth > clientWidth`): **none** on any screen, desktop or phone, English or Arabic.
- Text under 12 px (computed font-size): **none** on any screen.
- Controls under 44 × 44 px:
  - Phone: 0 on Home, Requests, Time off, Attendance (EN and AR), Overtime, hire form, notifications panel, and the review page; 5 on the profile (F11); 1 on team today (F11/F14).
  - Desktop: 16 to 39 per screen, mostly the header and rail controls (F12). Desktop Home 29 (English), 29 (Arabic).
- Arabic direction (`<html dir>`): `rtl` on all Arabic screens. English text left in Arabic screens is listed under F10.
- Clipped text: not measured in this pass (the first pass measured it: none).

## 5. Worked well, and surprising

Accepting the overtime claim updates at once on both sizes and in Arabic: the headline falls 7 → 6, the Operations badge 2 → 1, the card reads "1 to decide", and the toast "Claim accepted." has Undo. The reviews count on Home now matches the reviews page (2 = 2). Team today no longer calls Nimal "absent" when there is no record; it says "not recorded".
