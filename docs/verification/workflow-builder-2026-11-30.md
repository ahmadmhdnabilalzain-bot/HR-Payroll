# Workflow builder: verification (30 Nov 2026)

Task: LEDGER 24cv gap 18, free-form workflow builder (hiring-workflow
branch, claude/build-hiring-workflow).

## Built
- Module `apps/web/src/workflow/`: pure engine, state slice
  (`wfChains`, `wfLog`), audit, inbox notes, EN/AR words, rule text,
  explain drawer, wired-type registry (expense claims only).
- Routes: `#/workflow` and `#/workflow/<type>` (Setup, Access and
  sign-off). Steps by role or person, amount and department conditions,
  parallel or sequential, escalate after N days, notify list.
- Request engine: `Ask.wf` freezes the route; fixed chains stay the
  default and are untouched; the custom route is off by default.

## Tests
- Unit: workflow-engine, workflow-flow, workflow-words,
  workflow-render (all pass), kernel-registry, module-state.
- e2e `e2e/workflow-builder.spec.ts` (shard `requests`): passes on
  desktop; phone skipped (role menu is an avatar). Fixed in this
  session: the reorder step and HR's route to the To do page
  (`#/home/tasks`).

## Remains
- Only expense claims are wired; other request types show as not wired.
- Arabic strings are machine-checked, not reviewed by a native speaker.
