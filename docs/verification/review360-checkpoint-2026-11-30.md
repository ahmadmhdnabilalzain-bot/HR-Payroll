# review360 checkpoint, 30 Nov 2026

Branch claude/build-people-extras-review360, preview port 4303.

## DONE
1. Module apps/web/src/review360: state slice (append-only log), view,
   aggregate (min raters, named manager, hidden group), nine-box logic,
   access rules, audit, areas, EN/AR words (words.en.ts, words.ar.ts),
   all screens (cycles, cycle, subject, requests, give, nine-box).
2. Hooks into appraisal: "Nine-box" tab in Cycle.tsx, read-only
   FeedbackLine in Review.tsx.
3. Registered: kernel-registry ADDED lists (areas, section, reducers,
   state keys, slices 17), e2e shard "people" gets review360.
4. Tests: tests/unit/review360-logic.test.ts (21 pass), e2e/review360.spec.ts
   (22 pass desktop + phone), e2e/appraisals.spec.ts still passes.
5. `pnpm lines` ok; kernel-registry, module-state, appraisal unit pass.

## REMAINING
1. Run `pnpm -r typecheck` and full `npx vitest run tests/unit` (not yet run
   in full; fix any arabic/demo-copy/boundaries failures).
2. Look at screenshots of nine-box and subject page (desktop/phone) for layout.
3. Write docs/verification/review360-2026-11-30.md (final, short).
4. `pnpm e2e:shard verify`; final report to controller.

## Exact next step
cd apps/web && heavy.sh npx vitest run tests/unit

## Commands
- heavy.sh = scratchpad/heavy.sh
- build: pnpm exec vite build; preview: vite preview --port 4303
- E2E_BASE_URL=http://localhost:4303 pnpm exec playwright test e2e/review360.spec.ts --workers=1 --trace off

## Known failing: none known. Decisions
- Release only after HR closes collection; hidden group shows no count.
- Overall pools only shown groups. Role switch in e2e via localStorage + reload.
- Shared edits: kernel-registry.test.ts ADDED lists, e2e-shards.mjs, Cycle.tsx, Review.tsx.
