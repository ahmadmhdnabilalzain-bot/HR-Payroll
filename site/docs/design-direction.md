# Design direction

## Benchmark

Product sites: Rippling, Deel and Gusto. Craft reference: Stripe.

What they do that this page matches:

- Rippling and Stripe show the product as working interface built in the
  page, not as a screenshot in a browser frame. Here the hero is a payslip
  the visitor can operate.
- Stripe makes one technical object per section the subject (an API
  response, a ledger line) and keeps everything around it quiet. Here:
  one payslip, one salary file, one list.
- Gusto writes like a person talking to a small-business owner. The copy
  here uses short declarative sentences and no claims that cannot be
  checked in the repository.
- Deel shows compliance as specifics (named documents and rules) instead
  of badges. Here every rule on screen names its law article or says
  "engine convention, not law".

What they do that this page does not copy: logo walls, customer counts,
awards, pricing tiers, stock photography, product tours behind a form.
MubinFlow has none of these to show and the page says "In development".

## The five lines

- Product: payroll for UAE small and medium businesses that shows the
  calculation and the source behind every figure.
- Character: exact, candid, unhurried.
- World: the paper payslip and the bank's salary file; an accountant's
  desk with a highlighter on it.
- Moments: the payslip with its working, and the salary file with its
  validator report. Nothing else on the page carries colour.
- Signature: the highlighter mark. The one accent colour appears only as
  the mark over the line or field being explained.

## Tokens

| Token | Value | Use |
|---|---|---|
| ink | `#10151c` | text, filled button, the salary-file band |
| paper | `#f4f6f8` | page background |
| sheet | `#ffffff` | the payslip only |
| text-2 | `#434c59` | secondary text on paper |
| text-3 | `#5b6471` | muted text on paper |
| rule | ink at 12% | hairlines |
| mark | `#f7c948` | the highlighter mark. PROPOSED: the brand files define no accent |

Type: Montserrat Variable for Latin, in the wordmark's two voices (600
for headings, 400 for text). IBM Plex Sans Arabic for Arabic, PROPOSED:
Montserrat has no Arabic and the brand files name no Arabic face. IBM
Plex Mono only for file contents and file names, where the fixed pitch
is what the bank sees.

Sizes: 13, 15, 17, 22, 28, then a fluid display size from 40 to 76 px.
Spacing on a 4 px grid. Radii: 8 controls, 12 sheet.

Buttons: one filled style (ink on paper, paper on ink). At most two
filled buttons are visible in any view.

## Motion

Two authored transitions, both transform and opacity only:

1. The mark sweeps across a payslip line when it is chosen (180 ms).
2. The working fades and rises 6 px when it changes (220 ms).

No scroll-driven animation, no parallax, no looping motion, no script
running per frame. `prefers-reduced-motion` removes both.

## Why the hero shows a payslip

The repository's own statement of the product's edge is "payroll that is
correct, explainable and source-cited". A payslip that explains itself is
that sentence made operable, and it is real: the figures and sentences
are the engine's output. The rejected alternatives were a dashboard mock
(the web app is paused, so it would be invented) and a screenshot of the
demo (a screenshot standing in for product).

## Arabic

Full structural parity: `dir="rtl"`, logical properties only, mirrored
layout, Western digits, Latin kept for `MubinFlow`, `IBAN`, `WPS`, `SIF`
and file contents, which are isolated left-to-right. The Arabic copy was
written for this page in Modern Standard Arabic following
`docs/arabic/glossary-2026-11-30.md`. It has NOT had a native review.
The engine's Arabic sentences are the engine's own and carry the repo's
"NEEDS NATIVE REVIEW" status.
