# Verification: claude/fix-e2e-pension, 1 December 2026

## What changed

1. Rate table on the pension page (`#/intel/pension`). It was rendered
   only from the Pay policy form (`#/paypolicy`). It now renders from
   `PensionPage` for HR and the General manager, while Compute pension and
   the pension-extras switch are on. The Pay policy form no longer shows
   it (`apps/web/src/emirati/PensionPage.tsx`,
   `apps/web/src/pension/SettingsBlock.tsx`).
2. DEWS spec turns the DEWS switch on before the DIFC employer setting.
   The DIFC employer setting is gated by the dews switch by design
   (commit 0f5389ff: "each gates its existing check"; the switch copy
   reads "The DIFC employer setting"). Pension-extras is not involved.
   (`apps/web/e2e/pension-dews.spec.ts`)
3. Rate table spec: the Act name appears in several rows (each row cites
   its article), so the two presence checks use `.first()`
   (`apps/web/e2e/pension-extras.spec.ts`).
4. Unit test comment updated for the new location of the rate table
   (`apps/web/tests/unit/pension-extras-security.test.tsx`).

## Not fixed: refusal wording on `#/feature-switches`

Access is correct. The IT manager, an employee and a team manager see no
switch and no pension-extras row on `#/feature-switches`, its sub-path, or
`#/setup/feature-switches`. The route guard refuses them
(`nav/registry.ts` `mayOpen`), and the shell's standard refusal
(`shell/Outside.tsx`) is shown: "This page is for HR" or "This page is
outside your view.".

The spec expects "You cannot open this page.". That sentence exists in
product code (billing, calsync, compoff, absence, mileage, flags and
others), but those are per-module views, not the route guard. The
decision is left to the controller.

## Checks

- `pnpm -r typecheck`: exit 0
- `pnpm lines`: exit 0
- `pnpm exec playwright test` (pension-dews, pension-extras), desktop:
  7 passed, 2 failed (the two access tests)
- Same, phone: 7 passed, 2 failed (the same two access tests)
- `npx vitest run tests/unit`: 684 files, 8403 passed, 1 skipped, exit 0
- `node scripts/e2e-shard.mjs intel`: 177 passed, 4 failed (the two
  access tests on desktop and phone), 41 skipped (phone-project skips
  already in the specs), exit 1
