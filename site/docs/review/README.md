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
| Unit tests | 27 passed |
| Browser checks | 34 passed |
| axe, WCAG 2.0 to 2.2 A and AA, English and Arabic, default and changed states, 1280 and 375 px | 0 violations |
| Horizontal scroll at 320, 375, 768, 1280, 1440 px | none; no element crosses the viewport edge |
| CLS | English 0.0000 (375 and 1440 px); Arabic 0.0025 (375), 0.0011 (1440) |
| Filled buttons in any view | at most 2 |
| Reduced motion | no animation, no transition, no smooth scroll |
| Third-party requests, cookies, storage | none |
| Inline script, inline style | none (the CSP in `public/_headers` holds) |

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
- WPS wording was checked against the repository's research notes
  (`docs/research/2026-11-25-wps-primary-sources.md`). The official
  pages could not be re-read from this session (the network blocks
  them), so nothing was re-verified at source today.
- The contact endpoint was tested as a function in unit tests, not on
  Cloudflare.
- `_headers` (CSP, noindex) is a Cloudflare Pages file and was not
  exercised by the local server.

## Proposals the owner should rule on

- Accent `#f7c948`, used only as the highlighter mark. The brand files
  define no accent.
- IBM Plex Sans Arabic for Arabic text. Montserrat has no Arabic.
- IBM Plex Mono for file contents only.
