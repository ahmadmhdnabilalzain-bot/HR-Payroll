# Entities (multi-entity, multi-currency, chat across entities): checkpoint, 30 Nov 2026

Branch: claude/build-entities. Core and screens for B (rates, group pay,
ledger), C (moves, recharges) and D (chat) are in and passing their own
unit and e2e specs. Agent A (overview, profile, Setup switch, top-bar
switcher) was still mid-edit at this checkpoint.

## DONE
- Domain core in apps/web/src/entities (types, data, money, pay, ic,
  consolidate, state reducer, audit, module, words merge); unit tests
  tests/unit/entities.test.ts; kernel-registry ADDED lists updated.
- Group areas hidden while Group view is off (nav/seats.ts seatOf, ids in
  entities/areaIds.ts) so default story and golden text are untouched.
- Rates, Group pay and payslip with explain, entity ledger (B); moves and
  intercompany recharge as a journal pair (C); chat across entities (D,
  messages/cross.ts, derived seed chat only while Group view is on).
- Finance officer and Accountant seats open rates, ledger, recharges (not
  Group pay: it shows one person's payslip).
- Audit line for chats that reach another entity (demo/audit-actions.ts).
- e2e shards registered (e2e-shards.mjs).

## REMAINING
1. Agent A files (Overview, Profile, SetupSwitch, EntitySwitcher in TopBar,
   palette action 'Switch on Group view', words-a, tests/unit/entities-a,
   e2e/entities-group.spec.ts): finish; fix `pnpm lines` at
   tests/unit/entities-a.test.ts:2 and two typecheck errors at
   e2e/entities-group.spec.ts:66 and :69 (RegExp where string expected).
2. Error texts from whyNotRate/whyNotPost/whyNotMove (state.ts) are English
   only; make them keys for Arabic.
3. Run `cd apps/web && npx vitest run tests/unit` fully; fix fallout
   (leak-routes, arabic parity, module-state).
4. Run golden text (e2e/golden-text.spec.ts) with Group view off and the
   headline figures check; run all four entities specs desktop and phone
   on a non-4173 preview; `pnpm e2e:shard verify`.
5. Update LEDGER.md (new section, built note; Setup switch decision below),
   MASTER-FEATURES rows ORG-010, PAY-043, COM-011, HANDOVER.md.
6. Write docs/verification/entities-2026-11-30.md; call advisor; report.

## Next step
Resume agent A (or finish its files by hand), then item 3.

## Commands
- `pnpm lines` (root); `cd apps/web && pnpm typecheck`
- `npx vitest run tests/unit/entities*.test.ts tests/unit/kernel-registry.test.ts tests/unit/module-state.test.ts`
- dev server: `pnpm exec vite --port 5110 --strictPort &` then
  `E2E_BASE_URL=http://localhost:5110 pnpm exec playwright test e2e/entities-fx.spec.ts --workers=1 --trace off --project=desktop`

## Known failing
Only agent A's two typecheck errors and one long line (item 1).

## Decisions
- The Setup switch area (setup.group-view) is hidden from the nav while the
  group is off, so golden text stays unchanged; it is reached by the
  command palette action and `#/entities/setup`. Owner may prefer a visible
  Setup line (that would change the golden files).
- Group pay journals are frozen at posting; rates are typed data, sample rows
  marked as sample; no live feed. No statutory deductions modelled for group
  entities.
- Moves out of the bank do not change the bank's closed October figures.

## Update after the checkpoint
Agent A finished after the commit above: Overview, Profile, SetupSwitch,
EntitySwitcher (TopBar row), palette action (shell/actions/core.ts), its
unit tests and e2e (6 of 6 pass). Item 1 of REMAINING is done. Its report
says the full unit run still fails on leak-routes, reports-wp7, setup-home
and tenant-inline: the leak-route lists need regenerating for the
`#/entities` routes, and the Setup-home and reports tests need checking.
