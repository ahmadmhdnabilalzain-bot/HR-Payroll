# UAE visual benchmark and the 15 upgrades

Date: 2026-11-29. Read-only research; no product code changed. Our app was
built from branch tip `b2cd6f15` into a scratch folder and served on one
local port (4173). Screenshots live in the session scratchpad only; no
competitor asset is stored in the repo. This file holds notes and URLs.

## 1. Evidence and its limits (read first)

- **Captured.** Public marketing pages, 1920x1080 above-the-fold screenshot
  per page (Firecrawl scrape, 29 Nov 2026), every one opened and read by eye:
  eleven English home pages, Arabic pages for ZenHR, Wafeq and Paylite,
  360x800 mobile pages for Bayzat, ZenHR, Keka and Yomly, and product pages
  for Bayzat and ZenHR payroll. Firecrawl "branding" values (five vendors) are
  machine-guessed (confidence 0.54 to 0.83): indicative only.
- **Marketing site is not the product.** "Mock-up" means a product image the
  vendor chose to show.
- **Not observable from public pages, so not claimed:** empty states, in-product
  motion, in-product RTL layout, dark mode, real table density, onboarding.
  No logins, sign-ups or demo bookings.
- **Gaps in the capture:** Odoo's product frame stayed blank even with a 6 s
  wait and a full-page shot (so no Odoo dashboard was seen). Bayzat's Arabic
  page was not found (`/ar` returns 404; its Arabic switch appears only inside
  the product mock-up). Yomly's mobile shot is half covered by its cookie
  sheet. Keka, Yomly, Darwinbox, Zoho and Sage have no product-page capture.
- Our own claims come from screenshots taken in this session (section 5) and
  repo greps; the earlier critiques in this folder are marked "prior".

## 2. Toolchain check (what was actually run, 29 Nov 2026)

| Tool | Result | Detail |
|---|---|---|
| Playwright MCP, external page | **Blocked by policy** | `https://example.com` fails `net::ERR_TUNNEL_CONNECTION_FAILED`. `curl` to `example.com` and `www.bayzat.com` through the same proxy returns HTTP 403 (`connect_rejected`, host not allowed), so this is the egress allow-list, not a browser fault. |
| Playwright MCP, local page | Works | Screenshots, clicks, `getComputedStyle` on our app at 1440x900 and 360x740. Output path must sit under `/home/user/HR-Payroll`. |
| chrome-devtools MCP | **Broken** | `new_page` fails: Chrome starts headful, no X server, MCP runs as root. Its README (read via Firecrawl) lists `--headless` and `--isolated`; a config fix, not applied. |
| dembrandt `check_contrast` | Works | `#111111` on `#FAFAF7` 18.06:1 (AAA); `#767676` on `#FFFFFF` 4.54:1 (AA only). |
| dembrandt `get_design_tokens` | **Broken** | `bayzat.com`: wants `chromium_headless_shell-1248`; box has 1243. Even fixed, its local browser would hit the same host block (curl shows 403 for `www.bayzat.com`). |
| opendesigner skill | Read and part-run | Needs Python 3.10+, standard library, no network (3.13 present). `engine.py detect` ran read-only and wrote nothing. `init` not run: it writes DESIGN.md into the repo. |
| Skills invoked once each and loaded | Works | avoid-ai-design, css-protips, emil-design-eng, unslop, impeccable, web-design-guidelines, react-best-practices, gsap-skills:gsap-core, design-skills:design-elevation, ui-consistency:conventions, vectorlab-ux-skills:empty-states. "Loaded" only: none was applied to our code. impeccable's own `context` launcher and web-design-guidelines' rules file were not run. |
| codesign MCP | Works (list only) | `list` returned `[]`, no login, no secrets. |
| Firecrawl scrape (what carried Part 2) | Works | Screenshots download over curl only with the full signed URL. |

Substitutes (nothing installed). The two broken MCP servers are the real tools:
`ChromeDevTools/chrome-devtools-mcp` (Apache-2.0, updated 2026-11-29, 59.8k
stars) and `dembrandt/dembrandt` (MIT, updated 2026-11-29, 4.1k stars, from
`gh search repos`). The fix is configuration (`--headless --isolated`; match
the Playwright browser build 1248 to the installed 1243), not a replacement.
Other repos seen: `microsoft/playwright-mcp` (Apache-2.0, updated 2026-11-29),
`executeautomation/mcp-playwright` (MIT, updated 2026-11-28). Their contents
were not read beyond the chrome-devtools README answer. Working today without
installs: Playwright MCP for our own app and Firecrawl for public sites.

## 3. Competitor notes

All pages opened 2026-11-29. "Mock-up" = product image on the marketing page.

| Vendor and URL | Layout and navigation | Type and colour | Product shown (mock-up) | Arabic / RTL | Mobile (360 px) | Motion |
|---|---|---|---|---|---|---|
| **Bayzat** https://www.bayzat.com/ and /payroll | Full-bleed violet hero, nav Platform / Solutions / Why Bayzat / Resources, Login outline and black Get Bayzat buttons with angled ends. Claims ISO 27001 and SOC 2 Type 2 (their words). | DM Sans, all-caps headline about 50px, violet `#9647FF` (confidence 0.56), zero radius. | Home: left icon-over-label rail (Home, Company, Finance, Time, Performance), search, Arabic language link, a social **Newsfeed**, an AI card with chips (Attendance, Leaves, Employees, Company documents, Payroll). **Payroll mock-up:** AED and USD tabs, totals strip with component checkboxes (basic, allowance, overtime, bonus, arrears...), a pink warning "1 employee are missing information, where 1 of them are critical" with a "Filter 1 employee" link, sortable table, purple "Submit Transaction". Text is tiny and the data contradicts itself (cycle "Mar 2025" over "February 2020"; 7 employees vs 186). | Arabic name shown as a language link in the product top bar. Arabic marketing page not found. | Mock-up of laptop plus phone sits above an all-caps headline; email field and CTA follow. Phone mock-up has a 5-item bottom bar and tile grid. | Not observable. |
| **Keka** https://www.keka.com/ | Dark nav (Products, PeopleOS, Solutions, Pricing, Resources), country selector "IN". | Poly Sans headline 72px; violet `#7C46F1`; photographic landscape. | Dashboard: left icon rail, company switcher, search, **4-card KPI strip** (payroll, attendance, performance, hiring), "Time to hire" area chart, "Positions hired" bars, **Quick Actions** list (Run Payroll, Hire Employee, Add Time-Off, Approve Expenses, View Reports), stacked payroll-cost chart. Figures in rupees. | None seen. | Centred headline, two buttons, dashboard peeks at the bottom. | Not observable. |
| **ZenHR** https://www.zenhr.com/en , /ar , /en/modules/payroll | Floating pill nav (Software, Resources, HR Tools, About, Partner), Arabic link and globe in the bar. | Inter, 80px headline; teal `#008483`; pill buttons radius 32; pastel gradient hero; handwritten Arabic tagline with arrow. | Payroll page: text-led, KSA-first copy (Mudad, Muqeem, GOSI, WPS); the mock-up is a "Salaries" list with an icon rail and **grey placeholder bars instead of figures**. | **Full Arabic page** (`/ar/home`): nav, buttons, chevrons and logo marquee mirrored; Arabic headline set large; the language link flips to "English". | Centred headline, two pill buttons, check-list. | Logo marquee. |
| **Yomly** https://yomly.com/ | Navy hero, right nav, single "Book a Demo"; stats 50+ countries, 250+ clients, 100,000+ daily users (their claim). | Inter and Open Runde, 56px; navy `#253F5A`. | Collage of small floating cards (Dubai Office headcount tiles, payroll, profile) around a stock photo. | None seen. | Left-aligned headline; a cookie sheet covers about half the screen. | Sparkle accents. |
| **Odoo** https://www.odoo.com/app/payroll | Minimal bar (Payroll, Overview, Features, Sign in, Try it free). | Hand-script coral word in a heading; mauve buttons. | Frame shows the app **top bar** (Payroll, Dashboard, Employees, Time Offs, Payslips, Reporting, "+", badges, company switcher). Body blank in both captures. | None seen. | Not captured. | Not observable. |
| **Zoho People** https://www.zoho.com/people/ | Two bars: Zoho product row above the product bar; "Visit US site" banner (geo-switched). | Large black headline; blue CTA; red sign-in. | Dark AI panel (cut off). | None seen. | Not captured. | Not observable. |
| **Zoho Books UAE** https://www.zoho.com/ae/books/ | Same shell, UAE-EN selector with flag; a Ministry of Finance e-invoicing banner. | Blue hero, yellow highlight. | Left list (Home, Items, Banking, Sales, Customers, Estimates); Receivables and Payables bars. **Full-resolution crop confirms lakh grouping:** "AED3,84,500.00", "AED3,42,250.00", "AED42,250.00", "AED2,54,500.00", no space after AED. | None seen. | Not captured. | Not observable. |
| **Darwinbox** https://www.darwinbox.com/ (en-us) | Navy hero, dense nav with a "New" badge, announcement bar, EN-US selector. | Switzer 48px; coral `#FF6058`; yellow pill button. | "Ask me anything" assistant bar in the hero; 1,400+ customers, 6M employees (their claim); Gartner badge. | Language selector only. | Not captured. | Logo marquee, carousel. |
| **Paylite** (extra, Dubai) https://www.paylitehr.com/ , /ar/ | White bar, Login, Talk to Sales, Request a Demo. | Serif display headline, green CTA, lavender hero with a curved edge; "GCC Labour law compliant" (their claim). | None above the fold. | **Full Arabic page:** mirrored nav and CTA arrow, headline with full vowel marks (heavy), cookie box flips to the other corner. | Not captured. | Not observable. |
| **Wafeq** (extra, UAE accounting) https://www.wafeq.com/en-ae , /ar-ae | Utility bar: sales phone, UAE flag selector, Arabic link. | Dark navy grid hero, blue CTA. | Live **e-invoicing countdown card**, and an **interactive AI chat** in the hero with tabs (E-invoice, From Excel, VAT return, Tax questions, Check my books). | **Full Arabic page:** chat panel, countdown (day to second order reversed), badge and bullets all mirrored. | Not captured. | Ticking countdown. |
| **Sage Middle East** (extra) https://www.sage.com/en-ae/ | Black bar, three links, search; cookie banner. | Dark hero, green swoosh, "AI-powered" in a gradient. | Tabs Accounting / Payroll & HR / ERP over a product card ("Sage Intacct", "Price on request") and a CFO-dashboard mock-up with multi-colour bars. | None seen. | Not captured. | Not observable. |

## 4. What the market does, and where it leaves room

1. **Every vendor leads with a saturated colour** (violet, teal, navy, blue,
   coral, green). None uses ink on paper. A gap for a bank buyer, and a risk:
   monochrome reads unfinished unless type, numerals and spacing carry it.
2. **An assistant in the hero or product** is the 2026 pattern (Bayzat,
   Darwinbox, Wafeq, Zoho, Sage).
3. **Home patterns:** Bayzat opens on a social newsfeed; Keka on a KPI strip
   plus quick actions. Both use colour charts.
4. **Arabic marketing pages are properly mirrored** at ZenHR, Wafeq and Paylite.
   What no public page shows is a mirrored product screen with Arabic data, so
   product-level Arabic is the open ground, not RTL itself.
5. **Stock photography** carries the people (Bayzat, Yomly, Darwinbox). Not for
   us.
6. **Compliance badges** (ISO, SOC, ministry accreditation) are used as proof.
   Our rules forbid regulator claims on screen, so we compete on traceable
   numbers.
7. **Payroll mock-ups lead with a total and a warning**, as Bayzat's does
   ("1 employee are missing information"), which is our held-pay idea. Theirs is
   a dense table with tiny type; ours is one number and one action.
8. **Localisation slips exist** (Zoho Books lakh grouping on AED).

## 5. Our app today (captured this session, tip `b2cd6f15`)

- Sign-in is a picker of named people with grade chips. The role menu lists 15
  seats.
- HR Home at 1440: black "fictional data" banner; nav Home, People, Operations,
  Pay, Reports, Setup; one headline ("2 bank details are missing..."); 56px
  light AED 933,730.94; held-out amount, one ink button, 4-step indicator; a
  June to October line with the unpaid month dashed. **The page is 4,730px
  tall** (prior critique: 2,830): after the hero come **12 priority cards in
  three rows** of four (each with a count, a quoted item, a meta line and a
  link), then 4 tiles, "Before sign-off" and "Decisions", "To do", "Notices"
  and an expiry list.
- ⌘K opens a palette; typing "overtime in october" offers "Open Overtime cost
  (From your words)" plus a person with an open issue and a Go-to row. So an
  **Ask** already exists, but only inside the palette.
- Employee phone Home (360x740): "Your October pay arrives on 30 Oct", a net-pay
  card with a 56px figure (computed style) and "Open payslip", "22 1/2 days
  left" with "Request leave", then a Clock card; 5-item bottom bar. The
  heading is 22px.
- Arabic (`?ar=1`, then the switch): `dir=rtl`, shell, nav and search mirror, an
  amber note says the Arabic awaits a native reviewer. The i18n catalogue
  report shows 1,096 English messages and 0 "english-only" or "english-mixed"
  gaps (8 gaps on approval wording only). Yet on screen the chart's axis words,
  mover names and reasons, "Priorities", the chips and the pension footnote
  stay English, and "Ordered by urgency..." takes its full stop on the wrong
  side. So the leaks come from strings outside the catalogue, not from missing
  keys.
- Found in the repo by grep: sparklines exist (`reports/dash/Sparkline.tsx`,
  used on dashboards); a comfortable/compact density toggle exists
  (`prefs/useDensity.tsx`) but only the spreadsheet page uses it; `FilterList`
  carries an empty state; no quick-action component turned up.
- Prior critiques (not re-measured): craft 7.8, motion 7.3, phone 7.3
  (`2026-11-27-rescore-2-laptop.md`, `2026-11-27-motion-audit-2.md`).

## 6. Ranked: where we beat them

1. **A number you can interrogate.** "Why this number" with sources appears in
   no mock-up seen.
2. **One decision at the top of Home.** One headline, one figure, one action,
   against Bayzat's newsfeed and Keka's card strip, and against Bayzat's
   payroll mock-up of tiny type.
3. **Money typography.** Light 56px figure with quiet decimals and correct UAE
   grouping; Zoho Books' own UAE mock-up shows lakh grouping.
4. **Ink-only with colour reserved for state, with a word.** More private-bank
   than any hero above. Contrast verified.
5. **Hide amounts.** Not seen anywhere in the set.
6. **Employee phone Home is role-aware and job-first** (pay, leave, clock), with
   no photo and no feed.
7. **Ask in the palette already works on plain words.**
8. **RTL shell mirroring matches** the best public Arabic pages (ZenHR, Wafeq),
   but only matches them.

## 7. Ranked: where we are behind

1. **Home length and density.** 4,730px, twelve text-heavy cards, against
   Keka's single KPI strip plus a short action list.
2. **Arabic first screen still mixes English** (uncatalogued strings), and the
   review banner is on screen.
3. **Ask is hidden in ⌘K** while rivals put an assistant in the hero.
4. **Density control, sparklines and empty states exist in pockets** (spreadsheet
   page, dashboards, one list template) but not as a system.
5. **Plain tables outside the hero path** (prior).
6. **Phone home is a stack of cards, no everyday-jobs grid** (Bayzat shows one).
7. **No marketing surface, case studies or pricing page.** Out of scope; noted.
8. **Empty, loading and error states** could not be compared; ours not audited
   here.

## 8. The 15 highest-impact upgrades (within our rules)

Held for every item: ink, paper and grey only (state colour with a word, as
today); type tokens 12/13/15/17/22/28/56; Vite, React, CSS modules; GSAP with a
`prefers-reduced-motion` path (matchMedia); amounts honour Hide amounts; no
compliance or regulator claims; UX laws (Hick, Fitts, Doherty, Von Restorff,
Peak-end, Nielsen 1, 4, 7, 8, state coverage). "Carry" = already named in the
27 Nov critiques. "Extend" = a piece exists today.

1. **Shrink Home to one screen of decisions (carry, now worse).** Hero, a KPI
   strip, then the top four ranked priority cards with "All 12" opening the
   rest; repeats move to Reports. Target page height under about 2,000px at
   1440. Beats: Keka's strip.
2. **KPI strip with hairline sparklines (extend).** Reuse `Sparkline` from the
   dashboards: four ink numerals at the 28 token (staff, held pay, expiring
   documents, requests), grey 12-month line with the current month in ink, each
   a link.
3. **Hero compaction on scroll.** GSAP ScrollTrigger folds the hero into a 56px
   bar that keeps the figure and the primary action; static under reduced
   motion.
4. **Arabic leak sweep.** Move chart axes, movers, reasons, chips and footnotes
   through the catalogue; localise month names; fix punctuation side; add an
   e2e check on the Arabic Home that fails on Latin runs outside an allow list
   (names, AED, codes). Offer Arabic-Indic digits as a setting. Drop the review
   banner only after native sign-off. Beats: nobody shows product Arabic.
5. **Surface Ask (extend).** A visible "Ask" field on Home and People with
   Bayzat-style chips (Attendance, Leave, Payroll, Documents); results preview
   the target before opening. Deterministic matching only, so no accuracy
   claim is needed.
6. **Role quick actions.** Five verbs per role with shortcut hints (Run payroll,
   Request letter, Add leave...), ink rows, keyboard first. Beats: Keka.
7. **Numeric typography as a system.** Tabular figures, right-aligned decimals,
   thin space after AED, UAE grouping covered by unit tests, sticky totals, mask
   keeping column width stable. Beats: Zoho Books mock-up.
8. **Density control everywhere (extend).** Take the existing comfortable and
   compact toggle from the spreadsheet page to every table: sticky header, row
   actions on hover and focus, remembered per person. Nielsen 7.
9. **Phone everyday tiles.** On the employee Home add a 2x3 tile grid at 44px
   targets above the cards (Clock in, Request leave, Payslip, Letters,
   Documents, Ask), 12px labels. Beats: Bayzat mock-up.
10. **Designed empty and filtered states (extend).** Roll the `FilterList`
    pattern out: verb-first CTA, one sentence of value, "Clear all filters" on
    filtered zero, same footprint as the filled list. Rivals' are not public,
    so this is quiet headroom.
11. **Layout-true skeletons.** Grey blocks shaped like the final layout, the
    figure's decimal ghost included; respond inside 400 ms (carry: Variance and
    Executive waits).
12. **One chart grammar.** Ink series for the focus period, grey ramp for the
    rest, direct end labels, dash or hatch for forecast, crosshair tooltip that
    respects Hide amounts, small multiples for departments. Beats: Keka and Sage
    multi-colour charts on legibility.
13. **Paper previews.** Letters, payslips and reports as a sheet on a grey desk
    with letterhead, sign-off stamp and "Download PDF" beside it; one component
    (owner items 11 and 15).
14. **"Today" digest instead of a feed.** Who is out, joiners, expiries and
    notices as a text timeline with initial avatars; no photos. Answers Bayzat's
    newsfeed.
15. **Provenance footers and mask-aware print.** A hairline "Changed by X, 14:02"
    and source count on key cards; PDF and print respect Hide amounts. Turns
    "trust the number" into a visible habit rather than a badge.

Carry-over also still open from 27 Nov and not re-checked on this tip: the GM
Home headline and the Fix-step height jump.

## 9. Method notes

- Firecrawl screenshot URLs are signed; pass the whole quoted URL to curl or you
  get 403.
- One browser at a time; Playwright was closed before any other browser tool.
- Built with `vite build --outDir <scratch>` after `pnpm install --offline
  --frozen-lockfile` in the worktree; served by `python3 -m http.server` on
  4173, then stopped. The shared checkout's `apps/web/dist` was stale (05:44, no
  `index.html`) and was not used.
