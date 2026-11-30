# Pension and DEWS: built (30 Nov 2026)

Branch claude/build-pension-dews. Sources: docs/research/2026-11-30-pension-dews-sources.md.

## Built
- Engine: DEWS rule pack, computeDews, computeDifcGratuity
  (packages/engine/src/difc-dews.ts, rules/dews-pack.ts), worked examples
  in tests/difc-dews.test.ts. GPSSA base confirmed as wage.
- demo-data: pension-lines.ts (pensionOutcome, dewsOutcome, difcExit).
- Web: pension module (settings versions, cohort record, audit); settings
  on #/paypolicy (OFF by default); record table #/intel/pension; payslip
  lines with Rules used; reports #/reports/pension-contributions and
  #/reports/dews-statement (CSV, PDF); settlement interplay in
  apps/web/src/settle-difc (gratuity versus DEWS; final payment due 14
  days after the last day, as we read Art 19(1)(d); DEWS contribution due
  by the 21st, Art 66).
- Golden text regenerated: additions only, headline figures unchanged.

## Tests
- `pnpm lines`, `pnpm -r typecheck`, engine, demo-data and
  `apps/web npx vitest run tests/unit` pass.
- e2e/pension-dews.spec.ts (intel shard).

## Remaining
- Payslip PDF now shows the pension and DEWS lines (setting on only).
- Per-person DEWS statement view (optional).
- Unconfirmed values are listed in the checkpoint note and never used as
  numbers (Abu Dhabi Pension Fund rates, Cabinet change to the 2.5%
  support, GCC rows beyond Bahrain and Oman, DEWS cap, Plan Rules).
- No authority has checked any figure.

## Value audit (30 Nov)
All DEWS and GPSSA values match recorded quotes. GPSSA article quotes sit in
docs/research/2026-11-26-gpssa-primary.md. GCC national rate, DEWS national
top-up and DEWS cap are unsourced in code and never used as numbers.

## UAE-015 (GCC nationals): not built, sourced only
The GPSSA GCC table is recorded with URL and date in the research note.
GCC national pension stays Not computed: no home country or sector in the
data, KD/QR caps cannot be converted without a sourced rate. Needs a home
country field first.
