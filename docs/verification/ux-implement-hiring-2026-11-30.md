# UX implement: hiring (HIR) 2026-11-30

Branch `ux/hiring`. Findings use the review ids H1..H33 (area file
`docs/ux-review/findings/hiring.md`).

## Done

- H1: CvSave renders `t(n)` for nationality options (no raw
  `swRecruiting.natOT`).
- H7: Skills fieldset reset (`.skills`, no groove, legend 13 px muted);
  `.tick` rows are 44 px with 20 px checkboxes, `accent-color`. Selects
  keep the shared `.field` style (no new chevron: skipped).
- H6: budget figures are a KPI row (`.kpis`): 22 px, "Left" 28 px (new
  `Money size="xl"`, extends ui/Money compatibly), 1 px divider
  between columns, no dotted rule at rest (hover still shows it). Totals
  unchanged (unit test pins 1,395,284.67 / 340,659.67 / 759,600.00 /
  295,025.00 and Hide amounts). The meter shape was not changed.
- H4: `--radius-md` and `--radius-sm` replaced in the five talentx CSS
  files (cards/blocks panel 12, inputs/chips/pills control 8).
  `tests/unit/css-custom-properties.test.ts` fails on any `var(--x)`
  without a fallback declared nowhere (CSS or inline in TSX). Still
  allowed (other areas, not mine): `--radius-md`, `--radius-sm` in
  notify/cards/chatcards and reports/builder/viewsPanel.
- H15 (partly): the recruiting offer letter is drawn on `Paper` with
  leader pay lines through `<Money>`, same words as the PDF. Not in the
  golden walk (letter text is absent from golden).

## Skipped

- H2 (second "Offers"): the tab strip is nav-owned; recorded. Fix needs
  the `people/moves` entries removed or `#/people/moves/offers`
  redirected, and both pages to read one status.
- H15 rest (Sign off into the right rail, one download control): kept
  the action layout; risk to e2e. H16, H3, H33 are nav or other owners.
- H5, H8-H14, H17-H32: not reached (priority list only).

## Decisions

- `lg` money weight stays 500 (shared component), not 600.
- Did not add `--radius-md` as a token: replacing keeps the other two
  areas' fixes with their owners.

## Tests run

tsc clean; `pnpm lines` ok; vitest: hiring-ux (new), css-custom-
properties (new), hiring, recruiting, ats-cv, talent, tokens, rtl-css,
talentx-switch, ui-conformance: all pass. No Playwright.
