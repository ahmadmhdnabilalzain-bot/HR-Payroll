# Slice e (project and timesheet billing) checkpoint, 30 Nov 2026

Branch: claude/build-time-extras-billing (worktree branch
worktree-agent-a5676ac91949f6a8a was moved onto it). About 90 percent done.

## DONE
- apps/web/src/billing/: handoff.ts (exported types), types, dates,
  calc (integer fils, explicit rounding, rate resolution, drafts), seed
  (fictional clients, projects, Sep and Oct hours), state (slice
  `billing`, 7 actions), select, audit, explain, areas, module,
  module.ui, views (Overview, ProjectPage, Drafts, Mine, Waiting,
  Entries, LogForm, BillingView), css.
- i18n en and ar `billing` namespace (registered in both index files);
  nav group `billing` in nav/groups.ts.
- Tests: tests/unit/billing-calc.test.ts, billing-state.test.ts (30
  pass); kernel-registry ADDED lists updated (slices 17); leak-routes
  files regenerated (e2e/leak-routes.d/billing.json, .t/*.json).
- e2e/billing.spec.ts added to the `time` shard.
- Passed: registry, module-state, arabic-parity, arabic-surfaces,
  boundaries, no-wall-clock, tenant-inline, tsc, vite build; e2e desktop
  6 of 7 (the 7th, log-hours test, was fixed and re-run in background,
  result not seen).

## REMAINING
1. Read result of the final e2e run (all 7 desktop, then phone).
2. Run `pnpm lines` (e2e line 89 fixed; recheck) and `pnpm e2e:shard verify`.
3. Golden text: new routes enter the golden walk (hr, gm); controller
   must regenerate goldens after merge (only additions expected).
4. Write docs/verification/billing-2026-11-30.md (built note).
5. Stop preview on port 4185; commit final.

## Next step
`cd apps/web && E2E_BASE_URL=http://localhost:4185 flock /tmp/heavy.lock
pnpm exec playwright test e2e/billing.spec.ts --workers=1 --trace off`
(preview: `pnpm exec vite preview --port 4185` after `vite build`).

## Decisions
- No VAT: no tax rate exists in the tax config, handoff `tax` is null.
- Drafts are per project and month, signed-off hours only; unpriced
  people left out. Names stored in English, shown localised by id.
- Employees see own hours only, no money; IT sees nothing; managers
  read and sign off; HR and GM make and hand over drafts.
