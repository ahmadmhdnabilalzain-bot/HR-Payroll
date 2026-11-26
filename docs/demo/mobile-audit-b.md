# Mobile audit B (read-only; no product code changed)

Build: branch `mob-b` at 6999565, `vite build` then `vite preview` on port
4195. Chromium via Playwright, mobile emulation (isMobile, touch,
deviceScaleFactor 2, iPhone Safari user agent), widths 360, 375, 393 and 430
(height 780). Checklist: `docs/demo/mobile-checklist.md`.

Coverage
- Roles: team manager (Arjun), employee (Jose), IT manager. HR added for the
  IBAN keyboard case only.
- Routes: every static live area `mayOpen` allows for the role (manager 28,
  employee 19, IT 62 from the nav registry), plus `#/`, `#/s` (More),
  `#/s/<word>` for all eight bar words, plus record pages reached from links
  (payslip, people records, overtime, training, tickets). 215 role-routes x 4
  widths = 784 page measurements, 14,290 interactive targets looked at.
- States measured at all four widths for manager, employee, IT and HR:
  command palette (open and typed), role menu, hide amounts on, dark theme
  (via the phone menu), notifications sheet. Employee: payslip, "Why this
  number" panel, leave request sheet, expenses, time card, help, Documents to
  sign with the sign sheet in typed and drawn mode.
- Not covered: real iOS Safari behaviour (rubber-band, keyboard resizing the
  visual viewport, sticky `:hover`). Chromium cannot show a software keyboard;
  the keyboard case below is imitated by shrinking the viewport.

## Totals

| Category | Result |
|---|---|
| 1. Page horizontal overflow | 0 of 784 measurements (and 0 of ~190 state measurements). No widest offender exists. |
| 2. Targets under 44 x 44 | 3 root causes. 1 on every page (search button, 32 x 40); 1 in the palette (rows 40 high); 1 link (22 high, 2 routes). Plus 188 false hits (28 px input inside a 44 px label). |
| 3. Inputs under 16 px | 2 root causes, 4 role-routes (15 measurements): help search box and ticket textarea, both 13 px. IBAN input is 17 px. |
| 4. Hover outside `@media (hover:hover)` | 50 rules in 29 CSS files; 0 uses of `@media (hover: hover)` anywhere. |
| 5. Viewport units, safe area, overscroll, transitions | 0 `transition: all`; `100vh` in 1 place that matters (palette) plus `vh` caps in 3 more; `viewport-fit=cover` missing, so every `env(safe-area-inset-*)` is 0 on iPhone; `overscroll-behavior` set on 2 elements only, none on the page. |
| 6. Cut-off or overlapping text, covered content, console errors | 0 cut-off text (one intended digit roller), 0 overlaps once page-behind-modal hits are removed, 0 targets covered by the fixed bar at scroll end, 0 console errors or warnings, 0 page errors, 0 failed requests. |
| 7. Signature pad and keyboard | Pad: `touch-action: none` works, a finger stroke draws and does not scroll the sheet; a swipe outside the pad scrolls it. IBAN with a short viewport: field scrolls into view, but the fixed header and bar take 144 px. |

## Root causes, ordered by pages affected

### 1. Missing `viewport-fit=cover` makes every safe-area rule dead (all 215 role-routes)
`apps/web/index.html:5` is `width=device-width, initial-scale=1`. Without
`viewport-fit=cover` Safari reports `env(safe-area-inset-*)` as 0, so the
padding the product already wrote does nothing: bottom bar
`src/shell/TopBar.module.css:428`, toast `src/ui/Toast.module.css:63`, page
bottom padding in `src/home/Home.module.css:36`, `src/home/Self.module.css:186`,
`src/people/page.module.css:211`, `src/shell/SectionPage.module.css:7`,
`src/timeoff/timeoff.module.css:251,679`, `src/payrun/PayRun.module.css:936`,
`src/components/explain/Explain.module.css:192`, and others (about 16
declarations). The checklist asks for exactly this. Effect on an iPhone in
Safari tab mode is small (the bar sits above the toolbar); in the
Add-to-Home-Screen app and in landscape it puts the bar under the home
indicator. Also check `scripts/build-offline.mjs` output uses the same meta.

### 2. Search button in the top bar is 32 x 40 (every page, 784 of 784)
`src/shell/TopBar.module.css:113-126` (`block-size: 34px`), `:343-345`
(`min-inline-size: 0` collapses it to the icon, 32 px wide) and `:411-416`
(`min-block-size: 40px`). The coarse-pointer block at `:454-462` lists
`.iconBtn, .langBtn, .roleBtn, .menuItem` but not `.search`, so it never gets
44 x 44. It is the first thing the owner taps to open the palette. Example
route: `#/`. Role button, bell, bottom-bar tabs (61 px bar, 52 px tabs), menu
items and sheet buttons all pass.

### 3. No overscroll containment on the page or on most sheets (all pages)
Only `src/components/explain/Explain.module.css:190` and
`src/home/PeopleStrip.module.css:212` set `overscroll-behavior`.
`src/theme/base.css` sets none on `html` or `body`. The checklist says no
pull-to-refresh or rubber-band that reloads the demo; scrolling past the end
of any dialog (`src/ui/templates/templates.module.css:737` sheet,
`src/timeoff/timeoff.module.css:186` request sheet, the sign sheet, palette
`src/shell/CommandPalette.module.css:1`) chains to the page behind it. The
sign sheet is the worst case: its scroller reported `overscroll-behavior: auto`.

### 4. Hover styles are not behind `@media (hover: hover)` (50 rules, 29 files)
Zero `@media (hover: hover)` blocks exist. On iOS the last tapped element keeps
its `:hover` look until another tap. Rules (file:line): Explain.module.css:42,182;
IssueList.module.css:142; ItHome.module.css:37; MakeUp.module.css:87;
NetTrend.module.css:156; PeopleStrip.module.css:34; inbox.module.css:46,82,231;
pay.module.css:171; RunBar.module.css:112,116; Payslip.module.css:223;
Picker.module.css:22; Profile.module.css:179,217; moves.module.css:114;
page.module.css:61; talent.module.css:122,266; org.module.css:289,319;
team.module.css:62; Pick.module.css:20; Reports.module.css:44; dash.module.css:72;
access.module.css:97; GroupTabs.module.css:34; SectionList.module.css:56;
SectionPanel.module.css:119; TopBar.module.css:85,128,170,255,320;
timeoff.module.css:142,280,456; Toast.module.css:57; button.module.css:48,57,71
(buttons: primary, secondary, quiet); templates.module.css:67,147,188,374,433,808.
Most are colour or underline changes, so nothing is hidden behind hover. Only
`org.module.css:319` and `team.module.css:62` pair it with `:active`; the
others have no pressed state of their own except `.search:active`
(`TopBar.module.css:177`). The ribbon hint is a bare `title`
(`src/shell/TopBar.tsx:27`), which touch cannot show. No `onMouseEnter` or
`onMouseOver` handlers exist.

### 5. Help search box and ticket reply box are 13 px (4 role-routes)
`src/people/requests/requests.module.css:135-144` (`.search`, used by
`src/me/MyHelp.tsx:112`) and `:82-93` (`.reply textarea, .field textarea,
.field input, .field select`) use `font: inherit`, which resolves to 13 px.
Safari zooms the page on focus under 16 px. Routes: `#/me/help` (employee,
manager, IT), `#/me/hr-requests/tk-1041` (employee). The shared templates
(`templates.module.css:256-262, 825-834`) already use `max(16px, ...)`, and the
IBAN input does too (17 px), so this module is the exception.

### 6. Command palette rows are 40 px high, palette caps use `vh` (palette on every page)
`src/shell/CommandPalette.module.css:90-99` `.item { min-block-size: 40px }`
(rows measured 40 high at all widths). `:3` is `calc(100vh - 120px)` and `:4`
`margin-block-start: 12vh`; on iOS `100vh` is the large viewport, so the
bottom of the list can sit under the address bar or keyboard. The panel next to
it already uses `dvh` (`src/shell/SectionPanel.module.css:28`). The search input
inside the palette is 16 px or more (no hit).

### 7. Fixed top bar and bottom bar leave little room when the keyboard is open (IBAN, every form page)
Sticky header `src/shell/TopBar.module.css:14-20` is 83 px (with the demo
ribbon) and the fixed bar `:421-432` is 61 px: 144 px of chrome. With a 440 px
viewport (keyboard up) the IBAN field scrolls into view (top 200, bottom 240),
with 296 px of room. With a 330 px viewport the "Fill from bank letter" and
Cancel buttons sit at 272-316, under the bar (top 269); they are reachable by
scrolling. Inputs have no `scroll-margin`, so Safari's own scroll can leave the
field right under the header. On real iOS the keyboard shrinks only the visual
viewport, so the bar stays hidden behind the keyboard; this was not tested. The
IBAN input has `autocapitalize="characters"` and no `inputmode` (fine, it holds
letters).

### 8. Other viewport units (low)
`src/ui/templates/templates.module.css:1256` `min-block-size: min(1000px, 120vh)`
(letter paper); `src/people/esign/esign.module.css:96` `max-block-size: 40vh`
(document preview); `src/people/talent/talent.module.css:129`
`max-block-size: min(70vh, 720px)` (skills matrix); `100vw` widths in sheets
(`templates.module.css:737`, `timeoff.module.css:189-190`) are fine on phones.
Already correct with `dvh`: `App.module.css:13`, `templates.module.css:739`,
`timeoff.module.css:191-192,664,677`, `Explain.module.css:414`,
`SectionPanel.module.css:28`, `Picker.module.css:47`.

### 9. Time-off overtime record: person link is 22 px high (2 routes)
`src/time/Overtime.tsx:182-183` plain `<a>` in a key-value row, 104 x 22.
Routes: `#/time-off/overtime/ot-6`, `#/time-off/overtime/ot-7` (manager). The same
pattern at `:297` and in other key-value rows should be checked.

### 10. Tap highlight not set globally (all pages, low)
`-webkit-tap-highlight-color` appears only in
`src/people/team/org.module.css:315`. `-webkit-text-size-adjust: 100%` is set
(`src/theme/base.css:8`). Only `button.module.css:16` and `org.module.css:277`
set `touch-action: manipulation`.

### 11. Not a failure: class-less search inputs measure 28 px inside a 44 px label
188 measurements on 12 routes (`#/time-off/attendance`, `#/time-off/register`,
`#/me/expenses`, `#/me/timecard`, `#/me/kpis`, `#/me/hr-requests`,
`#/people/talent/training`, `#/time-off/balances`, `#/time-off/overtime`,
`#/me/cover`, `#/me/team-reviews`, `#/home/notices`). The input sits in
`.searchBox` (`templates.module.css:242-263`, `min-block-size: 44px`), which
focuses it on tap. Treat as passing; the tool listed them to be safe.

## Checks that passed
- Horizontal overflow: none at any width, role or state. Wide tables scroll
  inside their own region.
- Type size: no visible text under 12 px (the checklist floor).
- `transition: all` and `transition-property: all`: none anywhere in `src`.
- Fixed bar vs content: after scrolling to the bottom, no tap target sat
  under the bottom bar on any of the 784 pages.
- Dialogs use `100dvh` and the page uses `min-block-size: calc(100dvh - 82px)`.
- 17 `prefers-reduced-motion` blocks exist; not audited in depth.
- Console: zero errors, warnings, page errors or failed requests across
  all roles, widths and states.
- Hide amounts (value masked, menu item `aria-checked`), dark theme (switched
  via the phone menu) and role switch worked at all four widths, and the
  re-measure of `#/`, `#/s`, `#/me/payslips` in dark with amounts hidden was
  clean on overflow and font size.
- Text overlap: the checker flagged 158 pairs, all of them a page element
  against a bottom-bar label or against the page behind an open modal; none
  between two visible texts.

## Finger signature (item 7 detail)
Sign sheet at `#/me/sign` (`src/people/esign/Sign.tsx:189-218`, SVG pad, class
in `esign.module.css:150-159`). Computed `touch-action: none` on the pad only.
At 375 x 420 the sheet scrolled (scrollTop 658). A touch drag over the pad drew
a path (5 to 116 characters) and the sheet scrollTop and window scrollY stayed
unchanged. A control swipe off the pad moved scrollTop from 658 to 769.
Observations: the pad has `user-select: text` (computed), so a long-press on
it can start a text selection or callout on iOS; `-webkit-user-select: none` and
`-webkit-touch-callout: none` are not set. The pad is 140 px high, it starts
as an `svg` with `role="img"` and has no clear-stroke control checked here.

## Method notes
Scripts (kept outside the repo): sweep over routes with in-page measurement of
`scrollWidth`, widest element outside a clipping scroll parent, interactive
targets (a, button, input, select, textarea, summary, role=button/tab/menuitem*,
focusable) under 43.5 px in either axis, computed input font size, text nodes
under 12 px, clipped text, text-leaf overlap, fixed or sticky elements and
elements covered by them. Static greps for `vh`, `dvh`, `safe-area`,
`overscroll`, `transition: all`, and a small parser that lists `:hover`
selectors outside a `hover: hover` media query.
