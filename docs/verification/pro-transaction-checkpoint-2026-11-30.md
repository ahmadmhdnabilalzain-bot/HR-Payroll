# PRO transaction: checkpoint (30 Nov 2026)

Branch `claude/build-pro-transaction`.

## DONE
Everything in LEDGER 24df is built: promised days, HR and Finance
acceptance, hand-off to payables, transfer or cheque with statement match,
invoice on the second link with flags, close with the new end date, dated
history, bell lines, audit lines. See pro-transaction-2026-11-30.md.
Gates passed: pnpm lines, tsc, e2e shards verify, e2e pro-transaction and
pro-share (desktop and phone), unit tests for brand, tenant-inline, pro.

## REMAINING
1. Re-run the whole unit suite once after the review fixes.
2. A declined payables bill leaves the case stuck (add an un-handoff).
3. A Finance decline is a dead end for the PRO (let the PRO re-quote and
   show the Finance reason to the PRO).
4. A corrected invoice sent while the first is undecided is dropped
   silently (say so on the invoice page).
5. Hand-off toast says "sent" even if the bill stayed a draft.
6. Finance bell links for seats other than the General manager open a
   page they cannot use (Outside screen).
7. Arabic for legacy PRO strings and InvoicePortal literals.

## NEXT STEP
Item 1, then items 2 and 3 in pro-state.ts with unit tests.

## COMMANDS
- cd apps/web && npx vitest run tests/unit
- cd apps/web && pnpm exec vite build && pnpm exec vite preview --port 4311
- E2E_BASE_URL=http://localhost:4311 npx playwright test
  e2e/pro-transaction.spec.ts e2e/pro-share.spec.ts --project=desktop
  --workers=1 --trace off
- pnpm lines; pnpm -r typecheck; node apps/web/scripts/e2e-shards.mjs verify

## Known failing tests
None known; the full unit run was not repeated after the last fixes.

## Decisions
Reference kept as PRO-2026-0001. Promised days count from Finance's
acceptance. Fee lines go to payables as out of scope, VAT 0, as quoted.
Cheque numbers need 4 or more characters. Finance actions are not shown to
the HR role. Sample payment account bank name: Sample Commercial A.
