# finance-b checkpoint (30 Nov 2026)

Branch claude/build-finance-b = merge of four worker branches
(tax, einv, feed, chan). Per-worker notes sit beside this file
(`*-checkpoint-2026-11-30.md`).

## DONE
- Bank feeds (about 95%): engine port, Demo feed, status page, recon link.
- Bank channel (about 80%): result matching, 3 fictional layouts, page.
- Tax returns (about 65%): VAT and corporate tax pages, chain, PDF.
- E-invoicing readiness: checks, report, export (see its note).
- Merge conflicts in kernel-registry (slices 20), e2e shards resolved.

## REMAINING
1. Regenerate `apps/web/e2e/leak-routes.t/*.json` (merge kept the base
   copies; the new areas are missing) and `leak-routes.d`.
2. Run e2e specs on desktop and phone, one at a time (bank-feed,
   bank-channel, tax-returns (not yet written), einvoice-readiness).
3. Write e2e/tax-returns.spec.ts; add to the ledger shard.
4. Full gates: `pnpm lines`, `pnpm -r typecheck`,
   `cd apps/web && npx vitest run tests/unit`, `pnpm e2e:shard verify`
   (session-reminder in two shards is on the base branch).
5. Final per-task docs (tax-returns, bank-channel); LEDGER.md section.
6. Check headline figures unchanged; advisor critique.

## Next step
Run item 1, then the full unit suite under `flock /tmp/heavy.lock`.

## Notes
- Worker commits carry the Opus 5.5 session trailer on some branches.
- Corporate tax due date from the engine is 30 Mar 2028 for a period
  ending 30 Jun 2027 (day kept at 30); pinned by a test, engine untouched.
