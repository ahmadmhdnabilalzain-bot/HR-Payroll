# UAE visual benchmark and the 15 upgrades

Date: 2026-11-29. Read-only research; no product code changed. Our app was
built from branch tip `b2cd6f15` into a scratch folder and served on one
local port (4173). Screenshots live in the session scratchpad only; no
competitor asset is stored in the repo. This file holds notes and URLs.

## 1. Evidence and its limits (read first)

- **What was captured.** The public marketing page of each vendor, one
  1920x1080 above-the-fold screenshot each (Firecrawl scrape, 29 Nov 2026),
  opened and read by eye, plus Firecrawl "branding" data for five of them.
  Branding data is machine-guessed (confidence 0.54 to 0.83); treat colour
  and size values as indicative.
- **Marketing site is not the product.** Where a hero shows a product
  mock-up, I note it as "mock-up". A mock-up is what the vendor chose to show,
  not the shipped screen.
- **Not observable from public pages, so not claimed:** empty states, in-product
  motion, in-product RTL layout, real table density, dark mode, onboarding. No
  logins, no sign-ups, no demo bookings were used.
- **Not captured:** mobile web (no phone-width scrape); phone appears only
  where a vendor's own mock-up shows one. Only the first screen of each page.
- **Sage Middle East** was scraped (metadata only) but its screenshot was not
  viewed, so it carries no visual claim. Eisqua was tried and does not resolve
  (DNS failure), so it was dropped. Paylite and Wafeq are the two extra UAE
  players with visual evidence.
- Our own claims about our app come from the screenshots taken in this session
  (section 5) and from the earlier critiques in this folder (marked "prior").

## 2. Toolchain check (what was actually run, 29 Nov 2026)

| Tool | Result | Detail |
|---|---|---|
| Playwright MCP, external page | **Broken** | `https://example.com` fails: `net::ERR_TUNNEL_CONNECTION_FAILED` (egress proxy allows only some hosts). |
| Playwright MCP, local page | Works | Screenshots of our app at 1440x900 and 360x740, sign-in, RTL switch, all fine. Output path must sit under `/home/user/HR-Payroll`. |
| chrome-devtools MCP | **Broken** | `new_page` fails: Chrome starts headful, no X server, and the MCP runs as root ("Missing X server ... does not start as root"). Needs headless plus a non-root user or `--no-sandbox` config. Not changed. |
| dembrandt `check_contrast` | Works | `#111111` on `#FAFAF7` = 18.06:1 (AAA); `#767676` on `#FFFFFF` = 4.54:1 (AA, not AAA). |
| dembrandt `get_design_tokens` | **Broken** | `bayzat.com`: Playwright wants `chromium_headless_shell-1248`; the box has 1243 under `/opt/pw-browsers`. Version mismatch; even if fixed, local browsers cannot reach public hosts here. |
| opendesigner skill | Read, partly run | SKILL.md says Python 3.10+, standard library only, no network, text-only hosts allowed. Python 3.13 present. `engine.py detect` ran read-only (wrote nothing) and reported web, en+ar, light+dark, close to launch. `init` was not run: it writes DESIGN.md and locks standards into the repo. |
| vectorlab-ux-skills | One invoked | `empty-states` loaded and returned its rules. Other sub-skills file-listed in the session, not run. |
| impeccable (4.12.0), unslop, avoid-ai-design, css-protips, emil-design-eng, web-design-guidelines, vercel react best practices | Present, not invoked | `SKILL.md` found on disk for each. Not exercised, so "works" is unproven. |
| gsap-skills | Present, not invoked | `gsap-core` SKILL.md (v1.0.0) on disk; the other six sub-skills not checked. |
| ui-consistency | Present, not invoked | `conventions` SKILL.md found. |
| design-skills:* | Listed only | In the session skill list; I found no directory by that name on disk, so nothing was file-checked. |
| codesign MCP | Works (list only) | `list` returned `[]` with no login and no secrets. No login attempted. |
| Firecrawl scrape (substitute that works) | Works | Server-side fetch, screenshots download over curl with the full signed URL. This carried Part 2. |

Substitutes (nothing installed). `dembrandt/dembrandt` is MIT, 4.1k stars,
pushed 29 Nov 2026 (checked with `gh search repos`); it is the same tool, so
the fix is the browser version (1248 vs 1243), not a replacement. The
chrome-devtools-mcp repo could not be read (GitHub access not enabled for this
session), so its licence and freshness are unverified. No other candidate was
searched: what is broken has a configuration fix, and Firecrawl plus local
Playwright already cover the need.

## 3. Competitor notes

All pages opened 2026-11-29. "Mock-up" = product image on the marketing page.

| Vendor and URL | Layout and navigation | Type and colour | Product shown (mock-up) | Arabic / RTL | Mobile | Motion |
|---|---|---|---|---|---|---|
| **Bayzat** https://www.bayzat.com/ | Full-bleed violet hero, horizontal nav (Platform, Solutions, Why Bayzat, Resources), Login outline and Get Bayzat black buttons with angled ends. Claims ISO 27001 and SOC 2 Type 2 (their words). | DM Sans; all-caps headline about 50px; violet `#9647FF` (colour confidence 0.56); zero radius. | Laptop: left rail of icon-over-label items (Home, Company, Finance, Time, Performance), top search, an Arabic-name language link, a social **Newsfeed** home with photos. A floating AI card: "What would you like to uncover today?" with chips (Attendance, Leaves, Employees, Company documents, Payroll) and a Generate button. Bar chart card. | Language link in the product top bar (mock-up); marketing page itself English. | Phone mock-up with a 5-item bottom bar and a grid of quick-action tiles (check in, add task, submit expenses). | Not observable. |
| **Keka** https://www.keka.com/ | Dark nav with dropdowns (Products, PeopleOS, Solutions, Pricing, Resources); country selector "IN"; purple "Book a demo" and white "Take a tour". | Poly Sans headline 72px; violet `#7C46F1`; photographic landscape hero. | Dashboard: left icon rail, company switcher and search on top, **4-card KPI strip** (payroll, attendance, performance, hiring), area chart "Time to hire", bars "Positions hired", **Quick Actions list** (Run Payroll, Hire Employee, Add Time-Off, Approve Expenses, View Reports), stacked "Payroll cost overview". Figures are in rupees; UAE use not shown on this page. | None seen. | None seen. | Not observable. |
| **ZenHR** https://www.zenhr.com/en | Floating pill nav (Software, Resources, HR Tools, About, Partner), Arabic link and globe in the bar, Login, Request Demo. | Inter; headline 80px; teal `#008483` / `#00CDCA`; pill buttons radius 32; pastel gradient hero; hand-drawn Arabic tagline with an arrow. | No product image above the fold. Pages exist for UAE, KSA, Egypt and others. | **Arabic switch in the main nav**; Arabic handwriting accent in hero. | Own app listed on both stores (links on page). | Logo marquee. |
| **Yomly** https://yomly.com/ | Navy hero, right-aligned nav, single "Book a Demo". Stats row: 50+ countries, 250+ clients, 100,000+ daily users (their claim). | Inter body, Open Runde heading 56px; navy `#253F5A`; light-blue button. | Collage of small floating cards (Dubai Office headcount tiles, payroll info, employee profile) around a stock photo. | None seen. | None seen. | Sparkle accents only. |
| **Odoo** https://www.odoo.com/app/payroll | Minimal bar: Payroll dropdown, Overview, Features, Sign in, "Try it free". | Hand-script coral word in a heading; mauve buttons. | Frame shows the real app **top bar**: app name, Dashboard, Employees, Time Offs, Payslips, Reporting, "+", activity badges, company switcher. The body of the frame was **blank** in the capture (loaded later), so no dashboard was seen. | None seen. | None seen. | Not observable. |
| **Zoho People** https://www.zoho.com/people/ | Two bars: Zoho global product row above the product bar. A banner offers the US site, so content is geo-switched. | Large black headline; blue CTA; red sign-in. | Lower hero is a dark AI panel (cut off). | None seen. | None seen. | Not observable. |
| **Zoho Books UAE** https://www.zoho.com/ae/books/ | Same two-bar shell, UAE-EN selector with flag; a Ministry of Finance e-invoicing banner. | Blue full-bleed hero, yellow headline highlight. | Left list (Home, Items, Banking, Sales, Customers, Estimates), Receivables and Payables cards with a current/overdue bar. Amounts read like "AED3,84,500.00": lakh-style grouping and no space after AED, which looks like a localisation slip in the mock-up. | None seen. | None seen. | Not observable. |
| **Darwinbox** https://www.darwinbox.com/ (en-us) | Navy hero, dense nav with a "New" badge (Products, Interactive Demos, Industries, Why, Resources, Customers, Company, Pricing), language selector EN-US, announcement bar. | Switzer headline 48px; coral `#FF6058`, yellow pill button `#FDDB5D`. | Hero embeds an "Ask me anything" assistant bar; stats 1,400+ customers, 6M employees (their claim); Gartner badge. | None seen. | None seen. | Logo marquee, carousel. |
| **Paylite** (extra, Dubai) https://www.paylitehr.com/ | White bar, Arabic link "عربي", Login, Talk to Sales, Request a Demo. | Serif display headline, green CTA, lavender hero with a curved edge; checklist incl. "GCC Labour law compliant" (their claim). | None above the fold. | Arabic link in the bar. | None seen. | Not observable. |
| **Wafeq** (extra, UAE accounting) https://www.wafeq.com/en-ae | Utility bar with sales phone, UAE flag selector and "عربي". | Dark navy grid hero, blue CTA. | A **live countdown card** to e-invoicing deadlines, and an **interactive AI chat panel** in the hero with tabs (E-invoice, From Excel, VAT return, Tax questions, Check my books). | Arabic link in the utility bar. | WhatsApp button floating bottom-right. | Live ticking countdown. |
| **Sage Middle East** (extra) https://www.sage.com/en-ae/ | Metadata read only; no visual claim. | | | | | |

## 4. What the market does, and where it leaves room

1. **Every vendor leads with a saturated colour** (violet, teal, navy, blue,
   coral). None uses ink on paper. This is a real gap for a bank buyer, and it
   is also a risk: monochrome can read as unfinished unless typography,
   numerals and spacing carry the brand.
2. **AI assistant in the hero** is the 2026 pattern (Bayzat, Darwinbox,
   Wafeq, Zoho). It sells; it is also where a bank buyer worries about
   accuracy.
3. **Social or KPI homes.** Bayzat opens on a newsfeed; Keka on a KPI strip
   plus quick actions. Both use colour charts.
4. **Arabic is a toggle, not a design.** Four vendors show an Arabic link; none
   shows an RTL screen publicly. Reviewed, fully mirrored Arabic is open
   ground.
5. **Stock photography carries the people.** We cannot and should not copy that.
6. **Compliance badges** (ISO, SOC, ministry accreditation) are used as proof.
   Our rules forbid regulator claims on screen, so we compete on traceable
   numbers instead.
7. **Phone:** only Bayzat shows a phone UI (bottom bar, tile grid).

## 5. Our app today (captured this session, tip `b2cd6f15`, 1440x900 and 360x740)

- Sign-in is a picker of named people with grade chips (no password; demo).
- HR Home: black "fictional data" banner; top nav Home, People, Operations,
  Pay, Reports, Setup; one headline ("2 bank details are missing. Pay is held
  until they are fixed."); a 56px light-weight AED 933,730 with smaller
  decimals; progress bar, held-out amount, one ink primary button, a four-step
  indicator; a June to October line with the unpaid month dashed; three
  movers; then "Priorities" chips (18 expiring documents, 3 letters, 5
  requests, ...).
- Phone: 5-item bottom bar (Home, People, Operations, Pay, More) and a floating
  "Clock in" pill; the hero keeps the figure at 48px and the button full width.
- Arabic (`?ar=1`, then the switch): `dir=rtl`, nav, search and the shell
  mirror, an amber note says the Arabic awaits a native reviewer, but chart
  axis words, mover names and reasons, "Priorities" and the order line stay in
  English, and "Ordered by urgency..." gets its full stop on the wrong side.
- Prior critiques (not re-measured here): craft 7.8, motion 7.3, phone 7.3;
  Home is a 2,830px page; Reports index is a 3,380px list; many tables are
  plain grids (`2026-11-27-rescore-2-laptop.md`, `2026-11-27-motion-audit-2.md`).

## 6. Ranked: where we beat them

1. **A number you can interrogate.** "Why this number" with sources: no
   competitor mock-up shows it. Strongest differentiator.
2. **One decision per Home.** A single headline and one primary action beats
   Bayzat's newsfeed and Keka's multi-card strip for a payroll owner.
3. **Money typography.** 56px light figure with quiet decimals and correct UAE
   grouping; Zoho Books' own UAE mock-up shows lakh-style grouping.
4. **Ink-only discipline with colour kept for state, with a word.** Cleaner and
   more private-bank than any hero above. Contrast verified (18.06:1).
5. **Hide amounts.** Not seen anywhere in the set.
6. **RTL as real mirroring** (nav, search, shell flip) already exceeds every
   public Arabic treatment seen, though it is not finished (below).
7. **Phone bottom bar plus Clock in** matches Bayzat's pattern without photos.
8. **Command search with shortcut hint** (prior rating 8).

## 7. Ranked: where we are behind

1. **Arabic is unreviewed and mixed with English** on the first screen a
   Gulf buyer will switch to.
2. **No assistant or "ask" entry** while four rivals put one in the hero.
3. **Home length and the Reports index** (prior: 2,830px and 3,380px) against
   Keka's compact KPI strip plus quick actions.
4. **No at-a-glance KPI strip or quick actions** on Home.
5. **Plain tables** outside the hero path (prior).
6. **Phone has no tile grid of everyday jobs** (Bayzat shows one).
7. **No look-and-feel proof outside the app** (no site, no case studies):
   out of scope here, noted so it is not forgotten.
8. **Empty, loading and error states** could not be compared (rivals' are not
   public); ours are unaudited in this pass.

## 8. The 15 highest-impact upgrades (within our rules)

Rules held for every item: ink, paper and grey only (state colour with a
word, as today); type tokens 12/13/15/17/22/28/56 only; Vite, React and CSS
modules; GSAP with a `prefers-reduced-motion` path; amounts honour Hide
amounts; no compliance or regulator claims; UX laws applied (Hick, Fitts,
Doherty, Von Restorff, Peak-end, Nielsen 1, 4, 7, 8 and state coverage). Items
that repeat a gap already named in the 27 Nov critiques are marked "carry".

1. **Arabic finish.** Translate chart axes, movers, reasons, chips and
   footnotes; localise month names; add an Arabic-Indic numerals option that
   keeps AED figures unambiguous; fix punctuation side; add a pseudo-locale
   test that fails when English text leaks into `ar`. Remove the review note
   only after a native reviewer signs off. Beats: every rival.
2. **"Ask" in the command palette.** Typed question ("who is on leave
   tomorrow", "October payroll held") jumps to the right screen with filters
   applied; suggestion chips like Bayzat's. Deterministic search, not
   generated answers, so nothing needs a proof claim. Beats: Bayzat, Darwinbox,
   Wafeq.
3. **KPI strip with hairline sparklines.** Four ink numerals (staff, held
   pay, expiring documents, requests) at the 28 token, 12-month grey sparkline,
   current month ink, each a link. Replaces the chip row's job. Beats: Keka.
4. **Quick actions list per role.** Five verbs with shortcut hints (Run
   payroll, Request letter, Add leave...), ink rows, keyboard first. Beats:
   Keka.
5. **Numeric typography system.** Tabular figures everywhere, right-aligned
   decimals, thin space after AED, UAE grouping tested in unit tests,
   sticky total rows, masks keep column width stable. Beats: Zoho Books mock-up.
6. **Home compaction (carry).** One hero, the KPI strip, one two-column band
   capped at three rows each; move repeats to Reports. GSAP ScrollTrigger
   shrinks the hero to a 56px bar holding the figure while scrolling; static
   under reduced motion.
7. **Phone everyday tiles.** A 2x3 grid at 44px minimum targets (Clock in,
   Request leave, Payslip, Letters, Documents, Ask), 12px labels, above the
   fold on 360px. Beats: Bayzat mock-up.
8. **Designed empty and filtered states.** Verb-first CTA, one sentence of
   value, "Clear all filters" on filtered zero, same footprint as the filled
   list so nothing jumps. Rivals' are not public, so this is quiet headroom.
9. **Layout-true skeletons.** Grey blocks sized like the final layout, the
   figure's decimal ghost included; respond inside 400 ms (Doherty). Fixes the
   400 ms Variance and Executive waits (carry).
10. **"Today" digest instead of a social feed.** Who is out, joiners, expiries
    and notices as a text timeline with initials avatars; no photos. Answers
    Bayzat's newsfeed.
11. **One chart grammar.** Ink series for the focus period, grey ramp for the
    rest, direct end labels instead of legends, dash or hatch for forecast,
    crosshair tooltip that respects Hide amounts, small multiples for
    departments. Beats: Keka's multi-colour charts on legibility.
12. **Paper previews.** Letters, payslips and reports shown as a sheet on a grey
    desk with the letterhead, sign-off stamps and a "Download PDF" beside it;
    one component for all of them (owner items 11 and 15).
13. **Table density control.** Comfortable and compact (row 44 and 32 px, text
    stays at the 13 and 15 tokens), sticky header, row actions on hover and
    focus, remembered per person. Nielsen 7.
14. **Role-adaptive Home headline (carry).** GM, IT and employees get their own
    first sentence and no disabled primary (rescore-2 item; verify on this tip).
15. **Provenance footers.** A hairline "Changed by X, 14:02" and source count on
    key cards, plus mask-aware print and PDF so a masked screen never prints
    amounts. Turns "trust the number" into the visible habit rivals' badges try
    to buy.

## 9. Method notes for whoever repeats this

- Screenshot URLs from Firecrawl are signed; pass the whole quoted URL to
  curl or you get 403.
- Run one browser at a time; close Playwright before any other browser tool.
- Built with `vite build --outDir <scratch>`, served by `python3 -m http.server`
  on 4173. The pre-existing `apps/web/dist` in the shared checkout was stale
  (05:44, no `index.html`) and was not used.
