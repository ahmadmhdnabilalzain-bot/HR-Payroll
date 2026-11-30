# Connectors checkpoint, 30 Nov 2026

Branch `claude/build-platform-connectors`.

## DONE
- Engine: `packages/engine/src/ledger/connectors/` (8 targets, table,
  party reader, csv), test `tests/ledger-connectors.test.ts` (59 pass),
  committed earlier.
- Web module `apps/web/src/connectors/` (model, state, audit, words,
  run, explain, panels, css), route `#/setup/connectors[/<id>]` via one
  line in `setup/Setup.tsx`.
- Unit tests written: `connectors-rules`, `connectors-words`;
  `kernel-registry.test.ts` updated; shard entry added; e2e spec
  `e2e/connectors.spec.ts` written (NOT yet run).
- `docs/verification/connectors-2026-11-30.md` drafted (LEDGER note,
  built, remains) with a RESULTS_PLACEHOLDER line to fill.
- `pnpm lines` ok; web `tsc` ok (before the last words edits).

## REMAINING
1. Read the unit batch result (log:
   /tmp/claude-0/-home-user-HR-Payroll/1a6260cd-1983-58d1-83bd-ad8757a78c50/scratchpad/ut1.log),
   fix failures. It ran with LEAK_ROUTES_WRITE=1, so check that
   `apps/web/e2e/leak-routes.d/connectors.json` was written.
2. Run `packages/demo-data` test `tests/wpe-erp.test.ts`.
3. Run the e2e spec desktop and phone (port 4301, workers=1), and
   `pnpm e2e:shard verify`; `ledger-export.spec.ts` must still pass.
4. Golden text for hr/gm gains the new route: regenerate or tell the
   controller.
5. Fill RESULTS_PLACEHOLDER, `pnpm lines`, commit.

## NEXT STEP
Read ut1.log.

## COMMANDS
- `cd packages/engine && npx vitest run tests/ledger-connectors.test.ts`
- `cd apps/web && flock /tmp/heavy.lock npx vitest run tests/unit/connectors-rules.test.ts tests/unit/connectors-words.test.ts tests/unit/kernel-registry.test.ts tests/unit/leak-routes.test.ts`

## KNOWN FAILING
None known; the web unit batch result is not yet read.

## DECISIONS
Route under Setup (`#/setup/connectors`), connector mapping edits need no
second signer, demo run falls back to a fictional sample journal set.
