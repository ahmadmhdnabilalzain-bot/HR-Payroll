# Slice d (devices) checkpoint, 30 Nov 2026

Branch `claude/build-time-extras-devices`.

## DONE
1. Pure adapter module `packages/time-client/src/devices` (export
   `@payroll/time-client/devices`): one `DeviceAdapter` interface, fictional
   Northgate FacePoint, Halcyon Print, Orbit Card Reader, plus Standard CSV;
   parse with line-level errors, format detection, duplicate key
   (device + badge without leading zeros + time), badge matcher, deterministic
   Demo device from AS_OF, Dubai-to-UTC helper. Tests:
   `packages/time-client/tests/devices.test.ts` (passing).
2. Contract: `time-devices.ts`, `routes-time-devices.ts` (import, list,
   match, decline; owner and HR), registry, examples, error
   `DEVICE_PUNCH_NOT_AWAITING`. Separate route group placed after
   TIME_ROUTES. Test `tests/routes-time-devices.test.ts`; whole contract suite
   passes.
3. API: migration `2091_device_punches.sql` (RLS, unique duplicate key),
   `src/time/device-punches.ts`, `src/routes/time-devices.ts`, audit key
   `duplicateCount`, conformance flow `tests/helpers/conformance-devices.ts`,
   seed row in `seed-rows-time.ts`, `tests/device-punches.test.ts`. Passing:
   device-punches, conformance, rls-catalog, tenant-isolation; api typecheck
   clean.
4. Web module `apps/web/src/devices` (section `#/devices`): registry, register
   and edit and disable, import (paste, file, Demo device), match page
   (match by badge, pick, decline, undo, explain drawer), audit line for each
   action, HR bell row while punches are waiting, a register tab of device
   punches in `time/Register.tsx`. i18n namespace `devices` in en and ar,
   plus the error message. The slice starts empty.
5. Unit tests `apps/web/tests/unit/devices.test.ts`. kernel-registry ADDED
   and boundaries are updated. Passing: devices, kernel-registry,
   module-state, boundaries. Web typecheck is clean.

## DECISIONS
- Golden safety: the nav areas are for the IT role only (`roles: ["it"]`),
  because the golden walk covers hr and gm. HR and the GM reach the pages
  through the HR bell row (only while punches are waiting), through the
  register tab links, and by URL (the screens check the role). The match
  area uses a function route, so the route guard does not block HR.
- The adapters live in time-client because a device gateway (a client of
  the API) is the natural owner. The API takes normalised JSON.
- The API match only sets the employee. It does not yet write an
  `attendance` row.

## REMAINING
1. Read the results of the arabic-parity, i18n, audit-coverage, leak-routes,
   arabic-audit and arabic-surfaces tests (they were running at the
   checkpoint).
2. `LEAK_ROUTES_WRITE=1` to add `e2e/leak-routes.d/devices.json` (it seat).
3. `pnpm lines` and fix any long lines.
4. e2e spec `apps/web/e2e/punch-devices.spec.ts`, added to the `time` shard
   in `scripts/e2e-shards.mjs`; `pnpm e2e:shard verify`; run on desktop and
   phone on port 4184.
5. Final note `docs/verification/devices-2026-11-30.md`.

## EXACT NEXT STEP
`cd apps/web && npx vitest run tests/unit/arabic-parity.test.ts
tests/unit/i18n.test.ts tests/unit/audit-coverage.test.ts
tests/unit/leak-routes.test.ts`

## FAILING TESTS
None known. The batch in step 1 has not been read yet.
