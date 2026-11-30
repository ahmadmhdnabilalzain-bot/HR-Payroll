# Meetings checkpoint, 30 Nov 2026

Branch `claude/build-meetings`. Code complete; e2e not yet verified.

## DONE
- Module `apps/web/src/meetings/`: model, reducer (`meeting-*`), audit
  (`time.meeting-*`), access, availability, assistant + `rules.ts` +
  "Rules used" drawer, form, list, meeting page (replies, proposals,
  minutes, proposed tasks to Tasks), work (bell/To-do), ics, words en/ar.
- Integrations: Home "Today's meetings", My week, team calendar, calendar
  feed, absence "Schedule a meeting", one-to-one link, palette action,
  MASTER-FEATURES rows, LEDGER 24dj.
- Critic's 6 findings fixed. Unit tests (`pnpm lines`, typecheck, vitest
  unit) passed before the last fixes; leak-route lists regenerated.
- `e2e/meetings.spec.ts` written, added to the `time` shard. It was
  interrupted mid-run: pass status UNKNOWN.

## REMAINING
1. Run `cd apps/web && npx vitest run tests/unit` (full) and fix failures.
2. Build (`pnpm build` in apps/web), serve preview on a non-4173 port,
   run `E2E_PORT=4180 pnpm e2e:shard time -- --grep meetings` on desktop and
   phone (--workers=1 --trace off); fix spec or source.
3. `pnpm e2e:shard verify`; check headline figures unchanged (HR
   "Waiting for a decision" 4) and the golden-text shard
   (Home cards may change the golden text; regenerate per
   docs/verification/golden-regeneration-2026-11-30.md only if so).
4. Final `pnpm lines`, `pnpm -r typecheck`; update the verification doc.
5. Report to the controller.

## Next step
Run item 1, then item 2.

## Notes
- Demo today is 2026-10-27. Personas: HR emp-028, GM emp-001, manager
  emp-016, employee emp-017, IT emp-030. Seeded meetings have
  `made:false` and send no bell, so existing counts do not move.
- Arabic is Claude-authored, needs native review.
