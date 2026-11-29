# Verification of the merged build, 29 Nov 2026

Branch `worktree-agent-a8fc7efb0a3cedda9`, base `afa11af` (Ledger 24f).
Nothing here is a product change: only e2e specs were edited. Product
bugs are listed, not fixed. Screenshots are in `docs/verification/shots/`
(28 small PNGs, named `<page>-<d|m>-<light|dark>`; d = 1440x900 viewport,
m = 390x844 phone, top 1500 px only).

The machine was shared (load average 15 to 30 on 4 cores, other agents'
browsers running), so some timeouts below are load, not regressions.

## 1. Commands and results

- `pnpm install --frozen-lockfile`; ok
- `pnpm lines`; ok (max 80)
- `pnpm typecheck` (all 7 packages); ok, no errors
- `pnpm test` (all packages); ok: contract 159, engine 584, time-client 13, wps
  173, demo-data 570, api 1048, web 738 tests; 0 failed
- `pnpm ops:test`; ok: 12 of 12

Not run (not asked): `lines:ops`, `lines:test`, `ops:typecheck`.

## 2. End-to-end suite (Playwright, Chromium, `--workers=2 --trace off`)

Build: `vite build` of apps/web, served by `vite preview --port 4330`,
`E2E_BASE_URL=http://localhost:4330`. 57 spec files run (everything except
`failopen.spec.ts`): 478 tests (desktop 1280x800 and phone 360x740).

- Run 1 (before any spec fix): 371 passed, 64 skipped (specs skip
  themselves by project), 43 failed (21 distinct specs).
- Baseline: the same 21 specs on commit `1e029bf` (own worktree, own build,
  port 4331, its own older specs): 129 passed, 25 skipped, **0 failed**.
  Four of the 21 (asks-bb1, expiry-papers, org-grades-bb3, sign-in-access)
  do not exist at `1e029bf`. So every failure below is new since then.
- After the spec fixes, run 2 on a loaded machine: 375 passed, 64 skipped,
  39 failed. Re-running the extra ones alone (explain-figures: 37 of 37
  pass with one worker; hiring, home-me, no-dead-bell:70, variable-pay,
  talent partly) shows they were load timeouts. Not a regression.

### Failure classes

**A. Stale role menu selector ("Viewing as", now "Signed in as").** 7 specs
(asks-bb1, expiry-papers, no-dead-home, no-dead-bell, no-dead-dashboards,
org-grades-bb3, failopen). Fixed, spec-only, commit `2d8e4bd`. Failed at
`1e029bf`: no (the old build had "Viewing as").

**B. Seeding / headless graphics.** Fixed in commit `10823050`:
- `w1c-misc.spec.ts:132` ("skip is there before the film loads"): its
  storageState had no `signedIn`, so the sign-in page showed and no Skip
  button existed. Seeded `signedIn=hr`.
- `opening.spec.ts:49` ("plays after signing in as HR"): no `?film=1`, so
  weak (software GL) graphics free the product and the film is swapped out
  while the test clicks Skip. Now `goto("/?film=1")`, as the other opening
  specs do.

**C. Stale expectations after intended changes.** Fixed, commit `63be5f3e`
and `7e690cc1`. No assertion was removed or loosened; each expected value
was updated to what the merged build says on purpose:
- `asks-bb1:13`: a signed letter now offers "Download" (the letter) and
  "Download record PDF" (the record, `asks/AskRecord.tsx:123`); the spec
  looked for "Download PDF".
- `team:23`: "Khalid Al Nuaimi, General manager" now also appears in the
  person menu (strict-mode violation); `.first()`.
- `org-grades-bb3:99`: the profile has 9 tabs (Equipment was added), not 8.
- `home-me:130`: first Home priority tile is "Expiring documents" (Ledger
  24: bb6 expiry feed), its link goes to `#/people/papers/expiring` (was
  `#/reports/documents`), and the board lead line is now "Maria Santos:
  Passport, expired" (was "Jose Reyes: Residence visa, in 12 days").
- `sign-in-access:18`: the deep link `#/people/team/org` is now open to an
  employee (page "Organisation chart"), so the spec uses an HR-only link,
  `#/people/moves/requisitions` ("This page is for HR"). The org chart for
  employees looks intended (company grades and org chart in Me), but the
  owner should confirm.

**D. Real regressions (product, not fixed): accessibility (axe).** 14 specs,
desktop and phone: audit-room:55, esign-d5:18, exit-files:15,
expiry-papers:34/62, requests-wp14:69, setup-erp:32, setup-structure:4,
sweep-people:125 (New employee, My KPIs, Team probation), sweep-wp19-more:77,
time-finish:25, verify-wp27:13, talent:9 (colour contrast, intermittent).
All pass on `1e029bf`. Causes in the section "Product bugs" below.

**E. Not fixed, needs an owner ruling (design changed under the spec).**
- `no-dead-bell:109` manager visa note: now opens
  `#/item/notification/note-manager-2` (the item page), not the person's
  page. The spec then expects a `docs-title` section that the item page does
  not have. I tried only changing the URL and it still failed, so I put the
  spec back.
- `no-dead-home:143` (HR and GM) "no dead clicks": 60 (HR) and 34 (GM)
  things on Home look like a count or a name but a click at their centre
  reaches nothing: the tile status "Needs action", counts ("14", "5"),
  units ("5 waiting for HR") and the list rows under each tile. Only the
  tile heading and caption links are live. Either the tiles should be
  whole-card links, or the rule changed. Product decision.
- `no-dead-home:253` and `:289` use `main [data-href='#/pay-run/approve']`
  and captions ("Net pay to 31 people", "pays on 30 Oct", "Next: Rafiq
  Hossain, from 16 Nov") from the old Home; those elements are not links now.
  Ledger 24 already says "the click script and cheatsheet describe the old
  order: refresh them". Not edited: re-pointing them means choosing what the
  new Home should link.

**F. Load timeouts.** explain-figures (3), hiring (2), home-me:9 and :51
(phone), no-dead-bell:70, variable-pay:47 (phone): fail only while the
machine is saturated; pass alone.

### Fail-open walk (`failopen.spec.ts`)

Not hung, slow. One test (`hr`, 428x926, profile `absent`, 208 routes, up to
6 clicks per route) ran **24 min** (about 7 s per route), progress written
to `FAILOPEN_OUT`. Ten tests (5 roles x 2 sizes) would be about 2 to 4 h
serial. It was not run in full; only `hr 428x926` was.
Result: **1 hard finding**, 11 soft:
- `hr 428x926 #/setup/rule-change [veil] 1 veiled`. Repeats every time
  (3 of 3, also alone with `FAILOPEN_MATCH=setup/rule-change`). With
  `Element.animate` stubbed to never finish, an element keeps `data-veil`
  (`ui/templates/listEnter.ts:91`; cleanup at lines 102 and 112 only runs when
  the animation ends). The veil rests transparent and has `pointer-events:
  none` (`motion.module.css:50`), so content shows and clicks work:
  severity low. Likely route: it uses `veil()` on a card that never
  finishes.
- Soft "no effect" (click does nothing visible, probably already on that
  page): `#/pay-run/review` and `#/pay-run/fix` "Review Step 1 of 4: Review,
  Done"; `#/pay-run/runs` and `#/pay-run/off-cycle` "Sign-off" and "Salary
  file"; `#/pay-run/loans` "Settlements", "Gratuity provision", "People
  leaving"; `#/people/papers/warnings` "Calendar"; `#/setup/structure/jobs`
  "Custom fields". Not triaged further.
- Profile `stall` and the other four roles: not run.

## 3. Product bugs (not fixed)

- 1; High (phone) / Medium; `#/me/ask` and the IT form (`New equipment`),
  employee, all viewports; Page has no side gutter: content flush at x=0, title
  collides with the Me tab row, catalogue cards run to the right edge. On a
  phone the form is wider than the screen (horizontal scroll; "ew equipment",
  "Request something" cut at the left). Repro: sign in as employee, open
  `#/me/ask` and "New equipment".; `src/asks/asks.module.css` `.page` has no
  `padding-inline` or max width (every other page gets it from the shell
  wrapper)
- 2; Medium; Every list or record page with a "Summary" band (31 routes as HR,
  e.g. `#/people/moves/requisitions`, `#/people/papers/letters`); axe:
  `definition-list`, `dlitem`, `label-content-name-mismatch`. The `<dl aria-
  label="Summary">` rows are `<div role=button aria-label="Open: show these">`
  wrapping `dt/dd`, so the `dl` has a button child, `dt/dd` have no `dl` parent,
  and the visible text ("2", "Open") is not in the accessible name.;
  `src/ui/templates/FilterList.tsx:168` with `src/ui/RowLink.tsx` (row link
  roles)
- 3; Medium; Every report and list "Download" menu button; axe `label-content-
  name-mismatch`: visible "Download", accessible name "Download as" (WCAG
  2.5.3).; `src/ui/DownloadData.tsx` (`label={t("tpl.downloadAs")}`),
  `src/ui/templates/Menu.tsx`
- 4; Medium; Person page `#/people/emp-001` (and 002, 003); axe `aria-allowed-
  role`, `list`: `<li role="link">` inside `<ul>` (payslip and leave lines).;
  `RowLink` on `li` in the person page lines (`_line_pydo0` module)
- 5; Low; `#/people/team/org` ("Credit and risk manager" 4.18:1), `#/time-
  off/schedules` ("Off" 4.47:1); colour contrast under 4.5:1 at 13 px (grey
  #777b81 on #fdfdfd; #6d727a on #f6f6f4). Also hit talent and expiry-papers
  specs intermittently.; grey text token in `src/theme/tokens.css`
- 6; Medium; `#/people/papers/expiring` vs Home; Counts disagree. Home: 30, 60,
  90 days = 10, 4, 3 and 14 in 60 days. The page header: Expired 3, 30 days 6,
  60 days 4, 90 days 5, Later 79. The Ledger says one feed (bb6).;
  `src/people/expiry/*` vs Home tile for documents
- 7; Low; Home tiles (HR, GM); Tile status, counts and list rows are not
  clickable (see E above).; `src/home/*` tile components
- 8; Low; Manager bell: visa note opens the item page, not the person; see E
  above; may be by design (item page).; `src/item/*`
- 9; Low; `#/setup/rule-change`, fail-open profile `absent`; stuck `data-veil`
  (see above).; `src/ui/templates/listEnter.ts`

## 4. Walk of the real app

Method: Playwright Chromium, `localStorage` `opening=seen`,
`signedIn=<role>`, theme set through `localStorage.prefs`
(`{"lang":null,"theme":"dark"}`); on desktop the app defaults to light and
ignores the system dark setting, so `emulateMedia` alone does not give
dark (`src/theme/ThemeProvider.tsx`, `defaultPref`). 1440x900 and 390x844,
light and dark. 60 page states captured; I looked at all pages in light and
dark at both sizes (as side-by-side sheets). Also an automatic scan per
page (overflow, contrast, clipping); it was noisy, so only what I confirmed
by eye is listed.

Headline numbers on screen (HR Home, text read from the page; also GM Home
and the Payroll summary report): net **AED 933,730.94**, gross
**938,680.94**, salary file **908,430.94**, held out **25,300.00**, October
against September **-AED 19,669.06**, HR "Waiting for a decision" **4**.
All confirmed. Other facts: bank reconciliation, item page, IT queue and
request catalogue render for the roles that may see them; IT on
`#/pay-run/recon` gets "This page is for HR" (correct) but the top bar
highlights "Setup".

### Downloads (report `#/reports/summary`, HR)
- Menu "Download" opens two items only: "CSV (spreadsheet text)" and
  "Excel (.xlsx)".
- CSV: `zarqan-demo-bank-summary-2026-10.csv`, 242 bytes, starts with BOM and
  `Item,October 2026,September 2026,Change` / `Gross pay,938680...`.
- Excel: `...summary-2026-10.xlsx`, 6113 bytes, a ZIP (`PK`, `[Content_Types]`).
- PDF ("Download PDF"): `...summary-2026-10.pdf`, 4850 bytes, starts with
  `%PDF-`, contains "Zarqan Demo Bank" and "933,730.94".

### Visual defects
1. **Request catalogue and New equipment form, employee** (`#/me/ask`,
   desktop and phone, light and dark): no page margin; title overlaps the Me
   tab row; phone form overflows (the only true horizontal scroll found).
   Shots `ask-employee-*`, `ask-it-form-*`. File: `src/asks/asks.module.css`.
2. **Report Download menu on a phone** (`#/reports/summary`, 390x844): the
   popover opens past the left edge, so "CSV (spreadsheet text)" and
   "Excel (.xlsx)" are cut ("adsheet text)", "x)"). Shot
   `report-menu-hr-m-*`. File: `src/ui/templates/Menu.tsx` (popover anchored
   to the wrong edge when the button is left-aligned).
3. **Buttons that look like plain text.** Item page "How to fix it": "Start
   renewal" and "Open Documents expiring" are small grey text with no
   border or fill (`item-hr-*`, `src/item/Fix.tsx`). Documents expiring list
   and phone cards: "Start renewal" / "Open case" in each row
   (`expiring-hr-*`, `src/people/expiry/Expiring.tsx:77`). Report header
   "Print" and "Copy link" are text only beside a filled "Download PDF" and
   a filled "Download"; fine as secondary, but not obviously buttons.
4. **Top bar name wraps** for HR and GM ("Fatima Al / Ketbi", "Khalid Al /
   Nuaimi") under a tiny "Signed in as" at 1440 wide; employee and IT
   names fit on one line. (`src/shell/PersonMenu.module.css` `.who`).
5. **Sparse employee Home**: "Today at work" is a full-width card with two
   small buttons stacked in its corner and a large empty area; "Annual
   leave left" card is half empty. Low (`home-employee-*`).
6. **IT requests, empty queue**: an unlabelled "..." button between
   "Download PDF" and "Download" (`it-req-it-d-*`). Low.
7. **Dark theme**: no wrong colours found. Pages, cards, hero, tiles, forms,
   the Download menu and inputs follow the tokens; primary buttons invert to
   white as designed. The disabled GM "Sign off October pay" is grey on grey
   in both themes (low contrast, intended per Ledger 24; checked, readable).
8. No horizontal scroll on any other page at 390 wide; no overlaps found on
   Home (all roles), item, reconciliation, IT requests or documents
   expiring.

Full-page phone captures show the fixed bottom navigation in the middle of
the image: that is a capture artefact, not a defect.

## 5. Commits on this branch

- `2d8e4bd` test(e2e): role menu is now 'Signed in as' (stale selector)
- `10823050` test(e2e): opening specs need signedIn seed and ?film=1
- `63be5f3e` test(e2e): letter Download button, duplicate signer text, nine tabs
- `7e690cc1` test(e2e): Home board order follows the expiry feed; org chart open
- this report and the screenshots

## 6. Not done

- Fail-open: only `hr 428x926 absent`; `stall` profile and other roles not run.
- Phone-width axe for the colour-contrast cases not isolated to routes.
- Visual walk used one HR/GM/IT/employee/manager state each; no hover,
  focus or Arabic (`?ar=1`) states.
- The scripts used for the walk are in the session scratchpad, not committed.
