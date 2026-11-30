# Payroll depth B: checkpoint (30 Nov 2026)

Branch `claude/build-payroll-depth-b`, worktree `/home/user/wt-b`.

## DONE
1. Engine (`packages/engine/src/ledger/gratuity-accrual.ts`,
   `gratuity-liability.ts`): `gratuityAccrualForRun` (per-person
   month movement on the existing `calculateGratuity` via
   `provisionTargets`, balanced 5210/2210 journal by department with
   roll-up, idempotency key `gratuity-accrual:<runId>`, trace),
   `gratuityLiability` (date or range), `loanLimitOf` (client policy:
   share of accrued gratuity and/or fixed most, else not computed).
   18 tests in `packages/engine/tests/ledger-gratuity-accrual.test.ts`.
2. Web `src/gratacc`: report `#/gratacc` (Reports > Pay reports,
   "Gratuity by date"; HR and GM only), range picker, per-person and
   total, explain drawers, CSV/Excel/PDF via ReportPage; GM setting
   `gratAcc.posting` OFF by default; when on and the run is signed
   off, the ledger posts journal GA-0001 (source `gratuity-accrual`).
   Off: ledger sources unchanged (`{}`), no standing row. Audited.
3. Web `src/loanask`: `#/loanask`, `/new`, `/<id>`; employee asks,
   limit = policy (default 50% of accrued gratuity, status company
   policy) on the engine's figure; chain HR > Finance > GM (client
   chain), decline with reason, undo, withdraw, record payment; tasks
   and bell notes; signed-off loan recovered by payfx (next run).
   Finance grant lists `loanask.list`. EN/AR words.
4. Registry test, leak-routes files, unit tests `gratacc.test.ts`
   (12), `loanask.test.ts` (16); related suites pass (registry,
   leak-routes, boundaries, module-state, panel-labels, arabic-*,
   ledger*, payfx consumers). Typecheck web and engine clean;
   `pnpm lines` ok.
5. e2e spec `apps/web/e2e/payroll-depth-b.spec.ts` written and added
   to the `pay` shard (not yet run).

## REMAINING
1. `pnpm e2e:shard verify` (was running at checkpoint).
2. Build + preview on port 4202, run the spec once desktop, once phone
   (`flock /tmp/claude-0/heavy.lock`, `--workers=1 --trace off`); fix
   selectors as needed.
3. Golden text: new nav areas (Reports "Gratuity by date", Pay "Loan
   requests", Me "Loan request") and their routes are walked for HR
   and GM, so the golden files gain lines (additive only; no figure
   changes). Not regenerated here, to avoid a merge conflict; the
   controller regenerates after merging.
4. Final report doc `docs/verification/payroll-depth-B-2026-11-30.md`.

## Exact next step
`cd /home/user/wt-b/apps/web && pnpm e2e:shard verify`, then
`flock /tmp/claude-0/heavy.lock pnpm exec vite build` and preview on
4202, then
`E2E_BASE_URL=http://localhost:4202 pnpm exec playwright test
e2e/payroll-depth-b.spec.ts --workers=1 --trace off`.

## Test commands
- `cd packages/engine && npx vitest run tests/ledger-gratuity-accrual.test.ts`
- `cd apps/web && npx vitest run tests/unit/gratacc.test.ts
  tests/unit/loanask.test.ts tests/unit/kernel-registry.test.ts
  tests/unit/leak-routes.test.ts tests/unit/panel-labels.test.ts`

## Failing tests
None known. e2e not yet run; golden text expected to differ
(additive) as noted above.

## Decisions
- Accrual = entitlement at month end less at the prior month end
  (statutory method: under one year is 0). Opening provision before
  the ledger window is taken as booked; only the movement posts.
- Loan limit default 50% is a fictional demo company policy value,
  labelled "company policy, not a legal figure", GM-editable.
- Existing "Gratuity liability" (as-of, by department) report is left
  untouched; the new page is by date or range.
