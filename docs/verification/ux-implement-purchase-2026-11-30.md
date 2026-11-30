# UX implement: purchase (2026-11-30)

Branch `worktree-agent-ac07d11e8bbd780b7` (suggested name `ux/purchase`),
on top of `e5d9e3e9` (shared components). Area file:
`docs/ux-review/findings/purchase.md`. No push, no PR.

## What changed, per finding

| id | state | what |
|---|---|---|
| P2 | done | Receipt no longer prints "0 item lines move into stock"; the stock line shows only when lines moved. "In the journal: nothing, as this receipt has no value" is now "nothing is booked for this receipt yet" (en, ar). |
| P3 | done (copy) | Stock "Low stock" and "Receipts" no longer say "The purchase module is not part of this copy". The wording is neutral and true with or without the module; the two intro paragraphs on Low stock are one. The stock-side purchase port is still not installed (see skipped). |
| P4 | partly | Bill match: the result is the first thing (a bordered line, heavier when it does not match, dot + word), every number column is end-aligned, the difference is bold and signed (+), the page head state word is the match result ("Does not match" in the danger tone), lines table is the shared DataTable. Phone stacked cards not done. |
| P5 | done | Requisition and order: Sign off and Decline sit in the title row (`PageHead` actions). The reason box opens only after Decline is pressed. |
| P6 | done (wording, route) | "Waiting for you to sign off." when the viewer holds the step (requisition and order). Route is the shared `Spine` (no "1." numbering). SignStamp not used. |
| P7 | done for Purchase | Requisitions, Orders, Receipts, Bills lists are `DataTable` with `href` (whole row is the link, hover inside `@media (hover:hover)`), money columns end-aligned. Stock lists not converted. |
| P8 | done | Same: whole-row link on the four lists. |
| P9 | done | Requisition, order, receipt and bill are one `Paper` sheet (new `doc` prop: full width, no letter height): facts grid, lines in `DataTable` (numbers end-aligned), totals block end-aligned, one "How this is worked out" link on the order total. Root cause of the left-aligned numbers: `.table th` (0,1,1) beat `.num` (0,1,0); fixed in `payables.module.css` for every table that uses it. |
| P10 | done | Trail "Purchase / <list>" on document and form pages (PageHead renders it where there is no group strip); the grey back links are gone. |
| P11 | done | No "1 lines" (the row text is gone, the lines are in the table); "v2" only from the second version (page title, list). Orders filter: segmented state buttons with counts replace the three 371 px tiles and the state select. |
| P12 | partly | Commitments: order, due and late columns do not wrap (`nowrap` on `ReportColumn`, new, optional). The 150 px gap and the single Download control were not touched. |
| P14 | done | Bills list: "Match result" column (dot + word, danger for does not match) before "Status". |
| P15 | partly | Purchase overview: the two "posting hook" sentences and "It moves no money" are gone; "Take it back there, not here." gone. Overview tiles use shared `Tiles`/`Tile`. "Where this shows" folded into a "Related" fact on all four documents. Stock "Method" line left on every page (see skipped). |
| S1, S2 | done (css) | Security review and Second step get the page gutter and top space (CSS only; text unchanged). |
| S4 | done | Accounting map: rows that are not used yet say "Not used yet" instead of "Not mapped", so the header "All mapped" no longer contradicts them (en, ar). |
| P17 | partly | Valuation: the 56 px figure and the table come first; the reconciliation is a closed "Agreement with the books" section under the table (new optional `after` slot on `ReportPage`). Seed and column split not done. |

## Skipped, and why

- P1, P16, P19, P20 (navigation, group strip, rail, phone action bar):
  another session owns nav and shell.
- P3 wiring: the stock-side `PurchasePort` (`stock/ports.ts`) is never
  installed, so `reo.viaPurchase` can never show. Installing it changes
  the reorder suggestions (incoming lines), so it needs an owner ruling;
  the copy no longer lies, which was the demo problem.
- P15 Stock "Method" line: `stock-render.test.tsx` says "every page says
  the valuation method" (a deliberate rule). Removing it from ten pages is
  a decision for the integrator.
- P7 Stock lists (Items, Movements, Locations): Movements rows carry void
  controls; converting them is its own change.
- P4 phone stacked cards, P6 SignStamp, P12 gap and one Download, P13
  form errors, P17 seed and split columns, P18 empty states, P21 seed
  accounts, P22 purchase settings, S3 and S5 to S11 (Setup, IT): not reached.
- Receipts "Orders waiting for goods" and Bills "Ready to bill" stay as
  action rows: each row has its own button, which a whole-row link would
  cover.

## Golden text (needs the integrator)

The golden walk visits every Purchase and Stock list route, so the
conversion of the four lists to tables changes their text on purpose
(column headers, cell lines, no "PO-0002 v1", no "Operations, needed by
...", "Waiting for sign-off" etc.). `e2e/golden/*` was not edited. Lines
that change: `#/purchase/{requisitions,orders,receipts,bills,commitments}`
and `#/stock/{low,receipts,valuation}`, `#/setup/erp/gl` (stale copy, one paragraph, the
agreement section). Regenerate with
`GOLDEN_WRITE=1 ... playwright test e2e/golden-text.spec.ts`. Headline
figures are untouched (no figure on these routes is a headline).

## Tests

- New `tests/unit/purchase-ux-render.test.tsx` (6 tests): order sheet
  and end-aligned columns, orders table without v1, receipt copy, bill
  match result first with signed gap, Sign off and Decline in the title
  row with the reason box closed until Decline, no figure when amounts
  are hidden.
- Updated: `purchase-req-render` (route text), `purchase-po-render`
  (no "v1" on a first version).
- Run: `tsc --noEmit`, `pnpm lines`, purchase-*, stock-render,
  stock-reorder unit tests, then the whole `tests/unit`: 559 files,
  6741 passed, 1 skipped. No Playwright run (integrator).
