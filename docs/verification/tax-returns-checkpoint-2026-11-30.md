# Tax returns (VAT 201 and corporate tax) - checkpoint, 30 Nov 2026

Branch `claude/build-finance-b-tax` (worktree `/home/user/wt-tax`). Not pushed.

## DONE
1. Module `apps/web/src/taxreturns/` (module.ts, module.ui.tsx, areas.ts,
   model.ts, state.ts reducer, audit.ts, chain.ts, sales.ts, vat.ts, ct.ts,
   lines.ts, rules.ts, explain-vat.ts, explain-ct.ts, pdf.ts, useTax.ts,
   TaxView.tsx, VatPage.tsx, VatParts.tsx, CtPage.tsx, CtParts.tsx,
   SignOff.tsx, bits.tsx, words*.ts en/ar).
2. Routes `#/taxreturns/vat`, `#/taxreturns/ct`; areas `taxreturns.vat`,
   `taxreturns.ct` in Reports > Finance links, roles hr/gm, `noIt`.
   Finance officer seat gets both ids (`src/nav/seats.ts`, additive).
3. VAT: period from the demo clock (Jul-Sep 2026, due 28 Oct 2026),
   computeVat201 over the sales register + booked supplier bills; input
   tax claim per bill is a person's decision; boxes 2/6/7 entered from the
   portal only; problems, warnings, notComputed shown; explain drawer per
   box with rule, status and source (packParamsView).
4. CT: open period 1 Jul 2026 - 30 Jun 2027, to-date profit from sales
   register + ledger income/expense accounts, adjustments add/deduct, SBR
   election and answers, bands, due date (engine: 2028-03-30), notComputed.
5. Chain: preparer (HR or Finance officer) -> reviewer (the other) ->
   General manager; same person refused; undo latest own step; decline
   with reason resets. No notes/tasks/counts: Waiting for a decision stays 4.
6. PDF on the letterhead (DownloadPdf), en and ar, "prepared for filing",
   names who types the figures into the portal; download is audited.
7. Registry: kernel-registry ADDED (areas, section, reducers, stateKey
   `taxReturns`, slices 17). No module-level `let`, so module-state
   REVIEWED needs no entry.
8. Unit tests: `tests/unit/taxreturns.test.ts` (12 pass),
   `tests/unit/taxreturns-words.test.ts` (written, not yet run: the
   heavy lock was held by another worker at checkpoint).
   `pnpm tsc` for apps/web was clean before the words test was added.

## REMAINING
1. Run `taxreturns-words.test.ts`; fix any failure.
2. `pnpm lines`, `pnpm -r typecheck`, `cd apps/web && npx vitest run
   tests/unit` (full).
3. Write `apps/web/e2e/tax-returns.spec.ts` (HR settles VAT claims + portal
   boxes, sends; HR cannot review; Finance officer reviews; GM signs off;
   PDF button; IT outside; Hide amounts masks; CT page renders) and add it
   to the `ledger` shard in `apps/web/scripts/e2e-shards.mjs`.
4. Build + preview on port 4311, run the spec desktop and phone
   (`E2E_BASE_URL=http://localhost:4311`, `--workers=1 --trace off`).
5. Check headline figures unchanged; write
   `docs/verification/tax-returns-2026-11-30.md`.

## Exact next step
`cd /home/user/wt-tax/apps/web && flock /tmp/heavy.lock npx vitest run
tests/unit/taxreturns-words.test.ts tests/unit/taxreturns.test.ts`

## Failing tests
None known (words test not yet run).

## Decisions
- Fictional sales register (fee income AZ/DU standard, zero-rated export,
  exempt margin, one credit note) from Jul 2026; company's first tax period
  1 Jul 2026, VAT quarterly.
- Reducer checks readiness itself (VAT: engine complete; CT: relief not
  "not assessed", revenue from the register).
- Holidays are not applied to the VAT due date (said on screen).
