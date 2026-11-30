# UX implement: CRM and Sales (area crm), 2026-11-30

Branch `worktree-agent-a7d7009e0ad226efa`, on top of e5d9e3e9. Findings:
`docs/ux-review/findings/crm.md` (ids C1 to C29; the brief calls them
CRM-*). Golden text was the binding constraint: the golden walk visits
`#/crm`, `/leads`, `/pipeline`, `/quotes`, `/renewals`, `/nudges`,
`/reports`, `/templates`, `/contracts/*`, `/pos/*`, `/sales/*` as sorted
unique text lines. Every change below on those routes keeps each text
line identical; only structure and CSS moved. Quotation detail
(`/crm/quotes/quote-s1`) and the opportunity page are not golden routes,
so their text could change.

## Done

- C5 quotation as a document: `Quotes.tsx` renders `PaperDesk` + `Paper`
  (new `wide` prop, compatible): letterhead, parties block, lines on the
  shared `DataTable` (money columns `end`), totals right-aligned at 320px
  under the amount column, Total 17px/600 over a 2px rule, sign-off stamp
  once signed off, Download PDF in the desk side column (one button, no
  second filled button). Versions, nudges, files and timeline stay below.
- C6 sign-off record: value is "Rashid Al Falasi, 13 October 2026" (reuses
  `quo.byOn`, no new strings), the "Sign off needed" line shows only
  while draft or waiting, header state word is the quote's own ("Sent",
  tone by state) via a new optional `state` on the CRM `Page`.
- C4 overview: `Tiles cols=3` of `Tile`, whole tile is the link, no
  underlined titles, no orphan. Figures 28px: `Money` gets compatible
  size `xl` (28, AED/fils 15); `Amt` takes a `size`. The forecast tile
  holds an explain button so it cannot be one link: its title is the
  link. `Tile.label` widened to ReactNode. "How it works" is a
  `Card variant="section"`.
- C2 board: open stages share one row (`--open` count set from the
  template, `minmax(0,1fr)` from 1000px), Won and Lost wrap to a second
  row; below 1000px `repeat(auto-fill, minmax(200px,1fr))`, phone one
  column. No sideways scroll, so "Under review" (the demo deal) is on
  screen at 1280.
- C11 pipeline totals at 22px (`Money lg`), explain trigger 44px.
- C1 opportunity page: module tabs rendered (`Quotations` is a link
  again), its quotations are a `DataTable` (reference, state, valid
  until, total end-aligned, whole row a link), stage as header state
  word.
- C21 (quotation part): quote states use `Status` (dot and word), same
  text.
- C24 (quotation part): removed the page-level "Timeline" and
  "Attachments" h2s that doubled the panels' own headings.
- C16 Contracts "Rules used" pill centred (`inline-flex`).
- C27 (sort half): forecast explain rows sorted by weighted value
  descending (ties by id). The "7" on the total row comes from the
  shared explain component (`components/explain`), not this module.

## Skipped, with reason

- C8 copy ("Every Opportunities by stage", "Add Opportunity", "New
  Lead"): those exact lines are in `e2e/golden/*.golden.txt`
  (`#/crm/pipeline`, `#/crm/leads`). Fix when the integrator regenerates
  golden: `words-pipeline.ts` `pipe.intro` / `pipe.add` and
  `words-leads.ts` `lead.new` (lower-case the inserted vocabulary word;
  add `crm.word(k, false).toLowerCase()` for English only).
- C15 document lists as DataTable (quotes, leads, contracts register, POS
  sales, invoices): a table adds header text to golden routes. Done only
  on the opportunity page. Proposed once golden is regenerated: the
  columns already exist as `quo.col.*`.
- C3, C7, C17, C18, C19, C23: navigation (module pill row, group strip,
  Setup scroll, phone pills): owned by the other session.
- C12 ("How it works" behind the info button), C20 ("Open" state word on
  index pages), C26 (activities rows): text on golden routes.
- C13, C14, C22 (Contracts/POS PageHead, one filter design, POS
  overview): change text on golden routes; larger migration, left.
- C9, C10 (column header hierarchy, drag), C25, C28, C29: not reached.
  C29 is done on the overview only.

## Conservative decisions

- Quote header state tone: "danger" for declined and rejected, "success"
  when signed off onwards, else neutral.
- Stamp shows only for a signed-off quotation (not draft, waiting,
  declined) using the shared `tpl.paperSignedOff` string.
- `quo.signedLine`, `quo.timeline`, `quo.attach` keys are now unused by
  the quote page but kept in both locales.

## Tests

`tsc --noEmit` clean, `pnpm lines` ok. New
`tests/unit/crm-ux-render.test.tsx` (6 tests: paper and stamp, one
sign-off record, state word, waiting quote keeps its needed line, Arabic
parity, opportunity tabs and table, overview grid, board open count).
Ran `tests/unit/crm*` and `tests/unit/contracts*`: 22 files, 357 tests
green before the new file; also money-scan, papers, demo-money,
pos-money (39 tests green with the new file). The full `tests/unit` run
was started but stopped after 10 minutes (machine shared with other
sessions); the integrator runs it.
No Playwright run (integrator).
