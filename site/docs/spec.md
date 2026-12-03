# MubinFlow public website: spec

Date: 3 December 2026. Scope of this round: the home page only, in English
and Arabic. Inner pages wait for the owner's view of the home page.

## What the site is for

MubinFlow is HR, payroll, finance and operations software for UAE small
and medium businesses, made by QuotesDone Technologies in Dubai. It is in development: no customers, no
pricing and no launch date are stated anywhere, because the repository
states none. A visitor should leave knowing what the product does that
others do not (it shows the working behind every figure), what each of
its modules does, what state it is in, and how to write to the company.

## Sources of fact

Every product statement on the page comes from the repository:

| Statement | Source |
|---|---|
| Payslip figures, trace, explanations | `packages/engine` run on `cases/payroll/overtime-day-night.json` |
| SIF lines and validator report | `packages/wps` (`payslipToSifEmployee`, `generateSif`, `validateSif`, `renderReport`) |
| Source statuses and the no-default rule | `HANDOVER.md`, "WPS layout" section, last paragraph |
| "Layout matches two bank guides. Not confirmed by MOHRE or a bank test." | printed by `renderReport`; `docs/research/2026-11-25-wps-primary-sources.md` |
| Modules, their descriptions and states | `docs/MODULES.md` (from `docs/catalogue/mubinflow-baseline.md` and the folders it names) |
| Company name, licence, sister products | the owner's brief |

`scripts/generate-sample.ts` writes `src/data/sample.json` from the product
code. The site never types a payroll figure by hand; `tests/unit` fails if
the displayed working does not reproduce the engine's result.

The person, employer id and bank account in the sample are fictional and
the page says "Sample data" beside them.

## Pages

The site stays small: no page per module (owner's ruling, 3 December).

| Page | Paths | State |
|---|---|---|
| Home | `/`, `/ar/` | built |
| Privacy notice | `/privacy/`, `/ar/privacy/` | built; an engineering draft that needs a legal check |
| Terms of use | `/terms/`, `/ar/terms/` | built; an engineering draft that needs a legal check |

Six pages in all. Launch files: `robots.txt` and `sitemap.xml` are
generated, `public/og.png` is the share image, and `launch.json` is the
one switch (see the README).

## Home page, top to bottom

Benchmark from 3 December: a business-suite home page (the owner sent a
print of his competitor's). The structure and confidence are taken from
it; no artwork, wording or name is.

1. Header: wordmark, three in-page links, language link, the action.
2. First screen: a centred statement ("One system for your whole
   company, built around how you work"), one line, the single action
   ("Book a demo"). No status line, no picture.
3. The module grid, which is also the module section: 23 tiles (icon,
   name, a descriptor of at most seven words) with group chips above.
   Choosing a tile opens that module's panel under its row.
4. Made to fit, on ink: the page's lead argument. The system is set up
   per client: who signs what, pay rules, words and papers, scope; the
   company's commitment to build what a client's process needs; how it
   starts. Then two product moments: the operable payslip and the
   salary file. (The end-of-service section gave way to this one; its
   figures remain in the Leaving module's panel.)
5. Built for the UAE: six plain cards, one argument each, with sources.
6. Closing on ink: the action, the form, two reassurances. Footer.

No pricing (the owner prices case by case), no customer proof and no
comparison: none exists and none is invented. The Assistant has no real
output in the repository to show, so it has no product moment.

## Engineering decisions

- Astro 7 static output, hand-written CSS with tokens, no UI kit.
- No GSAP and no animation library. Nothing on this page needs a timeline:
  the two interactions are radio groups and one checkbox, styled with
  CSS, and the motion is two short transform and opacity transitions. The
  page ships one small script, for the contact form.
- `site/` is its own pnpm workspace with its own lockfile, so the root
  lockfile and the product packages are untouched and Cloudflare Pages can
  build with `site` as the root directory.
- English at `/`, Arabic at `/ar/`. One typed dictionary per language; the
  type makes a missing Arabic string a compile error.
- Fonts are self-hosted (Montserrat Variable, IBM Plex Sans Arabic, IBM
  Plex Mono). No third-party request of any kind, no cookies, no storage,
  no analytics.
- `noindex` in the page head and in `public/_headers` until launch.
  Canonical origin `https://mubinflow.ae` (lead's ruling of 3 December 2026;
  written once, in `origin.json`).
- A strict Content-Security-Policy in `public/_headers`: no inline script
  or style.

## Contact form

The form posts to `/api/contact`, a Cloudflare Pages Function
(`functions/api/contact.ts`). The function validates the input and then
calls one clearly marked `deliver` step. The receiving address is read
from the `CONTACT_TO` environment variable and appears nowhere in the
repository or in client code. Until the lead wires a mail provider and
sets the variable, the function answers 503 and the page tells the
visitor the form is not connected yet. No paid resource was created.

## Checks

`pnpm check` runs typecheck, lint, unit tests, the build and the browser
checks (axe, no horizontal scroll at 320 px, CLS, filled-button count,
reduced motion, RTL). `pnpm review` writes the captures in `docs/review/`.
