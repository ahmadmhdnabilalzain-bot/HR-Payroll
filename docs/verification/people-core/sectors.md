# UAE-012 and WRK-011: hospitality and logistics profiles (30 Nov 2026)

Pure configuration data in `packages/tenant`. No screen, no pack and no
reducer changed.

## Files

- `packages/tenant/layers/subprofiles.ts` (new): the layers
  `sub-hospitality@1` and `sub-logistics@1` (layer name `sub-profile`,
  sitting between the SME sector layer and the client patch).
- `packages/tenant/src/tenants.ts`: the two layers are added to `LAYERS`.
  No bundled pack extends them.
- `packages/tenant/tests/subprofiles.test.ts` (new).

## What each layer sets

- Modules on: `shifts`, `fleet` (both exist).
- Words (fixed list): hospitality outlet, outlets, service staff;
  logistics depot, depots, drivers; each with its Arabic form.
- Extra vocabulary the word list has no key for, as module settings
  `term.<x>` with `termAr.<x>`: shift, rota, outlet, service staff
  (hospitality); shift, route, driver, depot, trip (logistics).
- Starting rule values in `shifts` settings: pattern names, rota length,
  overtime window names and times, and a pay component NAME (service
  charge; per-delivery pay) plus a per-trip name in `fleet` for
  logistics. Every module carries `startingValuesOnly: true`. No amount,
  no percentage, no claim that a value is required; the client changes
  any of them. The salary-file route stays as the SME sector says.

## Optional ids (not in config)

`OPTIONAL_MODULES_HOSPITALITY`: tempstaff, peopleterms, suspension,
docgaps, dataimport, intranet. `OPTIONAL_MODULES_LOGISTICS`: the same
without tempstaff. They are exported as data only, NOT written into
`config.modules`, because a module not in the build's list is an error
against that list. Once an id is registered the controller may move it
into the layer's `modules` as `enabled: false`. The test shows a client
may name one: it resolves without a list and is flagged only against a
list that lacks it, as the pack tests treat unknown modules.

## Proof (run)

`cd packages/tenant && flock /tmp/heavy1.lock npx vitest run`: 4 files,
94 tests pass (the existing 3 files unchanged plus the new one).
`npx tsc --noEmit` clean. The new tests cover: each layer validates and
merges over base and sector, provenance, only shipped modules on, Arabic
parity and placeholders, no claim words or amounts, client patch wins,
inputs not mutated, and the config and provenance hashes of zarqan,
najma, mirsal and elnilein equal the values taken before the change.

## Remains

- No pack uses the layers yet (a client pack would list them in
  `extends`); `workforceOf` in `apps/web/src/tenant/workforce.ts` still
  maps every SME to the construction workforce (not edited).
- No sector profile list page found in apps/web to report.
- Screens do not yet read `term.*` settings.
