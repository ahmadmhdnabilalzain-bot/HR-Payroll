# Design direction

## Benchmark

From 3 December the benchmark is a general business-suite site: the
owner named a suite as his real competitor. Its site was not fetched
(it refuses automated clients); the points come from the lead's
description, and nothing was copied.

What a suite site does that this page now matches: it says the whole
business runs on one platform in the first line; it shows every app as
a grid directly under the headline; it is short; it repeats one action;
it shows the product.

Where this page deliberately differs: one line-icon set in ink and one
accent instead of many colours; product moments are engine output, not
screens, because no screen is shown unless it is real; and a section a
general suite cannot have, "Built for the UAE".

Where it still falls short of a suite site: no screenshots or video of
the application, no customer names or numbers, no pricing, no free
trial, and only the Pay and People groups have a real output to show.

The first benchmark (Rippling, Deel, Gusto; Stripe for craft) still
explains the product-as-interface approach of the worked example.

## The five lines

- Product: HR, payroll, finance and operations for UAE small and medium
  businesses, in one system that shows the calculation and the source
  behind every figure.
- Character: exact, candid, unhurried.
- World: the paper payslip and the bank's salary file; an accountant's
  desk with a highlighter on it.
- Moments: the payslip with its working, and the salary file with its
  validator report. Nothing else on the page carries colour. The module
  sections are deliberately quiet: icon, name, state, description.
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
| surface-2 | `#e9edf1` | every other module group and the worked example |
| mark | `#f7c948` | the highlighter mark. Approved by the owner, 3 December 2026 |

Type: Montserrat Variable for Latin, in the wordmark's two voices (600
for headings, 400 for text). IBM Plex Sans Arabic for Arabic (approved by
the owner, 3 December 2026; Montserrat has no Arabic). IBM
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

## Modules and icons

The owner's ruling (3 December): one section per module, an icon and
beside it a description; no page per module. The hero carries an index
of all 23 modules in five columns, so the first view shows the whole
system and each entry links to its section. Each group is one ruled
block with its name held at the side, which makes the sections read as
parts of one list instead of separate cards.

Sections are told apart by surface, not by lines: module groups
alternate paper and a slightly deeper paper, the salary file sits on
ink, and the page closes on ink with the contact form and footer.

The icons (third version, 3 December) are a family drawn for this site
in `src/components/ModuleIcon.astro`: a 48 px grid, bold filled
geometric shapes in two tones, ink and the accent, with paper cut-outs
and one grey step. They sit at 52 px in white rounded tiles with a soft
shadow. This is the one place the page spends its boldness, so the
accent now appears in the icons as well as in the highlighter mark. No
icon pack is used and no other site's icons were referenced.

The grid is the module section: choosing a tile opens its description
under that row. The earlier wall of 23 descriptions is gone, which
brings the page to about 5,200 px at 1440. Each tile carries its
name and one descriptor of at most seven words.

## Why the worked example is a payslip

The repository's own statement of the product's edge is "payroll that is
correct, explainable and source-cited". A payslip that explains itself is
that sentence made operable, and it is real: the figures and sentences
are the engine's output. It first stood in the hero; after the owner's
ruling that payroll is one module among many it moved below the modules
as the worked example. The rejected alternatives were a dashboard mock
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
