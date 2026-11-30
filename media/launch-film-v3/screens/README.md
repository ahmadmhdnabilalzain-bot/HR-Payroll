# Video-only screens (launch film)

Screens the app does not have yet (finance desk, the full PRO transaction, meeting scheduler and AI
meeting assistant, multi-entity payroll, bank-channel payment, learning and engagement, store apps),
drawn for the film in MubinFlow's own UI. They live here, never in `apps/web`. Owner ruling: the film
shows the final product; these screens must be indistinguishable from the real product.

## How a screen is built

Each screen is one HTML file in this folder. It mounts inside the **real shell**, harvested from the
built app by `tools/harvest.mjs` (the product's own DOM, stylesheet `shared/app.css`, fonts):

```html
<!doctype html><meta charset="utf-8"><title>Bank reconciliation</title>
<script src="shared/frame.js" data-role="gm" data-area="Finance" data-tab="Bank reconciliation"></script>
<style>/* page-only helpers, tokens only */</style>
<template id="page">
  <div class="_page_...">  <!-- the content of <main>, exactly as the product writes it -->
  ...
</template>
```

- `data-role`: `hr` (Fatima Al Ketbi), `gm` (Khalid Al Nuaimi) or `employee`. `data-area`: the rail item to
  light (Home, Inbox, People, Operations, Pay, Finance, Reports, Setup). `data-tab`: the tab-strip label.
- `data-bare="1"`: no shell (the PRO's link page, a phone screen). Give the body your own layout.
- **Use the product's real markup and class names.** `shared/ref/<name>.html` holds the real `<main>` markup
  of 57 product pages (hashed class names such as `_title_1vb3v_102`), all styled by `shared/app.css`.
  Find the real page closest to what you need (`ledger-journals`, `payables`-like lists, `person`, `tasks`,
  `my-tasks`, `payrun-check`, `payrun-approve`, `payslip`, `why`, `audit-checked`, `expenses-hr`, `bills`,
  `statement`, `rep-summary`, `messages`, `engagement`, `appraisals`, `emirati`, `pension`, `home`...), copy its
  structure and change the words and numbers. Real captures of the same pages are in `../kit/public/cap/<name>.png`
  (2880x1800): look at them first. Write new CSS only for something no real page has, in a `<style>` block,
  using only the product tokens (`var(--color-*)`, `--space-*`, `--radius-*`, `--text-*`), the type scale
  12/13/15/17/22/28/56, weights 400/500/600, IBM Plex Sans (already loaded), hairlines `1px var(--color-divider)`,
  cards `var(--color-surface)` with `--radius-panel`, no shadows on cards, no gradients, no new colours.
  State colour only as the product uses it: a small dot plus a word (amber `--color-warning` = check,
  green `--color-success` = done, red `--color-danger` = stops pay). Primary button = ink. Icons: the
  product's stroke icons (24 viewBox, stroke 1.5, round caps), copied from the refs.

## States (how the film animates a screen)

`?s=N` selects a state (default 1). In markup: `data-from="3"` (shown from state 3), `data-until="3"`
(shown before 3), `data-only="2,4"`, `data-class-from="3:someClass"`, `data-class-until="3:someClass"`.
Elements that fail are removed. Each state is one settled picture; the film cuts or morphs between them
and adds the cursor, click, highlight and count-up itself. Keep the layout **stable between states**
(an element that changes must not move its neighbours) so a swap reads as a change in place.

List every page in `manifest.d/<group>.json` as `{ "pages": [{ "page": "name", "states": N }] }` (optional `"vp": [w,h]`).
Shoot: `node screens/tools/shoot.mjs name` (writes `kit/public/cap/v-<name>-s<N>.png`, 2880x1800).
For a quick look: `CAP_OUT=<scratch dir> DSF=1 node screens/tools/shoot.mjs name`.

## Built for the camera

The film never shows a whole screen for long: it crops to the one figure or control the spoken line is
about (a crop about 500 to 800 px wide of the 1440 px page, shown 1720 px wide). So:

- One idea per state, with one clear focal element; the focal figure or label large (22, 28 or 56 px).
- Short labels (the product's plain words). No lorem, no filler rows that need reading.
- Everything on a 1440x900 page without scrolling; the focal area between y = 180 and y = 800.
- Record in a comment at the top of the file, per state, the focal rectangle in page px: `s2 focus: x,y,w,h`.

## Data (fictional, fixed)

Company **Zarqan Demo Bank** (fictional). Entities: `Zarqan Demo Bank PJSC` (AED) and
`Zarqan Demo Services Ltd, DIFC` (USD). People (from the demo): Fatima Al Ketbi (HR manager),
Khalid Al Nuaimi (General manager), Karim Saade (Finance officer), Grace Wanjiru (HR), Arjun Menon
(Operations), Rafiq Hossain (Operations), Noora Al Shamsi (Retail and branches, UAE national),
Emily Carter (Information technology, DIFC entity), Aisha Al Marri (Corporate banking). The PRO is
"Hamdan Saeed, PRO" with no company name. The pay run is October: net pay AED 933,730.94 to 31 people.
The PRO case is **PRO-0001**: residence visa renewal for Rafiq Hossain, quotation AED 4,250.00,
promised in 5 working days. Today in the demo is Tuesday 27 October; use short day forms
("27 Oct", "Thu 29 Oct", "in 12 days"); never a year unless the real page has one. Money as the product
writes it: `AED 4,250.00` with the currency small and the fils lighter (copy the Money markup from a ref).

## Legal limits (every screen, every state)

- No claim of compliance, certification, or acceptance by any regulator, authority or bank (MOHRE, WPS as an
  authority, GPSSA, FTA...). The product *prepares, checks, supports, sends, records*. Never "approved",
  "accepted by", "compliant", "certified", "cleared", "filed with". People **sign off**; they never "approve".
  (HR "accepts" a PRO quotation: that word is allowed for the quotation only.)
- Checklists (e-invoicing readiness, VAT pack) are checks to run, never passed to an authority.
- Rules show their source and "as we read it". No product prices, no launch or deadline dates, no real
  company, customer, vendor or bank names. British spelling.
- No star ratings, download counts or store-approval wording.
