# Monitoring: checkpoint (30 Nov 2026)

Branch `claude/build-platform-monitoring`. Not pushed.

## DONE
- `packages/monitor`: `report.ts` (ErrorReport, `scrubReport` fail
  closed, `reportProblems` fixed-point PII check, `fingerprintOf`),
  `group.ts` (group by fingerprint), `alerts.ts` (threshold N in M
  minutes, new fingerprint; notify seat or role; `rulesProblem`),
  `uptime.ts` (status, up share, incidents). Tests: `report.test.ts`
  (fast-check: emails, phones, Emirates IDs, IBANs, names, amounts in
  messages and URLs never survive; scrubber failure drops),
  `alerts-group.test.ts`. 54 pass, tsc ok.
- `packages/contract`: `monitor.ts` schemas, `routes-monitor.ts` (6
  routes; IT seat reads, all signed-in report; `putAlertRules` mfa,
  sticky), `HEALTH_PROBES` documented in OpenAPI with
  `x-outside-route-table`, `errors-monitor.ts` (MONITOR_REPORT_HAS_DATA
  422, MONITOR_RULES_INVALID 422, MONITOR_RULES_CHANGED 409),
  `examples-monitor.ts`, `RouteRole = Role | "it"` and `IT` in
  route-def. openapi and recent-mfa tests updated deliberately;
  `tests/monitor.test.ts` new. 203+7 pass, tsc ok, `pnpm openapi` ok.
- `packages/api`: migration `2093_monitor_errors.sql` (append-only,
  RLS by company), `monitor/store.ts` (SQL + memory store port),
  `monitor/service.ts`, `monitor/uptime-log.ts`, `routes/monitor.ts`,
  health probes write the uptime log, deps/start-server/app wiring.
  Tests: `monitor-errors.test.ts` (9 pass), conformance flow
  (`helpers/conformance-monitor.ts`, IT seat via role update), tenancy
  seed (`seed-rows-monitor.ts`), leak fixture entries added. tsc ok.

## REMAINING
1. Confirm `tests/leak.test.ts` passes with the four monitor GET
   entries (was running at checkpoint).
2. Run api `audit*`, `delete-grants`, `rls-catalog`, `migrate*`
   once more; commit.
3. Uptime spec doc `docs/specs/uptime-probes.md` (referenced in
   contract).
4. Web module `apps/web/src/monitor`: module.ts, module.ui.tsx,
   areas.ts, state (rules log, simulated reports, alerts), audit lines,
   NoteDef/TaskDef inbox rows for IT, words.ts en+ar, seeded fictional
   errors marked "Demo source", Monitoring, Uptime and Alert rules
   pages (IT only, no pay, Hide amounts respected), explain drawer.
5. Web client scrub (init.ts uses `scrubReport` with maskMoney) and
   web unit tests incl. fast-check scrub test.
6. kernel-registry.test.ts ADDED lists, module-state if needed.
7. e2e `monitoring.spec.ts` in the right shard, `pnpm e2e:shard
   verify`, desktop and phone on port 4302.
8. `pnpm lines`, final `docs/verification/monitoring-2026-11-30.md`
   with LEDGER note.

## Exact next step
Read `/tmp/claude-0/.../tasks/btgilb2l7.output` (leak test result);
then step 3.

## Commands
- `cd packages/monitor && npx vitest run`
- `cd packages/contract && npx vitest run && npx tsc --noEmit`
- `cd packages/api && npx vitest run tests/monitor-errors.test.ts
  tests/conformance.test.ts tests/tenancy.test.ts tests/leak.test.ts`

## Known failing tests
None known; leak.test.ts result pending at checkpoint.

## Decisions
- IT is not a product role: routes admit `"it"` via `RouteRole`; an
  invite cannot name it yet (tests set the membership role by SQL).
- Server refuses (not silently scrubs) a report whose fields would
  still change under scrubbing: MONITOR_REPORT_HAS_DATA, field names
  only in the detail, nothing stored.
- Rule sets are signed versions (append only, optimistic version);
  default before signing: new fingerprint tells seat `it`.
- Uptime record is in process memory (ring of 1440); the external
  monitor keeps long history.
- Reports are not audited one by one; fired alerts and rule signings
  are.

## Security review findings to fix on resume (added by controller)

- `packages/api/src/monitor/service.ts`: recompute the fingerprint on the
  server from kind, message and route (ignore the client's); take the seat
  from the caller's context, not the body; use `receivedAt` (or a small
  window) instead of the client's `at` when evaluating alerts; rate-limit
  reports per user.
- `packages/api/src/monitor/health.ts`: unauthenticated probe hits must not
  write the IT uptime record. Record a periodic internal check (timer that
  runs the database ping) or sample at most one entry per interval per
  target; record only real readiness results; never count /healthz as "up".
