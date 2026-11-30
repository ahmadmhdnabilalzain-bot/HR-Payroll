# Workflow builder: checkpoint (30 Nov 2026)

Branch: worktree-agent-a50b00866fddb307e. Task: LEDGER 24cv gap 18,
free-form workflow builder.

## DONE
- Kernel module `apps/web/src/workflow/`: types, pure engine
  (`engine.ts`: `resolve`, `routeOf`, `progress`, `notifyFor`,
  `conditionMiss`, `daysBetween`), state slice (`wfChains`, `wfLog`,
  `nextWf`; actions `wf-save`, `wf-switch`), audit, inbox notes (notify
  list and escalations), words EN/AR, describe (rule text, skip reasons,
  save checks), draft helpers, wired-type registry (`wired.ts`: expense
  claims), asks hook (`asks-hook.ts`: `customRoute`, `customRouteText`,
  `wfWaiting`).
- UI at `#/workflow` and `#/workflow/<type>` (Setup, Access and
  sign-off, "Workflow builder"): type picker, steps editor with
  add/remove/up/down buttons, custom switch (off by default), preview
  for sample requester/amount/department, rule text, explain drawer,
  change log; record page shows the custom route (`RouteSteps.tsx`).
- Request engine: `Ask.wf` (optional, frozen route); `progressOf` has
  `waitingOn` (parallel groups and due escalations); AskRecord,
  askTasks, askNotes, statusText use it; fixed chains unchanged.
  MyExpenses uses the custom route only when switched on.
- Audit: build/edit/switch lines; ask-new and ask-mark lines note the
  custom route and skipped steps (no amounts).
- Tests passing: workflow-engine (17), workflow-flow (11),
  workflow-words (4), kernel-registry, setup-home, module-state,
  audit-coverage, leak-routes (rewritten with LEAK_ROUTES_WRITE=1).
- e2e spec `e2e/workflow-builder.spec.ts` written, registered in the
  'requests' shard (unrun, per the brief).
- typecheck clean.

## REMAINING
1. Check result of `tests/unit/workflow-render.test.tsx` (was running
   at the checkpoint) and fix any failure.
2. `pnpm lines` again (one long line in RouteSteps.tsx was fixed after
   the last run).
3. `node scripts/e2e-shard.mjs verify` (was running in background).
4. Full `npx vitest run tests/unit` once.
5. Write docs/verification/workflow-builder-2026-11-30.md (built,
   routes, tests, wired types, golden note) and commit.

## Exact next step
`cd apps/web && npx vitest run tests/unit/workflow-render.test.tsx`

## Test commands
- `cd apps/web && npx vitest run tests/unit/workflow-*.test.ts*`
- `pnpm lines`; `cd apps/web && npx tsc --noEmit -p .`

## Known failing tests
- None known; workflow-render result not yet seen.
- Golden text will gain the new Setup nav label "Workflow builder" and
  the `#/workflow` route section (text only, no numbers); needs a
  reviewed golden rewrite after merge.

## Decisions
- Own section `#/workflow` (not `#/setup/workflows`) so Setup.tsx is
  not edited; area sits in Setup, group "Access and sign-off".
- HR and the General Manager build routes; IT and staff cannot.
- Only expense claims are wired; other types are added by an entry in
  `wired.ts` plus calling `customRoute` where the type is sent.
- A "together" step joins the group of the nearest active step above.
- Escalation: once due, the escalation target may sign that step too.
