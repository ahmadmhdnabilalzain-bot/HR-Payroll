# UX implement: finance (FIN-*), 2026-11-30

Branch `worktree-agent-a07d4b9f0c2cd6b7c` (suggested name `ux/finance`),
on top of e5d9e3e9 (shared Card, Tile, DataTable, PageFrame). Four
commits plus this note. Nothing pushed.

## Done, by finding id

| id | what changed |
|---|---|
| FIN-01 | `.table .num` (and `.num`) now end-aligns and uses tabular figures in the payables, assets, budgets and otherpay stylesheets (otherpay is the tax returns' sheet). The bill, the bill journal, the asset schedules and the budget grids line their decimals up. |
| FIN-02 | `#/ledger/trial`: the hero total, the Debit and Credit cells of every account and the total row open a working (dotted rule, same explain drawer as Statements). New `ledger/trialExplain.ts`; the working omits zero parts (no "AED 0.00" credit steps in a debit total). Only when something is posted, so the empty fresh-story page is unchanged. EN and AR words `t.ex.*`. |
| FIN-06 | Bill lines, bill journal, VAT boxes, corporate tax lines, supplier bills, suppliers, payment batches, fixed-asset register and budget list use the shared `DataTable` (header band, 48 px rows, end-aligned money, ruled totals row). Phone: the shared table scrolls with a sticky first column. |
| FIN-08 | Bills filter is the shared `Segmented` (no button plus underlined links). The assets and budgets segmented controls no longer stretch to full width (`.fit`). Counts in the labels were NOT added (see golden below). |
| FIN-09 | Bills, suppliers, payment batches, asset register (tag and description are separate cells, so no "FA-0001Laptop"), budget list are tables with columns and, where it makes sense, a total. |
| FIN-10 | Payables, assets, budgets and tax-return statuses are the shared dot and word (`ui/Status`); the black filled pill rules are deleted from the three stylesheets. The "Active" column on suppliers shows only while some supplier is waiting. |
| FIN-11 | Bill page: its state goes to the header (tone by state); the duplicate pill row is gone, so a Paid bill no longer says "Open". `PageHead` accepts `state={null}` for "no state word" (default unchanged: "Open"). |
| FIN-13 | VAT return and corporate tax: the browser `dl` is four tiles (payable or tax after relief as the first, period, due date, stage); the figure opens its working as before; boxes and lines are tables with `data-box` / `data-line` kept; the return tabs now sit under the title. `DataTable` gained `rowHead` and `rowData` (compatible). |
| FIN-14 | Journals: the journals table is now directly under the hero; "What posts next" and "Could not post" follow it. "Waiting for sign-off" stays above because it is an action. `ReportPage` gained an `after` slot. |
| FIN-04 | "Group view is off" / "denied" use `PageFrame` (gutter, column, title height), no state word, a real secondary button for the switch. |
| FIN-20 | Reconciliation summary scrolls into view (only if off screen) after Load and match and after accepting proposals. |
| FIN-21 | Gratuity posting checkbox: 20 px box and label on one line in a 44 px row. |
| FIN-22 | Asset register report: schedules and disposals are inside the report (`after` slot), so the page foot is last. |

## Skipped, with reasons

- FIN-03, FIN-07 (strip, sub-nav), FIN-12 title height, FIN-31 rail badge:
  navigation / shell, owned by another session.
- FIN-05 stray "Download" word: it lives in the shared report header
  (`DownloadData` in `ReportPage`), on every report route, and the word
  is on 40+ golden screens. Removing it changes every one. Left.
- "Open" word on the other 11 finance pages (FIN-11 remainder): the
  default is shared by every module and "Open" is in the golden text of
  those routes; pass `state={null}` per page when the golden is rebased.
- FIN-15 (redirect Trial to Statements), FIN-16 (hide hero and export
  when nothing is posted, add "Go to sign-off"): both change golden text
  on the empty fresh story and the second changes copy.
- FIN-17 empty states, FIN-18 card recipes, FIN-19 recon shell, FIN-23
  budgets-actual columns, FIN-24 phone table cards, FIN-25 clock-in bar,
  FIN-26 overview tiles, FIN-27 disabled button, FIN-28 chart of
  accounts, FIN-29 bank channel/feeds, FIN-30 explain stagger (shared
  designed motion with its own test): not reached in the time; none is
  on the demo's Story 2 spine apart from FIN-19 (shell, not mine).
- FIN-13 title copy ("VAT return", period in the lede) and FIN-14 hero
  as the posted total: both change golden strings and the second is a
  headline-figure decision. Left.

## Golden text: what the integrator must expect

The golden walk is exact (line sets and length). These routes keep every
existing string but gain table headers or lose composed sentences, so
`gm.golden.txt` / `hr.golden.txt` need a reviewed rebase (figure proof:
no headline figure moves):

`#/payables/bills`, `#/payables/suppliers`, `#/payables/payments`,
`#/assets/register`, `#/budgets/plan`, `#/taxreturns/vat`,
`#/taxreturns/ct` (headers, tiles, "Taxable income" now a fact line),
`#/assets/report` (order only; text identical), `#/ledger/journals`
(order only; text identical). `#/ledger/trial` empty state: unchanged.
New strings (en and ar together): payables `col.status`, `col.batch`,
`col.prepared`; assets `col.status`; budgets `lst.*`; ledger `t.ex.*`.

## Conservative decisions

- Took the findings' structure (tables, tiles) over golden stability on
  the six routes above, but reused existing words for every header
  that already existed and kept sentences intact where possible.
- Bill status tones: booked, signed off, paid = green; waiting = amber;
  declined = red; draft and the rest = grey.
- Segmented filter has no counts (would change visible text).
- ui-conformance baseline untouched (conformance not run; it is slow).

## Tests

`tsc --noEmit` clean; `pnpm lines` ok. New: `ledger-trial-explain.test.ts`,
`taxreturns-render.test.tsx`; extended `ledger-render`, `payables-render`
(tables, no pills, no "Open" on a Paid bill), `assets-render`,
`budgets-render`, `ui-shared`. Ran: ledger, payables, taxreturns,
assets, budgets, recon, gratacc, entities, ui-shared and ui-kit units,
all green. Whole `tests/unit`: 559 files, 6741 passed, 1 skipped, 0
failed (about 17 minutes). No Playwright or conformance run.
