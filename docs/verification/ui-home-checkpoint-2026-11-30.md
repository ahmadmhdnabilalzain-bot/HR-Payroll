# UI home build: checkpoint, 30 Nov 2026

Branch: claude/build-ui-home (base claude/affectionate-carson-0qoxdu).

## DONE
- Theme (workstream 1): tokens `--tone`, `--ink-hover`, `--ink-press`,
  motion durations and `--ease-ledger` (all zero under reduced motion);
  fixed-width Hide amounts mask; `pnpm contrast` plus
  `tests/unit/contrast.test.ts` (204 pairs, four themes, 0 failing; light
  disabled text fixed); numeric format unit test. Report:
  docs/verification/ui-home/contrast-report.md. Committed and pushed.
- `apps/web/scripts/shoot-home.mjs` screenshot helper.
- Home (Today board, all roles) and People/row motion: IN PROGRESS by two
  agents; WIP committed by this checkpoint, not gate-checked.

## REMAINING
1. Home: hero action beside figure, tight spacing, 56 px fold bar check,
   KPI strip sparklines with explain drawer per figure, top four plus
   "All N", Today digest, provenance footers, phone tiles, event modes
   (payday, audit), other roles (manager, employee, IT, chairman).
2. People: tab label spacing bug, density control, sticky headers, row
   hover/focus actions, grades beside names, docked history drawer.
3. Row reveal, route cross-fade (SNAPSHOT_MOTION stays off), figure
   rolling mask-width rule, tab/drawer/command motion, reduced-motion.
4. Fix typecheck (src/ui/Row.tsx was failing mid-edit) and 2 unit
   failures seen in one file of tests/unit (file not yet identified).
5. Screenshots to docs/verification/ui-home/ (1440x900, 390x844 DPR 2,
   Paper and Ink, every role Home plus People); look and fix.
6. Golden regeneration only after final, with figures-unchanged proof.
7. docs/verification/ui-home-2026-11-30.md, LEDGER.md built note,
   advisor critique, report to controller.

## Next step
Resume both agents; run `pnpm -r typecheck`, fix src/ui/Row.tsx, then
build and screenshot.

## Commands
- `pnpm lines`, `pnpm -r typecheck`, `pnpm contrast`
- `cd apps/web && flock /tmp/heavy.lock npx vitest run tests/unit`
- `cd apps/web && pnpm build && npx vite preview --port 4411`
- `node scripts/shoot-home.mjs <outdir> --roles=hr --themes=light,dark`
- e2e: `E2E_BASE_URL=http://localhost:4411 npx playwright test
  --project=desktop --workers=1 --trace off e2e/no-dead-home.spec.ts`

## Known failing
Typecheck on in-progress Row.tsx; 2 unit failures unidentified.
