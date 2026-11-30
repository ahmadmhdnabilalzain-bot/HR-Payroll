# UX implement: HR and Payroll (hrpay), 30 Nov 2026

Branch `ux/hrpay`. Findings: `docs/ux-review/findings/hrpay.md`. No
headline figure was touched (only layout, order, CSS, one headline
sentence for the single-item case, and timing constants).

## Done

- HRP-01 `ui/templates/FilterList` (CSS in `templates.module.css`): when
  no row has anything in its action cell (`.rowActs:empty`), the 216 px
  column and its header cell are dropped (`:has`), so the header band,
  the rules and the data use the full card. The name column now has a
  180 px floor (`minmax(min(180px,100%),1.4fr)`) on desktop so a name
  stays on one line. Applies to every FilterList, header and rows alike.
- HRP-21 `FilterList`: a generated summary band needs two or more
  figures (`bandShown`). A lone total tile is no longer drawn. The
  words stay in the page as a visually hidden line, so screen readers
  and the golden text are unchanged. A band passed in by a screen
  (`summary`) is untouched.
- HRP-17 `home/StatusLead.tsx`, `home/PayRunHero.tsx`: after sign-off
  "Open the salary file" is the black primary button (was grey outline)
  and sits in the old button slot, with the stamp to its right. Phone:
  12 px above the stamp (`PayRunHero.module.css`).
- HRP-18 `ui/Toast.*`: Undo is 44 px high at every width (was phone and
  touch only); a toast with an Undo stays 8 s (others 5 s).
- HRP-06 `payrun/PayStep.tsx`, `RunHead.tsx`: the second heading "Pay"
  is gone; its sentence is the 17 px description under the h1 (only on
  the Pay step).
- HRP-05 (short form) `PayStep.tsx`: order is now figure card, then
  "The file in brief" and "What the file check found" side by side (one
  column under 900 px), then "The file's life", ledger and
  reconciliation, then the lines. No text changed.
- HRP-29 `i18n/en/home.ts`, `i18n/ar/home.ts`: the single-item form
  reads "1 bank account number needs fixing. Check it before sign-off."
  (Arabic matched). The plural form, which the golden contains, is
  unchanged.
- HRP-04 `people/PeopleRows.tsx`, `PeopleWorkspace.module.css`: under
  640 px and on touch (`hover: none`) the end "Open" and its key chip
  are hidden, the status shows after the department on the second line
  (aria-hidden copy; the screen-reader word is unchanged) and the name
  takes the row. Desktop text is unchanged.
- HRP-13 `components/explain/assembly.ts`: gap 48 (phone 40), step 200,
  span 500; the CSS `--steps-ms` is 200 ms to match. The motion agent
  does not touch this file.

## Skipped or partial

- HRP-18 timing (toast 760 ms after the click on the bank-detail form):
  not changed. The delay is the amount's flight into the file total
  (`home/IssueRow.tsx` saves when the flight lands); showing the toast
  earlier would put an Undo on something not yet saved. Left as is.
- HRP-24 (not-found with a button): `pay/parts.tsx` `NotFound` is shared
  by many pay screens and its words may be in the golden walk; skipped.
- HRP-06 on Review and Fix steps (their own h2) not touched: only the
  Pay step was asked.
- HRP-05 long form (collapse "The file's life" into a strip) not done.
- Migration of other screens onto shared components: not reached;
  HRP-02, 03, 07 to 12 and the rest stay open.

## Golden text

No golden file edited. Expected unchanged: the hidden band line keeps
"In this list"; "Pay" remains as the crumb; the plural bank-detail
sentence is identical. The single-item sentence and the People status
second line (phone only) are not in the desktop golden walk.

## Tests

- New `tests/unit/ux-hrpay.test.ts` (band rule, toast lifetime).
- `tests/unit/explain-assembly.test.ts` updated to gap 48, step 200.
- `pnpm exec tsc --noEmit` clean, `pnpm lines` ok.
- Ran: ux-hrpay, explain-assembly, paycorr-render, payfx-cutoff-review,
  no-animate, peopleterms-render. Whole `tests/unit` run: see the final
  report.
