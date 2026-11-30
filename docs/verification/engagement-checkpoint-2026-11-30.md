# Engagement checkpoint, 30 Nov 2026

Branch claude/build-people-extras-engage, worktree /home/user/wt-engage.

## DONE
- apps/web/src/engage: types, state slice (engage), reducer, seed (3
  surveys, 10 kudos), results (shared group-size rule), validate (no cash
  value), explain, audit, tile, areas, module.ts / module.ui.tsx, all
  screens (Surveys, SurveyPage, Results, Builder, MySurveys, Answer, Wall,
  Give, KudoCard, ProfileRecognition), words (en + ar).
- Shared edits: nav/groups.ts (group "engage"), home/board/tiles.ts
  (TileId "recognition"), people/Profile.tsx (Recognition section),
  kernel-registry.test.ts ADDED lists, e2e-shards.mjs ("engage" in people).
- Tests: tests/unit/engage.test.ts (23), engage-render.test.tsx (15)
  passing; e2e/engage.spec.ts 16/16 passing (desktop and phone, port 4302).
- pnpm lines passed before the last gate run; registry, module-state,
  audit-coverage, arabic-parity, boundaries tests passed.

## REMAINING
1. Check output of the background gate run (pnpm lines, pnpm -r typecheck,
   e2e:shard verify): /tmp/claude-0/-home-user-HR-Payroll/f2fc03f2-79b2-5c5b-9d15-fb41c11a0d1b/tasks/bb6lxv3je.output
2. Full unit run: cd apps/web && npx vitest run tests/unit
3. Run neighbouring e2e (home-people-d, no-dead-clicks, no-dead-home,
   blank-pages, okr) against a preview on 4302.
4. Write docs/verification/engagement-2026-11-30.md (final).
5. Small commits, final report.

## Next step
Run item 2 via the heavy.sh lock helper.

## Known failing
None known. Home tile text is English only (like all tiles).

## Decisions
- Anonymous answers: `answered` (ids, sorted) and `responses` (group +
  answers, no person, sorted by content) kept apart.
- Results only after close; HR and GM read; managers do not.
- Home card is a board tile for hr, gm, manager (employees see the wall).
