# Bank feeds checkpoint, 30 November 2026

Branch `claude/build-finance-b-feed`, worktree /home/user/wt-feed. Not pushed.

## DONE
1. Engine port `packages/engine/src/bankfeed` (types, demoFeed, liveFeed
   refusing NOT_CONNECTED, parseFeedSetting, dedupe) plus
   `packages/engine/tests/bank-feed.test.ts` (9 pass).
2. Web module `apps/web/src/bankfeed` (slice, reducer, audit, areas, words
   en/ar, useFeed, FeedPage with explain drawers, Tag, ReconRead).
3. Recon edits: LoadStep (Read the feed, link), TwoColumn (Demo feed tag),
   `Loaded.via` in demo/recon-state.ts; LedgerView routes `#/ledger/feed`.
4. Registry: kernel-registry.test.ts (area, `feed-pull`, `bankFeed`,
   slices 17); leak-routes fixtures regenerated.
5. e2e `bank-feed.spec.ts` in the `ledger` shard: 8 pass (desktop, phone);
   `recon.spec.ts` still passes.
6. Docs: docs/verification/bank-feeds-2026-11-30.md.

## REMAINING
1. Re-run the full web unit suite once after the leak-routes regeneration
   (last full run: only leak-routes failed, since fixed and passing alone).
2. Confirm the engine full suite output (last run printed no failures).
3. Final report to the controller.

## Exact next step
`cd apps/web && flock /tmp/heavy.lock npx vitest run tests/unit`

## Test commands
- `pnpm lines`, `pnpm -r typecheck`
- `cd apps/web && npx vitest run tests/unit`
- `pnpm exec vite build && pnpm exec vite preview --port 4313`, then
  `E2E_BASE_URL=http://localhost:4313 pnpm exec playwright test
  e2e/bank-feed.spec.ts e2e/recon.spec.ts --workers=1 --trace off`

## Failing tests
None known from this work. `pnpm e2e:shard verify` reports
session-reminder in two shards and waiting-count not in any shard; both
exist on the base branch and are not caused by this work.

## Decisions
- Demo feed hands over the reconciliation's own October statement (37
  lines, one repeated bank reference counted as a duplicate skipped).
- Page is routed through the ledger view (`#/ledger/feed`), nav area in
  Reports, Finance links; HR and General manager only.
- "the bank" wording avoided in new text (tenant-inline baseline).
- Shared-file edits to watch at merge: kernel-registry.test.ts (slices
  count 17, arrays), e2e-shards.mjs (ledger shard), leak-routes.t json,
  packages/engine/src/index.ts export line, recon-state.ts `via`.
