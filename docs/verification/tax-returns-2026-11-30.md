# Tax returns: VAT and corporate tax (30 Nov 2026)

Wording is "prepared for filing". Nothing here files, sends or says an
authority accepted anything; a named person types the figures into the
authority's portal.

## Built
- Module `apps/web/src/taxreturns/` (VAT page, corporate tax page,
  sign-off chain, explain drawer per figure, PDF on the letterhead,
  audit entries, en and ar words).
- Routes `#/taxreturns/vat`, `#/taxreturns/ct` (Reports, Finance links;
  HR, GM, Finance officer; IT outside).
- VAT: period from the demo clock; input tax claim per bill is a
  person's decision; boxes 2, 6, 7 entered from the portal only;
  problems, warnings, not-computed list.
- Corporate tax: open period, to-date profit, adjustments, small
  business election, bands, due date from the engine (30 Mar 2028 for a
  period ending 30 Jun 2027; pinned by a test, engine untouched).
- Chain: preparer (HR or Finance officer), reviewer (the other), General
  manager; same person refused; take back own latest step; decline with
  reason. Not an approvals-inbox item: "Waiting for a decision" stays 4.

## Tests
- Unit: `taxreturns.test.ts`, `taxreturns-words.test.ts`.
- E2E: `e2e/tax-returns.spec.ts` (ledger shard), desktop and phone:
  settle, send, HR cannot review, Finance reviews, GM signs off, decline
  with reason, CT page, Hide amounts, IT outside.

## Remains
- No live portal or filing, by design. CT is to-date only; no later
  month is estimated.
