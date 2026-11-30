# Slice c (work-from-home desktop agent): checkpoint, 30 Nov 2026

Branch `claude/build-time-extras-wfh` (from `claude/build-time-extras`).

## DONE
1. Protocol spec: `docs/specs/2026-11-30-wfh-agent-protocol.md`
   (handshake, consent token, heartbeat, minute batches, pause and
   resume, retention purge, evidence, error codes, never captured).
2. Pure protocol code in `packages/time-client/src/agent*.ts`
   (export `@payroll/time-client/agent`): agent-protocol, agent-batch,
   agent-machine, agent-evidence, agent-sim. `FORBIDDEN_CAPABILITIES`
   now exported from desktop-agent.ts. Tests: tests/agent.test.ts.
3. Web module `apps/web/src/wfhagent` (section `#/wfh-agent`, pages
   `me`, `people`, `person/<id>`; areas `me.wfh-agent` for manager and
   employee, `time.wfh-agent` for HR and GM; IT sees Outside). Consent
   (agree, decline, withdraw, withdraw and archive), never-captured
   card, Demo agent (start, next batch, pause with reason, resume,
   stop, fill simulated history), indicator bar mounted in App.tsx on
   every page while the agent runs or is paused, evidence per day with
   explain drawer and data source "Demo agent", retention setting with
   purge preview. Audit line for every action (no minutes, no reasons).
   en and ar catalogue `i18n/{en,ar}/wfh.ts` (no consent words that the
   glossary bans: Arabic uses قبول).
4. Shared files touched (append-only): kernel-registry.test.ts ADDED
   lists and `slices: 16 + 1`; boundaries.test.ts regex now allows
   `time-client/(clock|agent)`; i18n en/ar index; e2e-shards.mjs time
   shard gets "wfh-agent"; App.tsx mounts `<AgentBar />`.
5. Unit tests: tests/unit/wfhagent.test.ts (12) and
   wfhagent-render.test.tsx (2) pass. kernel-registry, module-state,
   boundaries, arabic-parity, arabic-audit, arabic-surfaces,
   no-wall-clock pass. Web typecheck passes; `pnpm lines` ok.
6. e2e `apps/web/e2e/wfh-agent.spec.ts` passes on desktop and phone
   (4 of 4) against a preview on port 4183.

## REMAINING
1. Confirm the existing time shard specs (time, time-finish, shifts,
   clock, planning-wp25, fleet) still pass (run was in progress at the
   checkpoint).
2. `pnpm e2e:shard verify` and `node --test scripts/e2e-shards.test.mjs`.
3. Write `docs/verification/c-2026-11-30.md` (built note) and the final
   commit; stop the preview on port 4183.

## Exact next step
`cd apps/web && E2E_BASE_URL=http://localhost:4183 flock /tmp/heavy.lock
npx playwright test e2e/time.spec.ts e2e/time-finish.spec.ts
e2e/shifts.spec.ts e2e/clock.spec.ts e2e/planning-wp25.spec.ts
e2e/fleet.spec.ts --workers=1 --trace off` (preview:
`pnpm exec vite build && pnpm exec vite preview --port 4183`).

## Test commands
- `cd packages/time-client && npx vitest run && npx tsc --noEmit`
- `cd apps/web && npx vitest run tests/unit/wfhagent.test.ts
  tests/unit/wfhagent-render.test.tsx tests/unit/kernel-registry.test.ts
  tests/unit/module-state.test.ts tests/unit/boundaries.test.ts
  tests/unit/arabic-parity.test.ts`
- `pnpm lines`

## Failing tests
None known at the checkpoint.

## Decisions
- The API says pauses are never audited; the brief asks for an audit
  line per action, so the demo audits the fact of a pause, never its
  reason or any minute count.
- Simulated history (five working days before AS_OF) is a separate,
  labelled button: a real agent sends nothing from before consent.
- Retention default 30 days, a product default (not law); saving moves
  older days to the archive, nothing is deleted (24ak).
- Stop keeps today's record open; the record closes at 17:30 or on
  withdrawal.
