# Walkthrough walk-d: cross-cutting quality (all seats, all tenants)

Build under test: http://127.0.0.1:4440/ (read-only), fixes verified on
http://127.0.0.1:4444/ (this worktree, branch
`worktree-agent-a0a3e52e767435deb`). Chromium and WebKit (Playwright).
Scripts: /tmp/claude-0/walk-d/*.cjs. Screens: /tmp/claude-0/walk/walk-d/.

## Verified counts per check

| # | Check | Verified |
|---|---|---|
| 1 | Routes rendered, 14 seats, default tenant | 1,723 seat-route loads (353 unique routes) plus 1,761 record/detail routes opened as HR = 3,484 loads. 0 blank, 0 console or page errors, 0 failed requests, 0 sideways scroll at 1440. Tenants najma and mirsal: HR, GM, IT, Employee seats (about 830 loads each): 0 flagged. |
| 1 | Dead clicks | 1,497 clicks on 35 screens each for HR (593), GM (348), Employee (178), Manager (202), IT (176): 0 dead after the fix (1 real: Warnings tab covered on Absences, fixed). Link targets: 3,484 hash routes opened, none missing. |
| 2 | Hide amounts | 5 seats scanned on every route (HR 323, GM 319, Employee 75, Manager 104, Finance 108) with Hide on, covering text, aria-label, title, SVG text, input values: 0 amounts (only rating, unit and policy constants). IT seat, 102 routes, Hide off: 0 pay. Command surface, 15 queries x 4 seat states: 0 figures (control: Hide off shows the figure). 93 routes with downloads re-run with Hide on (181 files): 1 leak found and fixed (IT report CSV). |
| 3 | Arabic | 5 seats x 25 screens = 125 screens: dir=rtl on all, no sideways scroll, rail on the right wherever a rail exists. 3 Arabic PDFs opened and looked at. See A1 to A4. |
| 4 | Accessibility | axe-core 4.14 (wcag2a/aa, 2.1, 2.2 aa, best-practice): HR 40 screens x Paper, Ink, Sunlit + 5 states (command surface, display menu, bell, All pages, role menu); Employee, Manager, IT 15 screens x 3 themes + states; HR in Arabic. Colour contrast: 0 violations in all three themes. 6 other rules found and fixed (D6 to D11); re-run on the fixed build: 0. Keyboard walk done. 200% zoom: no sideways scroll on Home, Review, Sign off. Reduced motion: figure and chart present at once. |
| 5 | Motion and CLS | CLS on 10 route changes and 5 cold loads. |
| 6 | Performance | Cold load, bundle, long tasks measured. Lighthouse not run (the devtools tool excludes performance). |
| 7 | Downloads and PDFs | 181 files opened as HR: 88 PDF, 4 xlsx, 5 csv, rest repeats; valid headers, text extracts, no `?` glyphs, letterhead on every PDF. Arabic: 17 files. |
| 8 | WebKit | Home, Review, Sign off, People, profile, Time off, command surface, request form, on iPhone 14 and a 1440 desktop WebKit. |

## Findings

| id | role/tenant/device | route | what I did | expected | actual | severity | status |
|---|---|---|---|---|---|---|---|
| D1 | HR, GM, Manager, Employee and 10 more seats, 1440 | `#/absence`, `#/absence/balances`, `#/absence/person/*`, `#/paypolicy`, `#/fleet/report`, `#/fleet/mine`, `#/it/report`, GM `#/people/papers/expiring`, `gov-letters`, `waiting` | Opened each, clicked every control | Page inset like every other, title below the area tabs | Page flush to the left edge, title drawn over the tab strip, "Leave balances" button over the "Warnings" tab (dead click) | major | fixed 5ec1c41f, verified |
| D2 | HR, Hide on | `#/it/report` | Hide amounts on, Download CSV | No figure | File held "Committed to equipment,1770.00" | major | fixed 8b6422e2 |
| D3 | HR, Arabic, desktop | `#/home` | Arabic on | Trend line runs with its points and month names | Line drawn left to right while points and month labels ran right to left: October dot floating, line not joined to it; month names English | major | fixed 8b6422e2, verified |
| D4 | All, cold load, desktop | `#/home` | Layout-shift observer | CLS under 0.1 | 0.094 (hidden boot message held 120 px of flow); pay run 0.125 | polish | fixed 39a7e3b9: 0.0005 and 0.031 |
| D5 | All | shell | Tab from page top | A skip link | None; 10 stops before the page | minor | fixed 39a7e3b9 |
| D6 | HR, Manager, IT | `#/people` | axe | Valid list | 93 nested-interactive (option rows hold buttons) | minor | fixed, verified 0 |
| D7 | All | Home, People | axe | Name holds the visible text | Button named "Ask" but reads "Ask a question about your records" | minor | fixed |
| D8 | HR | `#/pay-run/approve` | axe | Valid description list | div inside dl | minor | fixed |
| D9 | HR | `#/hirepol` templates | axe | 24 px targets | 22.5 px | polish | fixed |
| D10 | IT | `#/it/assets`, My equipment | axe | Label starts with the visible text | "Mark ZB-LAP-1000 returned" vs "Mark returned" (54 per theme) | minor | fixed |
| D11 | Anyone | `#/intel/report` | axe | An h1 | None | minor | fixed |
| D12 | HR, Employee, Manager, IT, Arabic | 125 screens | Arabic scan | Arabic | See A1 | blocker for any "Arabic" claim | open |
| D13 | HR, Arabic | PDFs | Payslip, summary, files | Arabic throughout | See A3 | minor | open |
| D14 | All, first load | `#/home` | Network | Light first load | One 3.6 MB (1.07 MB gzip) chunk holds every view; about 1.8 MB gzip for Home; 4 long tasks, 543 ms total (largest 329 ms) on desktop | major on a slow link, polish on a LAN | open (per-view code splitting) |
| D15 | HR | `#/s/requests` | Opened | A page | Heading and one link only (35 characters) | polish | open |
| D16 | 9 non-HR seats | `#/absence/person/emp-017` | Opened | A wall with a heading and way back | One grey line, no heading, no back link | polish | open |
| D17 | Any | People filter chips | Arrow keys | Arrow moves between tabs | role "tab" without arrow keys | polish | open |
| D18 | HR, iPhone 14 | Home | Looked | Dot between "Net pay to 31 people" and "pays on 30 Oct" in line | Dot drops below the line on wrap | polish | open |
| D19 | HR, iPhone 14 | request sheet | Looked | Focus ring inside the screen | Close button ring clipped at the right edge | polish | open |
| D20 | HR | `#/ledger/export` | Opened | A file | Both downloads disabled ("No journal is posted in these dates") until the run is paid; a client may ask | polish | by design |
| D21 | HR | Ledger, Pay, Time tab strips | Looked | A cue that tabs scroll | Last tab clipped ("Perio") | polish | open |

### Arabic detail

- A1. Screens mostly English with Arabic on (more than half Latin letters), of 25 each: HR 13, Manager 13, IT 12, **Employee 19**. Whole screens still English: HR person record (all tabs), Review's Fix and Pay steps, Time off, Who signs, Messages, What-if, Liability, Fleet, Documents expiring, OKR, Policies, Org chart; Employee Home, Requests, Ask, Clock, Attendance, Tasks, Schedule, Expenses, KPIs, Help, Calendar, Appraisal; Manager and IT Home, IT requests and assets. Arabic throughout: shell, HR Home, People list, payslip, Review, Sign off, Reports, Absences, Setup index, Ledger journals, My payslips, leave, profile, documents.
- A2. Even on Arabic screens: pay-run labels such as "Net pay, whole run" inside Arabic text, job titles ("General manager") beside Arabic, change reasons ("Left", "Joined, sick day unpaid", "Loan deduction") from the data package, the "Log arrival" and "Messages" chips, status words (On track, Not applicable). Person names are Latin (allowed).
- A3. Arabic PDFs (payslip, summary, files): right to left and shaped correctly (page 1 of each looked at). Left in English: the letterhead address block and "Human resources and payroll", the payslip's "How net pay is worked out" sentence and step table, the "Fictional demo data" footer.
- A4. No digits setting in the display menu (language and theme only); numerals are Western digits in Arabic.
- Recommendation: say Arabic covers the shell, HR Home, People list, payslip and pay run, and show only those; do not open the Employee seat in Arabic.

### Performance, motion, keyboard, WebKit

- Desktop cold load (localhost): first paint 784 ms, largest paint 1,132 ms, first heading 817 ms; iPhone 14: 692 and 1,016 ms. A real link adds the download: about 1.8 MB gzip (route chunk 1,072 KB, stage 146 KB, fonts 158 KB, index 92 KB, company 74 KB, adapter 68 KB, CSS 95 KB).
- CLS on route changes: Review 0.13 to 0.17 (the page leaves the rail layout for the focus layout and the content moves left: expected), Reports summary 0.0001, all others under 0.003.
- Reduced motion: Home shows 933,730.94 within 250 ms, nothing animating, chart drawn.
- Keyboard: rail arrows work; Notifications, Why this number and All pages trap focus and return it on Esc; the command surface opens on Ctrl+K and closes on Esc; focus ring is a 2 px solid outline.
- WebKit matched Chromium: page heights within 40 px, headline figures present, no console errors, no sideways scroll; backdrop-filter, :has, dialog, view transitions, container queries, dvh, safe-area env, inert and date input all supported. Caveat: Playwright WebKit is a recent build, not iOS 15.4 (the stated floor). Date inputs show US order (11/02/2026).

## Not fixed and why
D12, D13: translating about 60 screens and the PDF templates is content work, not a defect fix. D14: per-view code splitting is a larger change than a walkthrough fix. D15 to D21: polish.

## Test status
tsc clean. e2e (desktop, against the fixed build): home-people-d, it-requests, arabic-rtl, no-dead-home, pro-share, payrun: pass (39 of 40 in the run); hiring.spec "manager raises a hire" fails identically on the unmodified build 4440 (Home card text hidden), so not from these changes. Unit: arabic-shell passes (a jsdom guard was needed in the people list); arabic-parity fails on `tpl.paperSignedOff` (from commit cd9f7cba, not mine).
