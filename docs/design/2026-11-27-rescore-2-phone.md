# Phone rescore, round 2

Date: 2026-11-27. Reviewer: visual design critic. This is a read-only
critique: no product code was changed. It scores the phone only, for
the five demo roles, on branch `release` at **4df6771**. The brief named
f2ba9fd, but the integrator had already moved `release` forward by the
time the worktree was made.

The bar is the owner's: 10/10, as if Apple built it. The palette is ink,
paper and grey. Colour appears only as a state with a word beside it.
Three viewers will open the link on their own iPhones (13 or newer,
Safari) during the meeting, so the phone is judged as a first-class
surface, not as a squeezed desktop.

## Evidence

- **Build:** `vite build`, served by `vite preview` on port 4931.
- **Emulation:** Playwright Chromium as an iPhone 15: 393x852, DPR 3,
  touch, `isMobile`, an iOS Safari user agent, `hover: none` and
  `pointer: coarse`. Spot checks at 360x740 and 430x932.
- **Roles:** Employee (Jose Reyes), Team manager (Arjun Menon), HR
  manager, General manager and IT manager.
- **Screens and flows:**
  - Home for every role, the bottom bar, More and the section index
    pages.
  - Payslip, plus "Why this number" for net pay (employee and HR) and
    for overtime.
  - Leave: from Home and from My leave, sent through to the toast.
  - Expenses: the empty list and the New claim sheet.
  - My time card.
  - Documents to sign: the typed signature through to the stamp and
    toast, and a finger signature with pointer events on the pad.
  - Help and Policy answers.
  - Pay run: Review, then Fix with a bad IBAN typed (the error shows),
    then both IBANs saved.
  - Sign-off: HR waiting, then the GM before, during and after the
    stamp.
  - Pay, People, a profile, Reports, the HR and Executive dashboards,
    Variance and the Owner brief.
  - The manager's hiring request form.
  - The command palette, the avatar menu, notifications and hide
    amounts.
  - Dark mode: Home, Fix, the payslip and the sign sheet.
- **Measurements:** each capture recorded:
  - computed font sizes;
  - fixed and sticky elements;
  - h1 size and position;
  - horizontal overflow;
  - inputs under 16px;
  - saturated colours.

  The quoted tap-target sizes come from bounding boxes of named
  elements, not from the automatic count, which was unreliable between
  runs.
- **Motion:** frame bursts at 120 to 200 ms after the action for the
  Why sheet, the IBAN save, the sign stamp and the manager's Book. One
  reduced-motion pass.

Shots are in the session scratchpad (`critb/shots/`), not in the repo.

### Limits

- This is Chromium, not WebKit. The safe-area insets are 0 here, so
  the home indicator and the notch are judged from the CSS (`env()` is
  used on the bar, the sheets and the toasts), not from pixels.
- **The keyboard case is an imitation.** I focused a field and cut the
  viewport to 470px. On iOS Safari the layout viewport does not shrink,
  so the bottom bar would end up behind the keyboard, and Safari
  scrolls the focused field into view on its own. What carries over is
  the visible-area budget: the sticky stack against about 330px of
  visible page, and where the action and the error sit in relation to
  the field.
- Motion was judged from frame bursts, not video. The timing feel of
  the stamp and the IBAN chip is not scored.
- Date fields show `11/16/2026` because of the Chromium locale. That is
  not a finding.

## Headline

The phone has moved a lot since the last round:

- No page overflows sideways at 360, 393 or 430.
- No input is under 16px.
- The sign sheet's radios are ink.
- Toasts are short ("Signed", with Undo).
- The overtime "Why this number" now shows every step with its value,
  in sentences.
- The employee Home leads with a 56px net figure and "Arrives 30 Oct",
  with no name under it.
- Sign-off on the phone works end to end, and the stamp lands on the
  timeline and on the GM Home.
- Dark mode is clean.

It is still not a 10, and the reasons are now mostly about **structure,
not paint**:

1. **The bottom bar leads to signposts, not to things.** On the
   employee's phone:
   - Pay opens a page with one row, "My payslip".
   - Time opens three rows.
   - Requests opens three rows.

   Every tab costs two taps to reach anything. The manager's and HR's
   People, Time and Pay tabs do the same.
2. **HR and GM Home are a desktop dashboard poured into a column.**
   - HR Home: 5,650px, twelve sections.
   - GM Home: 5,000px.
   - Seven sections, including Decisions, Notices, Documents expiring
     and Headcount by department, sit under the fold, and nobody will
     reach them in a meeting.
3. **Small buttons on the money path:**
   - Leave: Send request and Cancel, 36px.
   - Manager: Decline and Book, 36px.
   - IBAN: Save and check, Fill from bank letter and Cancel, all 36px.
   - Home: the "Why this number" pill, 32px.

   The checklist promises 44px or more everywhere. The Home and payslip
   buttons now meet it, so these are the leftovers.
4. **Primary actions live at the top or the bottom of long scrolls,
   never in the thumb zone.**
   - The GM signs off from a 72x44 "Sign off" in the sticky header, top
     right, the hardest spot to reach with one thumb.
   - The sign sheet's Sign button is at the very end of a scrolling
     full-screen sheet.
   - The leave form opens below the fold of Home.
5. **Chrome eats the screen.** On the pay run, three sticky bars stack:
   - the demo ribbon, 32px;
   - the top bar, 57px;
   - the run bar, 64px.

   That is 153px on top, plus the 61px bottom bar: 214 of 852px (25%).
   With a keyboard up, that leaves about 120px of page between the run
   bar and the keyboard.

**Overall phone: 7.3/10.**

## 1. Scores

| Screen (phone)                          | Last | Now | Verdict |
|-----------------------------------------|------|-----|---------|
| Home, employee Jose                     | 6.5  | 7.5 | below 9 |
| Home, HR                                | 7    | 7   | below 9 |
| Home, GM                                | -    | 7   | below 9 |
| Home, team manager Arjun                | -    | 7.5 | below 9 |
| Home, IT                                | -    | 7.5 | below 9 |
| Bottom bar, More and the section pages  | -    | 6   | below 9 |
| Payslip                                 | 8.5d | 8   | below 9 |
| Why this number (overtime)              | 7.5d | 8.5 | below 9 |
| Why this number (net pay, employee)     | -    | 6.5 | below 9 |
| Leave request                           | -    | 6.5 | below 9 |
| Expenses and New claim                  | -    | 7   | below 9 |
| My time card                            | -    | 7.5 | below 9 |
| Documents to sign and sign sheet        | 6.5  | 7.5 | below 9 |
| Help and Policy answers                 | -    | 6.5 | below 9 |
| Pay run: Review                         | -    | 8   | below 9 |
| Pay run: Fix with IBAN entry            | -    | 7.5 | below 9 |
| Sign-off and stamp (GM)                 | -    | 7.5 | below 9 |
| Pay step                                | -    | 7.5 | below 9 |
| People list and profile                 | -    | 6.5 | below 9 |
| Reports index and a dashboard           | -    | 7   | below 9 |
| Hiring request (manager)                | -    | 6.5 | below 9 |
| Command palette                         | -    | 8   | below 9 |
| Avatar menu and notifications           | -    | 7   | below 9 |
| Dark mode                               | -    | 8.5 | below 9 |
| Hide amounts                            | -    | 8   | below 9 |
| **Overall phone**                       |      | 7.3 |         |

"d" marks a desktop score from the last round, given for reference
only.

Notes on the three scores the owner tracks:

- **Home Jose, 6.5 to 7.5.** The pass-style figure, the dropped name
  and the single primary were all done. What holds it back:
  - The h1 and the card say "arrives 30 Oct" twice.
  - Leave is still a second bordered card.
  - "To do" (Sign 3 documents) is below the fold.
  - Request leave expands an inline form under the fold instead of
    opening a sheet.
- **Home HR, 7 to 7.** The top screen is good: statement, figure,
  "Enter bank details", the step and "Waiting for you". But it carries
  everything below it, and it sits 16px lower than the employee and
  manager Homes (h1 at y145 against y129).
- **Documents to sign, 6.5 to 7.5.** Done since last round:
  - ink radios;
  - one-row cards with a Sign button;
  - a folded fingerprint;
  - "Signed" as the toast;
  - the document set in the text face.

  What holds it back:
  - The title still wraps to two lines.
  - The sheet has no sticky action.
  - Draw mode still shows the typed-name field.
  - The signed history runs to 2,800px of full 64-character
    fingerprints.

## 2. Per screen: the three most visible flaws and the fix

All paths are under `apps/web/src/`.

### Home, employee Jose (`#/home`), 7.5

1. **The h1 and the card repeat each other.** The h1 says "Your October
   pay arrives on 30 Oct." and the card under it says "Arrives 30 Oct".
   - Fix: the h1 becomes "Good morning, Jose" (or just the date line)
     and the card keeps "Arrives Friday, 30 Oct".
   - Where: `home/EmployeeHome.tsx`.
2. **Request leave opens an inline form below the fold.** It is a
   second bordered card, and Send and Cancel are 36px.
   - Fix: open `timeoff/RequestSheet.tsx`, the bottom sheet My leave
     already has, from this button too. Fold "Annual leave left" into
     one row of an inset "Time off" group: "22½ days left", with a
     chevron.
   - Where: `home/EmployeeHome.tsx` and `home/LeaveForm.tsx`.
3. **"To do: Sign 3 documents" sits at y≈760, under the bottom bar
   edge.** The empty "Your requests" block ("No requests yet. Leave you
   ask for shows here, with who decides it.") sits above it.
   - Fix: order the page as pay card, then To do, then Time off. Hide
     "Your requests" when it is empty.
   - Where: `home/EmployeeHome.tsx` and `home/RequestList.tsx`.

### Home, HR (`#/home`), 7

1. **5,650px and twelve sections on a phone.**
   - Fix: on narrow screens, Home shows the hero, Waiting for you
     (three rows), To do (three rows) and one "More on Home" link. Move
     the rest (tiles, net-pay chart, "October against September",
     Decisions, Setup to confirm, Documents expiring, Notices,
     Departments) to the dashboard or behind that link.
   - Where: `home/Home.tsx`, using `home/usePhone.ts`.
2. **A 56px dead band above the h1** (y145, against y129 on the
   employee and manager Homes). The pension note also sits mid-hero as
   a two-line paragraph.
   - Fix: one top padding for every Home. The pension note becomes one
     line, "Pension not included. Why", like Review.
   - Where: `home/PayRunHero.tsx` and `home/PayRunHero.module.css`.
3. **The tile row is a horizontal carousel whose second tile is cut
   at the edge.** "Nobody / Off in the next..." shows no scroll cue,
   and the 0-value tile is still the big word "Nobody".
   - Fix: stack the two tiles as rows in one inset group: "14 UAE
     nationals of 30" and "Nobody off this week · next: Rafiq, 16 Nov".
   - Where: `home/PeopleStrip.tsx`.

### Home, GM, 7

1. **The hero's primary is a full-width disabled "Sign off October
   pay"**, followed by a three-line paragraph explaining why.
   - Fix: when blocked, no button. Show one line, "Waiting for 2 bank
     details", with the dot. The ink button appears when sign-off is
     possible.
   - Where: `home/PayRunHero.tsx`.
2. **A wrong label.** The row reads "Arjun Menon · Leave · Crew
   overtime for 3 people, 3 November": crew overtime is labelled
   "Leave". `KIND[a.kind] ?? "home.kindLeave"` has no entry for that
   kind, so it falls back.
   - Fix: add the crew-overtime kind to the map (the `home.kindOvertime`
     key exists).
   - Where: `home/WaitingList.tsx`.
3. **After sign-off, the stamp is wedged between the figure and its
   caption** inside the hero card, and the stamp time equals the
   preparation time (both "27 October 2026 at 09:30").
   - Fix: the stamp goes under the caption. Give the GM's demo sign-off
     its own later demo-clock time (for example 11:05).
   - Where: `home/PayRunHero.tsx` and the demo clock in `demo/`.

### Home, team manager Arjun, 7.5

1. **Decline and Book are 79x36 and 64x36**, side by side on the left,
   and "Book" is an odd verb for approving.
   - Fix: 44px buttons, full-width halves on the phone. Use "Approve"
     (key `approve` in `i18n/en/timeoff.ts`).
   - Where: `home/ManagerHome.tsx` and `i18n/en/timeoff.ts`.
2. **Duplicate names in the clash line.** After two requests from the
   same person, the line reads "Same days as Jose Reyes (16 Nov – 17
   Nov) and Jose Reyes (16 Nov – 17 Nov)".
   - Fix: deduplicate by person and range.
   - Where: the clash text in `home/ManagerHome.tsx`, or the time-off
     model it calls.
3. **"Team today" rows** are a 26px-tall name link plus three text
   lines each, and only the first name is underlined.
   - Fix: each row is a 44px list cell: name, then a status dot and the
     time on one line, with a chevron. No underline.

### Home, IT, 7.5

1. **"API keys" is a grey card nested inside a white card.** It is the
   only nested surface on any Home.
   - Fix: the same tile style as "Last access review".
   - Where: `home/ItHome.tsx` and `home/ItHome.module.css`.
2. **The audit-chain card's explanation runs under the bottom bar**
   before the "Check the chain" button.
   - Fix: put the button directly under "58 entries · Not checked yet"
     and fold the sentence behind "How this works".
3. **To do is four tall cards.** The "Later · Mark done" line sits
   alone on its own row in each.
   - Fix: put the status and "Mark done" on the due line.
   - Where: the To do list component under `home/`.

### Bottom bar, More and section pages (`#/s/*`), 6

1. **The tabs open signposts.**
   - Employee: Pay (`#/s/pay`) is one row, "My payslip". Time is
     "Leave requests, Leave encashment, My time card". Requests is
     three rows.
   - HR: People opens a 3,125px index, not the list.
   - Fix: a tab with one destination goes straight to it:
     - Pay: the latest payslip, with past months listed below.
     - Time: the time card, with leave as a segment.
     - Requests: My requests, with a "New" button.
     - HR People: the people list.

     Keep the index only where there are two or more real
     destinations, and show it as segments inside the page.
   - Where: `shell/TopBar.tsx` (`PhoneTabs`), `shell/SectionPage.tsx`
     and `nav/groups.ts`.
2. **More for HR and the GM is about 85 rows over 4,586px**, under
   uppercase eyebrows ("PAY REPORTS"). The GM sees all of Setup,
   including API keys, Webhooks and the Retention run.
   - Fix: More shows the 8 to 10 places the role uses, with Search at
     the top. Reports and Setup each become one row that opens their
     own index. Group labels go to 13px sentence case.
   - Where: `shell/SectionList.tsx` and `shell/SectionList.module.css`.
3. **The active tab can be wrong.** The manager's hiring form
   (`#/people/hiring/requests/new`) lights up **Pay**, and the
   employee's payslip at `#/people/emp-017/payslip` shows the
   breadcrumb "Jose Reyes / October 2026 payslip" instead of "My
   payslips".
   - Fix: `wordOfRoute` maps hiring to Requests for the manager. Use
     the "My payslips" crumb when viewer = subject.
   - Where: `shell/TopBar.tsx` and `people/Payslip.tsx`.

### Payslip (`#/people/emp-017/payslip`), 8

1. **Every line carries a dotted underline**, including Basic and
   Housing, which have no derivation, so the cue is texture again.
   - Fix: underline only Overtime, Gross and Net.
   - Where: `people/Payslip.tsx`.
2. **"Print" is the only action** (a grey 72px box) and "How net pay is
   worked out" is a link under it.
   - Fix: one row with "Share PDF" (secondary) and "Why this number"
     (the Home pill). Print is wrong on a phone.
3. **"Net pay by month" is still six near-equal bars.**
   - Fix: a list. Show the change only when it is not zero.

### Why this number, 8.5 (overtime) and 6.5 (net pay)

1. **The net-pay explain on the employee payslip says nothing new.**
   - It shows Gross 12,450, then deductions 0, then net 12,450.
   - The title "Net pay", the label "Net pay" and the sentence "Net
     pay: AED 12,450.00." repeat one another.
   - Fix: when deductions are 0, the steps are Basic, allowances and
     overtime to Gross. The header shows the figure once, with the
     title as its label.
   - Where: `components/explain/Explain.tsx`.
2. **The overtime units don't match.** The summary says "360 minutes",
   the step says "6 hours", and 33.33 x 6 x 1.25 = 249.98 is shown as
   250 with no rounding line.
   - Fix: use hours everywhere, and add the step "Rounded to the
     nearest fils: AED 250.00" (or show the exact hourly rate).
3. **The sheet has no grabber**, its close button is at the top right,
   and it covers the ribbon.
   - Fix: a 36x5 grey grabber with drag-to-dismiss. Keep the close
     button.
   - Where: `components/explain/Explain.module.css`.

### Leave request, 6.5

1. **There are two different forms.** Home expands an inline form below
   the fold (`home/LeaveForm.tsx`). My leave opens a separate inline
   card.
   - Fix: one bottom sheet (`timeoff/RequestSheet.tsx`) from every
     entry point, with Send pinned at the bottom of the sheet above the
     safe area.
2. **Send request and Cancel are 113x36 and 58x36.**
   - Fix: a full-width 50px Send, with Cancel as the sheet's close
     button.
3. **"Annual leave left" does not change while you edit dates.**
   - Fix: show "Uses 2 days · 20½ left after" live under the dates. The
     data exists: the list already shows "2 working days".

### Expenses (`#/me/expenses`) and New claim, 7

1. **The empty list still shows a search box, the All 0 / Waiting 0 /
   Decided 0 segments and "0 of 0".**
   - Fix: when the list is empty, show only the empty state with a
     "New claim" button.
   - Where: `home/extra/MyExpenses.tsx`.
2. **"New claim" is a 44px button at the h1's right, top of the
   screen.** On a phone it belongs at the bottom of the empty state.
3. **The claim sheet's "Send claim" is 36px and left-aligned.**
   - Fix: a full-width pinned button. Put the "Claims up to AED
     1,000..." note under Amount, at 13px, on one line or two.

### My time card (`#/me/timecard`), 7.5

1. A search box and three segments over 19 identical rows.
   - Fix: drop search. Show segments only when there are late or
     missing days, as "1 late".
   - Where: `time/extra/MyTimeCard.tsx`.
2. "Correct" is a small grey text link at the far right of each row.
   - Fix: tapping the row opens the correction sheet.
3. Each row takes four lines (date, "Present", times, hours).
   - Fix: "27 Oct · 08:03–17:03 · 8 h" on one line, with the state dot
     at the start.

### Documents to sign (`#/me/sign`) and the sheet, 7.5

1. **The Sign action is at the very end of a long full-screen
   scroll**, with "Decline" beside it at equal weight.
   - Fix: a sticky bottom bar in the sheet with Sign (ink, full width,
     50px). Move Decline into the sheet's "..." or a quiet link above
     the bar.
   - Where: `people/esign/Sign.tsx` and `people/esign/esign.module.css`.
2. **Draw mode still asks for the typed name.** The pad is a dashed box
   with no "Sign here" baseline, and Sign is enabled without a name.
   - Fix: in draw mode, hide the name field and put a baseline with
     "Sign with your finger" in the pad. Sign is enabled once there is
     a stroke and the box is ticked.
3. **"Signed or declined" expands every signed paper** with its full
   stamp and a 64-hex fingerprint. The page is 2,800 to 3,370px long.
   - Fix: one row per signed paper: name, "Signed 17 Jan" and a
     chevron. The stamp shows on tap.
   - The title should be the document name only ("Code of conduct"), so
     it fits on one line.

### Help (`#/me/help`) and Policy answers (`#/me/policies`), 6.5

1. **The More label "Policy answers" opens a page titled "Ask about a
   policy"**, with a 4-line paragraph on how matching works ("no model
   reads or writes the answer"). That is system talk.
   - Fix: title the page "Policy answers". Cut the paragraph to one
     line: "Answers quote the policy and its section."
   - Where: `me/policies/Policies.tsx`.
2. **Help is 3,276px of always-open cards.**
   - Fix: a list of questions. Each opens its steps in a sheet.
   - Where: `me/MyHelp.tsx`.
3. Help and Policy answers are two search boxes for the same need.
   - Fix: one "Ask" field at the top of Help that searches both.

### Pay run: Review (`#/pay-run/review`), 8

1. **The run bar stacks under the ribbon and the top bar** (153px of
   sticky).
   - Fix: on the pay run, on phones, the top bar collapses on scroll
     and the run bar takes its place. The ribbon scrolls away.
   - Where: `shell/TopBar.module.css` and `payrun/RunBar.module.css`.
2. **The change rows** in "What changed since September" use an en
   dash for "no change" next to amber "In the file: IBAN typo", and two
   amounts per row (the change and the total).
   - Fix: show the change only. The total shows on tap.
3. **The intro "Every total is the sum of the payslips, set beside
   September."** is two lines of 17px under the h2.
   - Fix: cut it. The figures say it.

### Pay run: Fix and IBAN entry (`#/pay-run/fix`), 7.5

1. **Every IBAN action is 36px:** Save and check, Fill from bank letter
   and Cancel. The error appears under Save, below the fold.
   - Fix: 44px. Put the error directly under the field (it already
     turns red) and scroll it into view.
   - Where: `home/IbanForm.tsx`.
2. **Keyboard imitation: 153px of sticky header over a short visible
   area.** With the field focused, only the run bar and about 120px of
   page remain.
   - Fix: while an input inside `main` has focus on a phone, hide the
     ribbon and collapse the top bar. Listen to `visualViewport`
     resize, and drop the bottom bar so it does not float.
   - Where: `App.tsx` and `shell/TopBar.tsx`.
3. **After a save the row collapses, leaving a blank band** for about
   300ms (frame 2 of the burst). The toast then runs to three lines:
   "IBAN entered for Priya Nair. The salary file was checked again and
   the pay joins it."
   - Fix: animate the row's height to 0 together with the chip. Shorten
     the toast to "Priya Nair is in the salary file".

### Sign-off and stamp, GM (`#/pay-run/approve`), 7.5

1. **The only sign-off control is the 72x44 header button, top
   right.** It is the least reachable spot, and there is no
   confirmation.
   - Fix: put a full-width "Sign off AED 933,730.94" bar at the bottom
     of the step, above the tab bar. Ask once in a sheet: "6 checks
     not reviewed. Sign off anyway?".
   - Where: `payrun/ApproveStep.tsx`.
2. **The stamp time equals the preparation time** (both 09:30). The
   stamp is right, but the two times read as the same minute. Use the
   same demo-clock fix as the GM Home.
3. **HR's header shows "Waiting for Khalid Al Nuaimi"** at 13px, right
   aligned, with no button. That is good. The step's own body still
   says "Not decided yet" in a third line under the name.
   - Fix: drop the third line. "Waiting for sign-off" already says it.

### Pay step (`#/pay-run/pay`), 7.5

1. **The 56px "908,430.94" crowds the card's right edge** next to the
   SIF icon (the .94 reaches about x380 of 393).
   - Fix: on phones, set the figure in the 48px display token, or drop
     the icon into the label row.
   - Where: `payrun/PayStep.tsx`.
2. "The file in brief" repeats the people count, total and bank from
   the hero.
   - Fix: keep the bank, the date and the file name only.
3. "Download" sits disabled in the header before sign-off.
   - Fix: use the plain text "After sign-off", as the HR sign-off
     header does.

### People list (`#/people`) and profile (`#/people/emp-017`), 6.5

1. **The profile header breaks.** The 64px monogram overlaps the
   "October 2026 payslip" button and the "..." under it at 360, 393 and
   430. The h1 sits at x92 beside the disc while the buttons wrap
   below it.
   - Fix: stack the monogram, name and role, then one row of actions
     at full width.
   - Where: `people/Profile.tsx` and `people/Profile.module.css`.
2. **Section headings** ("Open items", "Pay", "Employment") sit at x24,
   off the 16px column. "Overtime above the daily limit" appears twice,
   in "Open items" and again in the grey "Next" card.
   - Fix: headings on the column. Drop the "Next" card when it repeats
     an open item.
3. **The list puts three text lines under every name**: staff number,
   role and department, then site.
   - Fix: name, then "Role · Department" on one line. Show the staff
     number only in search results.
   - Where: `people/PeopleList.tsx`.

### Reports (`#/reports`) and the HR dashboard, 7

1. **The Reports index opens with "Ask for a report"**: a field, a
   button, a two-line note and four suggestion chips. The first report
   is at y≈690.
   - Fix: the list first. Ask becomes the search field at the top.
2. **The dashboard's lower half is a "Now / Compared with / What it
   tells you" table rendered as cards.** That is about 1,400px of
   repeated labels.
   - Fix: on phones, show only the four tiles, the nationality bar and
     the department list. The measures table becomes a "All measures"
     row.
3. **The page-level "..." is a 44px grey square at the h1's right.**
   - Fix: a ghost icon button aligned to the h1 baseline.

### Hiring request (manager), 6.5

1. **The list page puts "Request a hire" between the h1 and the
   lede**, then four stat tiles (three are 0), a search box and a
   two-row segment control, all before the single request.
   - Fix: the request list, then a full-width "Request a hire" at the
     bottom. Drop the tiles under five requests.
   - Where: `people/hiring/RequestList.tsx`.
2. **The form is 2,765px** with eight native selects, and the
   Department select is disabled grey.
   - Fix: group it into "The position" and "Why" steps, in a sheet
     with a pinned "Send to HR". Show the fixed department as text, not
     a disabled select.
   - Where: `people/hiring/RequestForm.tsx`.
3. **The active tab is wrong** (Pay). See the bottom bar section.

### Command palette, 8

1. It anchors at the top. That is fine on a laptop and out of thumb
   reach on a phone.
   - Fix: open as a bottom sheet with the field at the bottom on
     phones.
   - Where: `shell/CommandPalette.tsx` and
     `shell/CommandPalette.module.css`.
2. Results wrap: "Open issue: / Jose Reyes", with the detail on two
   lines on the right.
   - Fix: the name as the title and the issue as the subtitle.
3. "View as Employee" is the first result for "jose". Good for the
   demo, but it ranks above the person.

### Avatar menu and notifications, 7

1. **Notifications sit inside the avatar menu.** The label wraps:
   "Notifications, 9 / unread".
   - Fix: a bell in the top bar next to search, with the dot on it, not
     on the avatar.
   - Where: `shell/TopBar.tsx` (`NotificationsButton` already exists
     for desktop).
2. The notifications sheet is full-screen with no "Mark all read" and
   no grouping by Today and Earlier.
   - Where: `home/inbox/Notifications.tsx`.
3. The menu stays open after toggling "Hide amounts", so the result is
   hidden behind it.
   - Fix: close it on toggle.
   - Where: `shell/RoleMenu.tsx`.

### Dark mode, 8.5

1. The ribbon is black on a near-black page, so it merges with the
   top bar.
   - Fix: lift the ribbon one grey step in dark.
2. The disabled "Fix 2 first" header button reads as a dim block.
   - Fix: use the plain text, as on Sign-off.
3. The sign sheet checkbox is a mid-grey square that reads disabled.
   - Fix: `accent-color: var(--color-ink)` also on checkboxes, with a
     visible border in dark.

### Hide amounts, 8

1. The employee figure becomes "AED" over six dots that are not
   aligned to the figure's baseline.
   - Fix: use one dot run at the figure's size, baseline-aligned.
   - Where: `ui/Money.tsx`.
2. The h1 still says when pay arrives. That is fine. The Why sheet was
   not checked under hide.
3. The setting lives only in the avatar menu. The checklist is met, so
   no change is needed.

## 3. Phone checks

| Check | Result |
|-------|--------|
| Horizontal overflow at 360, 393 and 430 | Pass on every screen captured |
| Inputs at 16px or more | Pass (the only sub-16 controls are radios and checkboxes) |
| Tap targets at 44px or more | Fail on named controls: leave Send and Cancel (36), Decline and Book (36), Save and check, Fill from bank letter and Cancel (36), claim Send (36), the "Why this number" pill (32). Pass: Open payslip, Request leave, the tab items (75x52), the role button, search, group tabs, payslip amounts, sheet Sign, Decline, Clear and close. |
| Safe areas | CSS uses `env()` on the bar, sheets, toasts and the explain sheet; not verifiable in Chromium |
| `100dvh` or `svh` | Used on sheets and the shell; `CommandPalette` keeps a `100vh` fallback line before the `dvh` line (fine) |
| Overscroll | `overscroll-behavior: none` on the page, `contain` on sheets: pass |
| Finger signature | The pad is an SVG with `touch-action: none`: pass |
| Hover only in `@media (hover: hover)` | 56 of 61 `:hover` rules are guarded; the rest were not checked |
| Sticky chrome budget | Fail on the pay run: 153px on top and 61px at the bottom (25%) |
| Palette | Pass: no stray hue. States carry words. Amber "Draft: the file is final..." on Pay is a state with words. |
| Type sizes seen | 12, 13, 15, 17, 22, 28 and 56px. Off-scale: 19.89 (More), 25.5 (section page counts) and 26.4 line-heights. 14px has gone from the phone. |
| h1 | Group pages 22/28 at y145. Section indexes 28/42 at y113. Employee, manager and IT Home 22/26.4 at y129. Pay run 17px sticky. Still four title systems on the phone. |
| Loading states | The app is synchronous. The lazy-chunk fallback is a blank `.cover`. Charts draw on scroll (a full-page capture shows them empty until scrolled; on a real scroll they draw). |
| Motion | The Why sheet slides up with its rows staggered; the IBAN chip flies to the salary file; the sign stamp and toast land. With reduced motion, the sheet appears without the slide. |
| Console errors | None in any run |

## 4. The 15 changes that would raise the phone score most

Ranked by expected gain on the phone overall. **Q** means quick (under
half a day), **S** means safe (no flow or data change).

| # | Change | Files | Q | S |
|---|--------|-------|---|---|
| 1 | **Tabs go to things, not signposts.** Employee: Pay opens the latest payslip, Time opens the time card, Requests opens My requests. HR: People opens the list. A section index only where there are 2+ real places, as segments. | `shell/TopBar.tsx` (`PhoneTabs`), `nav/groups.ts`, `shell/SectionPage.tsx` |  | S |
| 2 | **Phone Home for HR and GM is three blocks**: hero, Waiting for you, To do, plus a "More on Home" link. Everything else moves to the dashboard or behind the link. The page drops from 5,650px to about 1,600px. | `home/Home.tsx`, `home/usePhone.ts` |  | S |
| 3 | **44px everywhere on the money path**: leave Send and Cancel, Decline and Book, the IBAN actions, claim Send, the Why pill. One `min-block-size: 44px` on the shared button under `pointer: coarse`. | `ui/` button styles, `home/IbanForm.tsx`, `home/ManagerHome.tsx`, `home/LeaveForm.tsx` | Q | S |
| 4 | **Primary actions pinned in the thumb zone.** A sticky bottom action bar for the GM sign-off (with a one-time "6 checks not reviewed" confirmation), the sign sheet's Sign, the leave sheet's Send and the claim's Send. | `payrun/ApproveStep.tsx`, `people/esign/Sign.tsx`, `timeoff/RequestSheet.tsx`, `home/extra/MyExpenses.tsx` |  |  |
| 5 | **Collapse the chrome.** The ribbon scrolls away. The top bar hides on scroll-down on the pay run, so the run bar takes its place. While an input has focus, the bottom bar and ribbon hide (`visualViewport`). | `shell/TopBar.tsx`, `shell/TopBar.module.css`, `payrun/RunBar.module.css`, `App.tsx` |  |  |
| 6 | **One leave sheet from every entry point** (Home, My leave, Time), with live "uses 2 days · 20½ after". | `home/EmployeeHome.tsx`, `home/LeaveForm.tsx`, `timeoff/RequestSheet.tsx` |  | S |
| 7 | **Sign sheet finish.** A one-line title (document name only). Draw mode hides the name field and shows a "Sign with your finger" baseline. Signed papers collapse to one row each. | `people/esign/Sign.tsx`, `people/esign/ToSignCard.tsx`, `people/esign/esign.module.css` | Q | S |
| 8 | **Fix the profile header overlap** at every phone width: stack the monogram, then name and role, then the action row. Headings on the 16px column. Drop the duplicate "Next" card. | `people/Profile.tsx`, `people/Profile.module.css` | Q | S |
| 9 | **More, trimmed per role.** 8 to 10 rows. Reports and Setup as one row each. The GM does not see Setup internals. No uppercase eyebrows. | `shell/SectionList.tsx`, `shell/SectionList.module.css`, `nav/groups.ts` |  | S |
| 10 | **Employee Home order and copy.** No repeated "arrives". To do second. Hide the empty "Your requests". Time off as one inset row. | `home/EmployeeHome.tsx`, `home/RequestList.tsx` | Q | S |
| 11 | **Copy and label bugs.** Crew overtime labelled "Leave" on GM Home. Duplicate name in the manager's clash line. "Book" becomes "Approve". The stamp time equals the preparation time. "Ask about a policy" against "Policy answers". | `home/WaitingList.tsx`, `home/ManagerHome.tsx`, `i18n/en/timeoff.ts`, `demo/` clock, `me/policies/Policies.tsx` | Q | S |
| 12 | **Why this number, net pay**: when deductions are 0, show how gross is made. Overtime in hours throughout, plus a rounding step. A grabber on the sheet. | `components/explain/Explain.tsx`, `components/explain/Explain.module.css` | Q | S |
| 13 | **Active tab and breadcrumb correctness**: hiring lights Requests, not Pay; "My payslips" crumb for your own payslip. | `shell/TopBar.tsx` (`wordOfRoute`), `people/Payslip.tsx` | Q | S |
| 14 | **Empty-list discipline**: no search, segments or "0 of 0" on empty or tiny lists (expenses, time card, hiring, the stat tiles). | `home/extra/MyExpenses.tsx`, `time/extra/MyTimeCard.tsx`, `people/hiring/RequestList.tsx`, the list template in `ui/templates` | Q | S |
| 15 | **A notifications bell in the top bar on phones**, a Today and Earlier grouping, and "Mark all read". The menu closes on toggling Hide amounts. | `shell/TopBar.tsx`, `home/inbox/Notifications.tsx`, `shell/RoleMenu.tsx` | Q | S |

Quick and safe ones to do first, in the time before the meeting: 3, 7,
8, 10, 11, 12, 13, 14 and 15. Together they lift:

- Home Jose to about 8.5;
- Documents to sign to about 8.5;
- the profile to about 8;
- the overall phone score to about 8.

Items 1, 2 and 4 are the structural ones that take the phone to 9.
They also carry the most risk for the e2e gate, since specs navigate
by tab and by Home sections.

Expected phone overall after all 15: about 9.
