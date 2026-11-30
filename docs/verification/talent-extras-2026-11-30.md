# Talent extras (task 22, LEDGER 24ea), 30 Nov 2026

Branch claude/build-talent-extras. All four are ON in the master (24dm).
Everything lives in apps/web/src/talentx/{switch,assess,verify,succession,
payprop}; each folder has module.ts, module.ui.tsx, state (append-only
event log with undo; a refused step returns the same state, so no audit
line), audit.ts (one line per action, no amounts or private detail), areas
with en and ar labels, words (en and ar, parity tests), and screens.

## What was built, routes, rows
- HIR-012 `#/talent-assess/{interviews,sets,results,candidate/<id>}`:
  https meeting link per slot ('Opens in your meeting tool'), scorecards
  (average and spread explain drawer), question sets with auto score and a
  per-question explain drawer, candidate results page, port
  `candidateExtras` (ports.ts). Not done: offering the `calls.provider`
  generated link on a slot. HR edits, GM reads, hiring manager reads own
  requisition candidates without nationality, pay expectation or contact;
  panel members file their own scorecard; IT and employee none.
- HIR-013 `#/talent-verify[/case/<id>|/settings]`: consent before a case
  starts, check types as the client's checklist, document checklist, status
  with explain drawer, 'Demo provider' and 'Demo result' labels, hold signed
  off or declined by GM, retention setting (nothing deleted). Slice id is
  `bgcheck` (people-verify owns `verify`).
- PER-023 `#/talent-succession/{map,role/<job>,pools,pool/<id>,person/<id>,
  report}`: critical roles, successors with readiness, bench strength rule
  (Gap/Thin/Covered/Strong) with explain drawer, pools, report CSV and PDF.
  HR and GM only, no pay on screen.
- PER-024 `#/talent-payprop/{proposals,table,report}`: rating-to-percent
  table, per-person proposal in whole fils, budget pool check with explain
  drawer, HR prepare, GM sign off or decline, HR books a proposal record.
  Dispatches nothing of the pay module. Money through Money; CSV amount
  columns blanked when masked; IT and others none. Unit test proves net
  933,730.94 and gross 938,680.94 do not move.

## Tests
Unit: whole suite 290 files, 3,139 tests pass (tests/unit/talentx-*).
`pnpm lines`, `pnpm -r typecheck` pass. e2e (desktop and phone, own
preview on 4181): talentx-switch, -assess, -verify, -succession, -payprop
pass; golden-text regenerated (added nav labels only: no removed line, no
digit); results of the wider walks are in the final report below.
Shard: added to `people` in apps/web/scripts/e2e-shards.mjs.

## Registrations to remove (outside the talentx folders)
- apps/web/src/demo/state.tsx: import and `mirrorTalent(state.talentOn)`.
- apps/web/src/nav/registry.ts: import and `talentAreaOn` line.
- apps/web/src/setup/home/summary.ts: lines for talentsw.setup,
  payprop.table, verify.settings.
- apps/web/tests/unit/kernel-registry.test.ts: ADDED areas, sections,
  reducers, stateKeys (slices count +5).
- apps/web/tests/unit/module-state.test.ts: talentx/switch/mirror.ts.
- apps/web/scripts/e2e-shards.mjs: five talentx specs in `people`.
- apps/web/e2e/leak-routes.d/talentx-*.json (and the .t tenant lists).
- apps/web/e2e/golden/{hr,gm}.golden.txt: nav label lines only.
- tests/unit/talentx-*, e2e/talentx-*.spec.ts.

## MASTER-FEATURES status notes
HIR-012, HIR-013, PER-023, PER-024: built (this branch), pending merge.

## Review and decisions taken
An independent reviewer read the diff. Fixed: switch undo now only takes
back the newest live edit of a feature; payprop submit checks the pool on
file, not one passed in the action; keep-until date clamps to the month's
last day; consent date must be a real date. Decisions taken (conservative
default, not changed): role checks on undo of payprop and switch steps stay
in the screens (the demo store has no per-action identity beyond the stamp),
and some payprop back-out steps have no second undo; succession undo of an
older step keeps the log and the replay as they are. Reducers of assess,
verify and payprop do not read the switch; the views gate on it. The wave
baseline's known red tests (checks-wp 7 to check, setup-home candidate
retention, ui-conformance routes, arabic gaps, home-board) fail with the
four features switched off too.
