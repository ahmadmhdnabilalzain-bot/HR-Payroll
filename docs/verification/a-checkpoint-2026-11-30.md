# Slice a checkpoint, 2026-11-30 (branch claude/build-time-extras-absence)

## DONE
- Bradford score: pure `apps/web/src/absence/bradford.ts` (S x S x D over a
  rolling 52 weeks ending at AS_OF, spells joined across weekends, sick and
  unauthorised only, trigger bands), `bradfordView.ts`, page
  `#/absence/bradford` (HR and GM, flag-only list, HR setting), explain
  drawer with formula, rule and own spells, card on the person page. Off by
  default (`absenceSettings.bradfordOn`), so no change to the default story.
  New area `time.bradford`. Audit line for the setting. EN/AR in the shared
  absence catalogue (keys `bf*`).
- Comp-off ledger: new module `apps/web/src/compoff` (section `#/compoff`):
  earn from punches on holidays and rest days (4h half day, 7h whole day),
  grants with expiry and lapse, FIFO use, request, manager sign off or
  decline, undo, withdraw, HR adds a missed punch, HR sets lapse days,
  explain drawer, audit lines, own words.ts (EN/AR). Areas `time.comp-off-ledger`,
  `me.comp-off`. Seeded fictional punches in `source.ts`.
- Tests: tests/unit/bradford.test.ts, compoff.test.ts, flow-words and
  kernel-registry ADDED lists extended, leak-routes json regenerated.
- e2e: e2e/compoff-bradford.spec.ts added to the `time` shard; passes on
  desktop and phone (6/6) against preview port 4181.
- `pnpm lines` and `pnpm typecheck` clean.

## REMAINING
1. `pnpm e2e:shard verify` exited 1 with "in several" lines for
   session-reminder.spec.ts (looks pre-existing, not mine); confirm my spec
   is not listed (a background run was still going).
2. Run existing time e2e (time, time-finish, leak-scan) on desktop; a
   background run was started and may not have finished.
3. Golden text: new areas add nav text and new routes (#/compoff, #/absence/bradford)
   to the walk. Controller should run GOLDEN_WRITE=1 after merge and check the diff is additive.
4. Write final note docs/verification/a-2026-11-30.md.
5. Stop preview on port 4181.

## Exact next step
Read the background task outputs, then item 1.

## Test commands (from apps/web)
- `npx vitest run tests/unit/bradford.test.ts tests/unit/compoff.test.ts tests/unit/kernel-registry.test.ts tests/unit/module-state.test.ts tests/unit/flow-words.test.ts tests/unit/arabic-parity.test.ts tests/unit/leak-routes.test.ts`
- `flock /tmp/heavy.lock pnpm exec vite build`, then
  `E2E_BASE_URL=http://localhost:4181 pnpm exec playwright test e2e/compoff-bradford.spec.ts --workers=1 --trace off`

## Failing tests
None known in my files. Not yet re-run after the last CSS/aria edits: the unit set above.

## Decisions
- Own words files, no shared i18n edits except absence.ts (bf keys).
- Bradford behind a setting off by default; IT blocked by area roles.
- Comp-off request goes to the person's approverId; HR/GM may also sign.
- validDays is stored per recorded work day, so a rule change is not retroactive.
- The older sample register (time.comp-off) is left untouched.
