# messaging-channel checkpoint (2026-11-30)

Branch: claude/build-platform-messaging

## DONE
- Engine port + Demo channel: packages/engine/src/messaging (types, words,
  demo, channel); test packages/engine/tests/messaging-channel.test.ts
  (11 pass, incl. fast-check properties). tsc clean.
- Decisions by message migrated: packages/demo-data/src/wpe-connect.ts now
  builds its sample through channelOf(...).prepare (text unchanged,
  wpe-connect tests pass).
- Web module apps/web/src/messaging-channel (model, rules, state, audit,
  words, why-words, access, areas, useMsg, Bot, MyPage, SetupPage,
  LogPage, MessagingView, module.ts, module.ui.tsx, css). tsc clean.
- Shared edits: kernel-registry.test.ts lists, setup/home/summary.ts lines,
  e2e/leak-routes.* regenerated, scripts/e2e-shards.mjs (core shard).
- Unit: tests/unit/messaging-channel.test.ts (20 pass); full web unit run
  had only leak-routes/messages/setup-home failures, since fixed.
- e2e spec e2e/messaging-channel.spec.ts written (NOT yet run).

## REMAINING
1. Check background output of `pnpm e2e:shard verify` and `vite build`
   (task b0neb68k9); confirm pnpm lines ok.
2. Run the e2e spec on desktop and phone (preview port 4305, workers=1,
   inside flock /tmp/heavy.lock); fix selectors.
3. Run messages/safety specs and golden-text shard; confirm headline
   figures unchanged.
4. API: not done. packages/api whatsapp/channels is Postgres-backed real
   code; decide demo-only (document) or add contract+route.
5. Write docs/verification/messaging-channel-2026-11-30.md with LEDGER note.
6. Final commit and report.

## Next step
Read /tmp/claude-0/-home-user-HR-Payroll/1a6260cd-1983-58d1-83bd-ad8757a78c50/tasks/b0neb68k9.output,
then vite preview --port 4305 and run the spec.

## Commands
cd packages/engine && npx vitest run tests/messaging-channel.test.ts
cd apps/web && npx vitest run tests/unit/messaging-channel.test.ts tests/unit/kernel-registry.test.ts

## Known failing
None known; e2e unrun.

## Decisions
- No API work yet (demo-only unless told otherwise). Confirm-step checks
  last four digits typed back (screen-level). Setup page also lists
  leave notice types that are only sampled, not wired to the leave flow.
