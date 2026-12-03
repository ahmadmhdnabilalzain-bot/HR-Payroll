# MubinFlow public website: spec

Date: 3 December 2026. Scope of this round: the home page only, in English
and Arabic. Inner pages wait for the owner's view of the home page.

## What the site is for

MubinFlow is HR and payroll for UAE small and medium businesses, made by
QuotesDone Technologies in Dubai. It is in development: no customers, no
pricing and no launch date are stated anywhere, because the repository
states none. A visitor should leave knowing what the product does that
others do not (it shows the working behind every figure), what state it is
in, and how to write to the company.

## Sources of fact

Every product statement on the page comes from the repository:

| Statement | Source |
|---|---|
| Payslip figures, trace, explanations | `packages/engine` run on `cases/payroll/overtime-day-night.json` |
| SIF lines and validator report | `packages/wps` (`payslipToSifEmployee`, `generateSif`, `validateSif`, `renderReport`) |
| Source statuses and the no-default rule | `HANDOVER.md`, "WPS layout" section, last paragraph |
| "Layout matches two bank guides. Not confirmed by MOHRE or a bank test." | printed by `renderReport`; `docs/research/2026-11-25-wps-primary-sources.md` |
| Build state of each part | `HANDOVER.md`, "Program status (plans)" |
| Company name, licence, sister products | the owner's brief |

`scripts/generate-sample.ts` writes `src/data/sample.json` from the product
code. The site never types a payroll figure by hand; `tests/unit` fails if
the displayed working does not reproduce the engine's result.

The person, employer id and bank account in the sample are fictional and
the page says "Sample data" beside them.

## Pages

| Page | State |
|---|---|
| Home, `/` and `/ar/` | built in this round |
| Payroll (how the engine works, end-of-service settlement) | later |
| WPS salary file | later |
| Privacy notice (PDPL) | later; needed before launch |
| Contact | section of the home page for now |

## Home page, top to bottom

1. Header: wordmark, three in-page links, language link, one button.
2. Hero: headline, one paragraph, one button and one text link, the status
   line. Below it the payslip: choose a line and its working, the engine's
   own sentence and the rules it used appear beside it.
3. The salary file: the same payslip as SIF lines. Choose a field to read
   what it holds. A switch mistypes one digit of the account and shows the
   validator's real finding.
4. What it will not guess: the five source statuses and the "not computed"
   list the engine prints on every payslip.
5. Where the build stands: a plain table of parts and states.
6. Contact form: name, e-mail, message.
7. Footer: company facts, sister products, language.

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
  Canonical origin `https://mubinflow.com`.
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
