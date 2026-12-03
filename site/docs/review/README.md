# Home page review pack, 3 December 2026

Captures: `home-{en,ar}-{375,768,1280,1440}.png` (full page) and the same
names with `-fold` (first view). Made by `pnpm review` from the built
site in headless Chromium at device scale 1.

## Results (`pnpm check`, all on the built site)

| Check | Result |
|---|---|
| Build | 2 pages, no warnings |
| Typecheck (`astro check`, `tsc`) | 0 errors, 0 warnings, 0 hints |
| Lint (ESLint strict) | clean |
| Unit tests | 30 passed |
| Browser checks | 37 passed |
| axe, WCAG 2.0 to 2.2 A and AA, English and Arabic, default and changed states, 1280 and 375 px | 0 violations |
| Horizontal scroll at 320, 375, 768, 1280, 1440 px | none; no element crosses the viewport edge |
| CLS | 0.0000 in English and Arabic at 375 and 1440 px |
| Filled buttons in any view | at most 2 |
| Reduced motion | no animation, no transition, no smooth scroll |
| Third-party requests, cookies, storage | none |
| Inline script, inline style | none (the CSP in `public/_headers` holds) |

## Rounds after the first

Second round: the owner ruled that the page must present every module
with one section each (an icon and a description beside it) and no page
per module. The hero now names the whole product and indexes the 23
modules; the payslip became the worked example below them.

Third round, after the owner saw the page: build states are no longer
shown (no per-module label, no build table); the accent and the Arabic
typeface are approved; icons are larger; sections are separated by
surface, with the salary file and the closing contact section on ink.

Fourth round (lead's review): the hero carries a compact cut of the
worked payslip; the "not computed" list is off the page and the sources
section is recast around the five statuses; Arabic module text is
balanced so no word sits alone on a last line at 1440 px. One caveat is
kept on purpose: the salary-file layout follows two bank guides and is
not confirmed by MOHRE or a bank test. It appears in the section text
and in the checker's own report, which is shown as the checker prints
it.

Fifth round (owner: the real competitor is a business suite): new
first line ("Your whole company on one system, built for UAE rules"),
all 23 modules as tiles under the hero, module sections in columns, a
"Built for the UAE" section with sources and the engine's end-of-service
output, and one repeated action, "Request early access". The page is
about 7,100 px tall at 1440 (it was about 10,200).

Sixth round (owner sent a print of the competitor's home page): the
first screen is a centred statement and one action; the module grid is
the module section, with bold two-tone icons, group chips and a
description panel that opens under the chosen tile; three product
moments follow; "Built for the UAE" is six cards; the closing carries
two reassurances. Each tile has a descriptor of at most seven words.
About 5,200 px tall at 1440. Extra captures:
`grid-open-payroll-{en,ar}-1440.png` and `grid-open-exits-en-375.png`.

The captures here are of the sixth version. Two pages exist, one per
language.

## Not verified

- Frame rate on real hardware (Asus VivoBook in Edge, iPhone 13). The
  container has no GPU. The page animates transform and opacity only and
  runs no script per frame, but that is design, not a measurement.
- Safari and Edge. Only Chromium ran. The payslip and file use the CSS
  `:has()` selector (Safari 15.4 and later, Edge 105 and later); older
  browsers show the default line only.
- Screen-reader behaviour with a real reader. axe passes, but the
  working panel changes by CSS and is not announced as a live update.
- The Arabic copy has had no native review.
- The page describes all 23 modules in the present tense with no state
  beside them. Six of them run only in the demo and two are partly
  built (`../MODULES.md`). No module was run to confirm its state.
- WPS wording was checked against the repository's research notes
  (`docs/research/2026-11-25-wps-primary-sources.md`). The official
  pages could not be re-read from this session (the network blocks
  them), so nothing was re-verified at source today.
- The contact endpoint was tested as a function in unit tests, not on
  Cloudflare.
- `_headers` (CSP, noindex) is a Cloudflare Pages file and was not
  exercised by the local server.

## Ruled by the owner, 3 December 2026

- Accent `#f7c948`: approved.
- IBM Plex Sans Arabic for Arabic text: approved.
- Build states are not shown to visitors.
