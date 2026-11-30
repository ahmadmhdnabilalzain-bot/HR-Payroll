# Payroll depth A: checkpoint (30 Nov 2026)

Branch `claude/build-payroll-depth-a`, worktree `/home/user/wt-a`.
Items 3 (recurring, unit and formula earnings) and 4 (pro-rated
contribution lines by days worked).

## DONE
1. Engine `packages/engine/src/payroll/elements.ts`: recurring
   (monthly to biennial), per unit (units x rate), air ticket (yearly or
   biennial, spread or in its month), basic from gross (split, remainder
   on the last part). Tests `packages/engine/tests/payroll-elements.test.ts`.
2. Engine `payroll/contrib-proration.ts` and rule pack
   `rules/contrib-proration-pack.ts` (each value with source and status;
   DL57 Art 11(3) full month, Law 7 Art 10 none for a partial last month,
   Law 7 joining month and GCC unsourced). The salary base stays
   unsourced (GPSSA pack), so every line is "Not computed" with the
   reason. Tests `packages/engine/tests/payroll-contrib-proration.test.ts`.
3. Web module `apps/web/src/pay/elements` (id `pay-elements`, section
   `#/payelements`, `#/payelements/contributions`, new nav group
   "Recurring pay"): list, form (create, change), element page (end,
   history, next 12 months), next-run preview through the engine,
   explain drawers, audit lines (no amounts), English and Arabic. Two
   switches, both OFF by default (versioned, HR only).
4. Registered: kernel-registry and module-state tests, leak-routes
   (`e2e/leak-routes.d/pay-elements.json`, three tenant files), nav
   groups (one appended line). Unit tests
   `apps/web/tests/unit/pay-elements.test.ts` (14 pass).
5. e2e spec `apps/web/e2e/pay-elements.spec.ts` written and added to the
   `pay` shard; NOT run yet.

## REMAINING
1. Run the e2e spec on desktop and phone (port 4201, flock).
2. Golden: the two new routes are in the golden walk (areas feed
   leak-routes.d, which the golden reads), so `golden-text` will report
   added lines until the hr and gm golden files get the two new route
   blocks. Either append them (run the walk with GOLDEN_DIR to scratch
   and copy only the `#/payelements*` blocks) or the controller decides.
   Default-story figures are unchanged (switches off).
3. Wiring the elements into payfx `NextRun` itself was not done (payfx is
   owned by another builder); the preview on the page uses the same
   engine payslip with the element lines added.
4. Final docs/verification/payroll-depth-A-2026-11-30.md.

## Exact next step
`cd /home/user/wt-a/apps/web && flock /tmp/claude-0/heavy.lock pnpm exec
vite build && (vite preview --port 4201 &) && E2E_BASE_URL=http://localhost:4201
flock /tmp/claude-0/heavy.lock pnpm exec playwright test
e2e/pay-elements.spec.ts --workers=1 --trace off`

## Test commands
- `cd packages/engine && npx vitest run tests/payroll-elements.test.ts
  tests/payroll-contrib-proration.test.ts` (pass)
- `cd apps/web && npx vitest run tests/unit/pay-elements.test.ts
  tests/unit/kernel-registry.test.ts tests/unit/module-state.test.ts
  tests/unit/leak-routes.test.ts` (pass)
- `pnpm lines` (pass); `npx tsc --noEmit` in apps/web and engine (pass)

## Failing tests
- `pnpm e2e:shard verify` exits 1, but it exits 1 on the base commit too
  (session-reminder.spec.ts sits in two shards: core and session); not
  caused by this branch.

## Decisions
- Settings live in the module's own slice (not the shared Pay settings)
  to avoid clashing with the cut-off builder.
- The person's pension law is not on the demo record; the contributions
  page lets the reader choose the law; lines stay Not computed.
- Four sample elements are seeded (one per kind); no figure changes while
  the switch is off.
