# Mobile audit A (read-only, Chromium emulation)

Scope: the demo build at 6999565, as HR and General manager, at 360, 375,
393 and 430 wide (mobile emulation, touch, deviceScaleFactor 2; in this
emulation `pointer: coarse` is true and `hover: hover` is false, like an
iPhone). Every static route in the nav registry (166 areas per role, 174
distinct hashes with Home and the section pages `#/s`, `#/s/<word>`),
1376 route visits in total, plus the bottom bar, More, command palette,
role menu, Explain drawer (payslip), IBAN entry, leave request sheet and
(as Employee) the sign sheet. No product code was changed. Dynamic record
pages (e.g. `#/people/emp-013`) were only sampled (payslip), and keyboard-open
behaviour, finger drawing and real Safari were not testable here.

## Counts

| Check | Result |
|---|---|
| 1 Horizontal overflow (scrollWidth > clientWidth) | 0 of 1376 visits; no page overflows at any size |
| 2 Targets under 44 x 44 | 7 distinct components; one of them (top bar search) is on all 174 routes |
| 3 Inputs under 16 px | 1 component (help search, 13 px), 1 route as HR/GM |
| 4 `:hover` outside `@media (hover: hover)` | 50 rules in 29 CSS modules |
| 5 `100vh` / safe area / overscroll / `transition: all` | 1 real `100vh` (palette); safe-area insets are dead everywhere (no `viewport-fit=cover`); no `overscroll-behavior` on html/body or on 3 of 4 overlays; `transition: all` 0 |
| 6 Cut off / overlapped / covered / console | 0 confirmed cut-off text; 0 confirmed overlaps; last line hidden under the bottom bar on 2 routes; 0 console errors or page errors |

## Root causes, ordered by pages affected

### 1. `viewport-fit=cover` is missing, so every `env(safe-area-inset-*)` is 0 (all 174 routes)
- `apps/web/index.html:5` viewport is `width=device-width, initial-scale=1`.
- On iPhone the bottom bar, sheets and Explain drawer will sit on the home
  indicator and the notch will not be respected in landscape. Dependent rules
  that are correct but inert: `shell/TopBar.module.css:428` (bottom bar),
  `components/explain/Explain.module.css:192`, `timeoff/timeoff.module.css:251,679`,
  `ui/Toast.module.css:63`, page paddings `people/page.module.css:211`,
  `home/Home.module.css:36`, `home/Self.module.css:186`,
  `shell/SectionPage.module.css:7`, `ui/templates/templates.module.css:1482`,
  `payrun/PayRun.module.css:936`.
- Fix: add `viewport-fit=cover` to the meta tag. Then check the top bar (it has
  no `env(safe-area-inset-top)`) and landscape insets.
- Measured: the bar is 61 px tall at every width (padding 4 px + 0 inset).

### 2. Top bar search button is 32 x 40 on phones (all 174 routes)
- `shell/TopBar.module.css:343-345` (`@media (max-width: 1080px) .search {min-inline-size: 0}`)
  and `:411-417` (`.search {min-block-size: 40px; padding-inline: var(--space-2)}`)
  beat the global coarse-pointer floor in `theme/base.css:108-115` (that rule has
  type-selector specificity). Result 32 wide x 40 high.
- Fix: `min-inline-size: 44px; min-block-size: 44px` in the phone block.

### 3. No `overscroll-behavior` on the page or on sheets (all routes, all overlays)
- `theme/base.css` sets none on `html` or `body`. Only
  `components/explain/Explain.module.css:190` (drawer body) and
  `home/PeopleStrip.module.css:212` set it.
- Missing on: page (pull-to-refresh and rubber-band can reload the demo and
  reset state), `.sheet` in `ui/templates/templates.module.css:736`,
  `.sheet` in `timeoff/timeoff.module.css:186`, palette list
  `shell/CommandPalette.module.css`.
- Fix: `html, body { overscroll-behavior-y: none }` (or `contain`); `contain` on
  the three overlay scroll areas.

### 4. Hover styles outside `@media (hover: hover)`: 50 rules in 29 files (all routes)
Sticky hover after a tap on iOS. Highest reach first:
- `ui/button.module.css:48,57,71` (every button)
- `shell/TopBar.module.css:85,128,170,255,320`
- `shell/GroupTabs.module.css:34`, `shell/SectionList.module.css:56`,
  `shell/SectionPanel.module.css:119`
- `ui/templates/templates.module.css:67,147,188,374,433,808`
- `components/explain/Explain.module.css:17,42,182`
- `timeoff/timeoff.module.css:142,280,456`, `ui/Toast.module.css:57`
- `home/IssueList.module.css:142`, `home/ItHome.module.css:37`,
  `home/MakeUp.module.css:87`, `home/NetTrend.module.css:156`,
  `home/PeopleStrip.module.css:34`, `home/inbox/inbox.module.css:46,82,231`
- `pay/pay.module.css:171`, `payrun/RunBar.module.css:112,116`
- `people/Payslip.module.css:223`, `people/Picker.module.css:22`,
  `people/Profile.module.css:179,217`, `people/moves/moves.module.css:114`,
  `people/page.module.css:61`, `people/talent/talent.module.css:122,266`,
  `people/team/org.module.css:289,319`, `people/team/team.module.css:62`
- `reports/Pick.module.css:20`, `reports/Reports.module.css:44`,
  `reports/dash/dash.module.css:72`, `setup/access/access.module.css:97`
- Fix: wrap each in `@media (hover: hover)`; keep `:active`/`:focus-visible`
  for touch. (Rules that already sit inside the media query were not counted.)

### 4b. Command palette rows are 40 px high (every route, opened with the search button)
- `shell/CommandPalette.module.css:94` `.item {min-block-size: 40px}`; measured
  302-372 x 40 at 360-430. Fix 44 px under `@media (pointer: coarse)`.
- `shell/CommandPalette.module.css:3` `max-block-size: min(520px, calc(100vh - 120px))`
  is the only unpaired `100vh` in the product; use `100dvh`. Also `margin-block-start: 12vh`
  (line 4) is not dvh, so the palette moves when the address bar shows or hides.
  It has no bottom safe-area or keyboard handling.

### 5. Pay run step buttons are 36 px on phones (3 routes: `#/pay-run/review`, `/approve`, `/pay`)
- `payrun/RunBar.module.css:257-258` (`@media (max-width: 760px) .act {min-block-size: 36px}`)
  overrides `ui/button.module.css:76-80` (44 px on coarse). Affects "Continue to Fix"
  (`a.btn` 106 x 36) and "Sign off pay run" (72-87 x 36). Same pattern at
  `RunBar.module.css:153` (40 px base).
- Fix: drop the 36 px override or put `min-block-size: 44px` last.
- The four step dots (`.dotLink`, `RunBar.module.css:80-87`, 24-40 wide) are in a
  clipped 1 px container on phones (`:203-209`) and are screen-reader/keyboard
  only; not counted as touch failures.

### 6. Last content line sits under the bottom bar (2 routes x 2 roles x 4 widths)
- `#/reports/comp-plan` (`reports/planning/Compensation.tsx:186`, `p.basis`) and
  `#/reports/workforce-plan` (`reports/planning/Workforce.tsx`). At scroll end the
  last paragraph spans 760-780 px while the bar starts at 719 px.
- `planning.module.css` has no phone bottom padding; other pages use the pattern
  `padding-block-end: calc(var(--space-8) + 40px + env(safe-area-inset-bottom))`
  (`people/page.module.css:211`). Add it to the planning page wrapper (or
  generally to `#root`/`.main` in `App.module.css:11`).

### 7. IBAN entry field is 40 px high (Home and `#/pay-run/fix`, HR)
- `home/IssueList.module.css:172` `.input {min-block-size: 40px}` (302-372 wide x 40).
  The font is fine (`max(16px, ...)` at :177). Also `.more` button `:128` is 40 px.
- Keyboard-open behaviour could not be tested here; the form scrolls into view in
  `home/IssueRow.tsx:36` only for the one-row case.

### 8. Help search input is 13 px (`#/me/help`)
- `people/requests/requests.module.css:135-145` (`.search`) and `:83-94`
  (`.field input/select/textarea`) use `font: inherit` inside `.field`, which is
  `var(--text-sm)` (13 px, `:99`), so Safari zooms on focus. Used by every form
  built from this module (Employee requests, expenses, help). Fix: `font-size: max(16px, 1em)`
  on those inputs.

### 9. Sign sheet native checkbox and radios are 13 and 22 px (Employee `#/me/sign`, sheet open)
- `people/esign/Sign.tsx:336` (radio, 22 px) and `:365` (consent checkbox, 13 px). The
  wrapping label may be taller; the hit area should be at least 44 px.
- Sheet is `ui/templates/templates.module.css:736` (`100dvh`, fine). `.sheetBody`
  (`:778`) has no bottom safe-area padding.

### 10. Plain inline link is 62 x 17 (`#/people/moves/board`, 8 visits)
- `people/moves/Board.tsx:95` "Open offer" has no class; `min-block-size` from
  `theme/base.css:108` does not apply to inline elements. Make it `display: inline-flex`
  or give it a button class.

## Checked and clean
- Overflow: none at any size. Tables and wide content scroll in their own regions.
- `transition: all`: none anywhere.
- Console and page errors: none on any visit (1376 visits, 12 context sessions).
- Role menu, bottom bar (5 items at 69-75 x 52 each, fixed to the bottom of the viewport),
  More (`#/s`), leave request sheet (`timeoff.module.css:186`, 100dvh/92dvh), Explain drawer
  (payslip, bottom sheet 542-568 px tall, scroll area has `overscroll-behavior: contain`):
  no small targets, no horizontal overflow.
- `App.module.css:12-13` pairs `100vh` with `100dvh` correctly; `100vw` in sheets
  (`templates.module.css:737,1656`, `timeoff.module.css:189-190,662`,
  `Toast.module.css:15`, `CommandPalette.module.css:2`) is harmless on iPhone.
- `-webkit-text-size-adjust` is set (`theme/base.css:8`); `-webkit-tap-highlight-color` only in
  `people/team/org.module.css:315`; `touch-action: none` only on the signature canvas
  (`people/esign/esign.module.css:158`).

## Notes on false positives removed
- Search boxes where the 28 px input sits inside a 44 px label (`templates.module.css:242`).
- A transient 8 px clip of `.page` on `#/pay-run/approve` during the route animation
  did not reproduce once settled.
- Overlap hits against the fixed bottom bar and an off-screen scrolled list on Home.
