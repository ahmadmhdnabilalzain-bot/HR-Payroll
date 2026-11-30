# Pension and DEWS: checkpoint (30 Nov 2026)

Branch: claude/build-pension-dews. Estimated 85% done.

## DONE
- Research: docs/research/2026-11-30-pension-dews-sources.md (all values,
  quotes, URLs, retrieval date 2026-11-30, UNCONFIRMED list).
- Engine: GPSSA contribution base now confirmed as wage (GPSSA FAQ);
  DEWS pack (packages/engine/src/rules/dews-pack.ts), computeDews and
  computeDifcGratuity (src/difc-dews.ts), tests with worked examples
  (tests/difc-dews.test.ts). Engine suite passes.
- demo-data: src/pension-lines.ts (pensionOutcome, dewsOutcome,
  difcExit), tests/pension-lines.test.ts. Passes.
- Web: pension module (settings versions, cohort record, audit),
  settings checkboxes on #/paypolicy, pension record table on
  #/intel/pension, payslip lines with Rules used, reports
  #/reports/pension-contributions and #/reports/dews-statement (CSV, PDF),
  settlement interplay in apps/web/src/settle-difc/.
- e2e: apps/web/e2e/pension-dews.spec.ts (in the intel shard), 6 passed.
- Unit: apps/web `npx vitest run tests/unit` 2979 passed; pnpm lines ok;
  pnpm -r typecheck ok.

## REMAINING
1. Regenerate golden text (new labels only; the diff is additions only):
   `cd apps/web && GOLDEN_WRITE=1 npx playwright test
   e2e/golden-text.spec.ts --project=desktop --workers=1 --trace off`.
   An earlier run was interrupted; the half-written file was reverted.
   Then confirm headline numbers in the diff are unchanged.
2. Payslip PDF does not yet show the pension lines.
3. DEWS settlement due date uses the engine's 21st rule, not the
   14-days-after-termination rule (Art 19(1)(d)).
4. Per-person DEWS statement view (optional).
5. docs/verification/pension-dews-2026-11-30.md and the LEDGER.md
   "built" note.
6. Advisor check (every number traceable to a quoted source), then
   report to the controller.

## Exact next step
Item 1, then item 5.

## Test commands
- `pnpm lines`; `pnpm -r typecheck`
- `cd packages/engine && npx vitest run`
- `cd packages/demo-data && npx vitest run`
- `cd apps/web && npx vitest run tests/unit`
- `cd apps/web && npx playwright test e2e/pension-dews.spec.ts
  --workers=1 --trace off`

## Known failing
- `pnpm e2e:shard verify` reports waiting-count.spec.ts as in no shard
  (an existing spec, not touched here).
- Golden shard fails only because of the new text (item 1).

## Confirmed values (as we read them; no authority has checked them)
- GPSSA DL57: employee 11%, employer 15%, Government 2.5% under AED
  20,000; limits 3,000 to 70,000. Law 7: 5% and 15%, 2.5%; limits 1,000
  to 50,000. Source: https://uaelegislation.gov.ae/en/legislations/2254
  and /1111; GPSSA news
  https://www.gpssa.gov.ae/pages/en/media-center/news/gpssas-newly-published-federal-law-no-57-2023-now-available-website
- Base basic plus allowances: https://gpssa.gov.ae/pages/en/help/faq
- Abu Dhabi staff: Abu Dhabi Pension Fund (u.ae page, updated 14 Oct
  2026): kept Not computed.
- DEWS: 5.83% first five years, 8.33% after, basic floor 50% of wage,
  due by the 21st, pre-2020 gratuity 21 and 30 days, cap 2x annual wage:
  DIFC Employment Law Art 65, 66 (consolidated v5, July 2025), listed at
  https://www.difc.com/business/laws-and-regulations/legal-database/difc-laws/employment-law-difc-law-no-2-of-2019

## UNCONFIRMED (never used as numbers)
Cabinet change to the 2.5% support; ministerial change to limits; exact
allowance list; Abu Dhabi Pension Fund rates and edge cases; GCC rate
rows beyond Bahrain and Oman; any DEWS contribution cap; DEWS top-up
start date for nationals (Art 65(3)); DIFC Schedule 2 fines; DEWS Plan
Rules; amendments after July 2025.
