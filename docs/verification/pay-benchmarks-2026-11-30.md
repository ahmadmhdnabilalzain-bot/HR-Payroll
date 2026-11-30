# Pay benchmarks (competitor gap 17), 2026-11-30

## Built

A kernel module `apps/web/src/benchmarks/` (module.ts, module.ui.tsx,
state slice `benchmarks`, audit, area `benchmarks.bands` in Pay, Pay
controls). The client imports its OWN survey by CSV paste (columns grade,
job family, min, mid, max, source label, survey date; comma or tab
separated, quotes, thousands separators, BOM, Arabic-Indic digits, AED
prefix). The reader is strict and reports every fault with line and
column; nothing is saved while any fault stands. Amounts are monthly basic
pay in AED parsed to whole fils (bigint, no floats). A preview with a
"replace / append" choice comes before the save. Bands are stored per grade
("5" or "5C") and job family (department, job title or "All").

- Compa-ratio = basic pay / band midpoint, rounded once, half up, to
  hundredths. Position in band = (basic - min) / (max - min), rounded once
  to tenths of a percent; negative below the minimum, over 100% above the
  maximum. Both on `#/benchmarks/people` and on a person's Pay view
  (`PersonBand`, rendered only for HR and GM and only when a band matches).
- Pay-gap check `#/benchmarks/gaps` calls the existing
  `equityRows` (intel/workforce/equity.ts) unchanged, with each person's
  band midpoint swapped for the survey midpoint; the grade-ladder gap
  is shown beside it. Same groups (gender, nationality as context, tenure),
  same "under five is hidden" rule, explain drawer on the survey gap.
- HR and GM only (chairman reads, cannot import). IT, manager, employee get
  the shell's "not yours to open" page. Hide amounts masks bands (Money),
  and the compa-ratio, position, status and gap figures (dots), and shuts
  the figure drawers while hidden.
- No market data shipped. With nothing imported: "Import your own survey
  to see bands", no figure. A sample file loads by one click, labelled
  "Sample data for the demo, not market data" (also its source column).
- Audit: `pay.benchmarks-imported`, `pay.benchmarks-replaced`,
  `pay.benchmarks-cleared`; no amounts in any line.
- Arabic parity in `benchmarks/words.ts` (NEEDS NATIVE REVIEW).

## Routes

`#/benchmarks` (bands), `/people`, `/gaps`, `/import`. (A top-level section,
since `pay` is owned by the pay module.)

## Tests

- `tests/unit/benchmarks.test.ts` (23): parser edge cases, compa rounding,
  position edges, access, reducer, audit, sample, gap reuse.
- `tests/unit/flow-words.test.ts` (benchmarks words parity) and
  `tests/unit/kernel-registry.test.ts` (area, section, actions, state key,
  slice count) extended.
- `e2e/pay-benchmarks.spec.ts` registered in the `intel` shard. UNRUN.
  Note `pnpm e2e:shard verify` already reports session-reminder.spec.ts in
  two shards (core and session) on this branch, unrelated to this change.

## Touched shared files

`apps/web/src/people/Profile.tsx` (import and one `<PersonBand/>` line in
the Pay section), `apps/web/scripts/e2e-shards.mjs` (one spec name),
`tests/unit/kernel-registry.test.ts`, `tests/unit/flow-words.test.ts`.

## Remains

Native review of the Arabic; e2e unrun; the person view shows the band
only on the Pay section when a payslip exists; export of the bands is not
built.

## For LEDGER

Pay benchmarks (gap 17): the client imports its own survey bands by CSV
paste (strict per-row errors, integer fils, preview, replace or append,
audited import, replace and clear). Compa-ratio and position in band on
each person's Pay view and a people table, HR and GM only, masked by Hide
amounts; the pay-gap check reuses the pay-equity analysis against the
survey bands with an explain drawer. No market data is shipped; the sample
file is labelled as not market data and loads on one click. New pages
only; payslips and the golden walk are untouched.
