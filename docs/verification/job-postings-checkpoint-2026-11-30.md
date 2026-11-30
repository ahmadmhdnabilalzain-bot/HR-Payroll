# job-postings checkpoint (2026-11-30)

## DONE
1. Module `apps/web/src/postings/` (boards, state, log, match, skills,
   people, careers, audit, access, screens, CSS, module.ts/.ui.tsx).
2. Nav areas `src/nav/areas/postings.ts`; i18n `en|ar/postings.ts`.
3. Shared edits: App.tsx (public careers), People.tsx (route hand-off),
   i18n index files, e2e-shards.mjs, kernel-registry.test.ts ADDED.
4. Tests: `tests/unit/postings.test.ts` (17 pass); e2e
   `e2e/job-postings.spec.ts` (unrun); leak-routes lists regenerated.
5. Arabic glossary fix (no "approved" words); tsc and `pnpm lines` clean.
6. Doc `docs/verification/job-postings-2026-11-30.md`.

## REMAINING
1. Full `npx vitest run tests/unit` result (was running, slow under
   load; output in the background task file). Targeted subsets pass:
   postings, kernel-registry, module-state, arabic-parity, leak-routes,
   routes-map, boundaries, brand, i18n, route-guard, shell-nav.
2. Final report.

## Next step
Run `cd apps/web && npx vitest run tests/unit` and fix any failure.

## Known notes
- New routes join the leak/golden walk lists (e2e/leak-routes.d/
  postings.json): golden text may need regeneration by the controller.
- e2e not run.
