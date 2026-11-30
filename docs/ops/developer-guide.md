# Developer guide

For people who change MubinFlow. Commands run from the repository root.
Every `pnpm` script named here exists in `package.json` (root or
`apps/web`). Paths are repository paths.

## Layout

- `packages/engine`, `packages/wps`: pay maths and the salary file.
- `packages/contract`: routes, schemas, errors, the OpenAPI builder.
- `packages/api`: the server, its migrations and tests.
- `packages/tenant`: configuration layers, packs, the pack tools and
  the version history library.
- `apps/web`: the React app and its browser-only demo store.

## Check your work

| What | Command |
| --- | --- |
| Line length (80) | `pnpm lines` |
| Line length, ops docs | `pnpm lines:ops` |
| Types, every package | `pnpm typecheck` |
| Unit tests, every package | `pnpm test` |
| One web test | `cd apps/web && npx vitest run tests/unit/<file>` |
| One tenant test | `cd packages/tenant && npx vitest run tests/<file>` |
| Everything | `pnpm check` |
| Browser tests by group | `pnpm e2e:shard list`, then `pnpm e2e:shard <name>` |
| Every e2e test is in a shard | `pnpm e2e:shard verify` |

Run the heavy ones (typecheck, full tests, Playwright) one at a time.
Playwright: `--workers=1`, a preview on a port other than 4173
(`E2E_PORT`), and run it last and once. Shards are listed in
`apps/web/scripts/e2e-shards.mjs`.

## Add a client pack

A pack is one file in `packages/tenant/packs/` that extends the base and
a sector layer (`packages/tenant/layers/`). Words, settings and module
switches go in the pack; people, pay and secrets never do.

1. `pnpm tenant scaffold --id acme --name "Acme" --sector sme` prints
   the new pack and the `PACKS` line. It writes only a new path.
2. Fill in the pack, add it to `PACKS` in
   `packages/tenant/src/tenants.ts`.
3. `pnpm tenant validate acme`, then `pnpm tenant lint acme`. Also
   `pnpm tenant list` and `pnpm tenant diff <pack> <pack>`.
4. Base locks (`packages/tenant/layers/base.ts`) bind every layer above
   them; a pack cannot weaken a locked value.

## Add a module (web)

A module owns a folder and registers itself; no shared file is edited.

1. `apps/web/src/<name>/module.ts` with `defineModule({ id, sections,
   slices, areas, audit })`. The doc comment in
   `apps/web/src/kernel/define.ts` is the reference.
2. `apps/web/src/<name>/module.ui.tsx` with `defineUi({ id, views })`.
3. Navigation areas in `apps/web/src/nav/areas/<name>.ts`.
4. Types by `declare module "../demo/state"` (state slice, action,
   section), as `apps/web/src/docread/module.ts` does.
5. Add the new ids to the lists in
   `apps/web/tests/unit/kernel-registry.test.ts` and any module-level
   state to `apps/web/tests/unit/module-state.test.ts`.
6. A spec in `apps/web/e2e/<name>.spec.ts`, added to a shard.

House rules: type sizes 12/13/15/17/22/28/56 only, 44 px tap targets,
English and Arabic for every string, no clock calls (the demo's day is
read from the data), every action leaves an audit line.

## Add a setting

Settings are keys of the resolved configuration, defined once in
`packages/tenant/src/config.ts` (strict schema: an unknown key is an
error). Add the key there, give it a default in
`packages/tenant/layers/base.ts`, then read it where it is used. If it
must never be weakened, add a lock in the base layer.

## Add an endpoint

1. Contract: a route in a `packages/contract/src/routes-*.ts` file
   (id, method, path, roles, request and response schemas), an example
   in the matching `examples-*.ts`, and error codes in `errors*.ts`.
2. API: a handler in `packages/api/src/routes/`, registered with
   `register(app, deps, "<routeId>", handler)` (see
   `packages/api/src/routes/tenant.ts`).
3. Conformance: `packages/api/tests/conformance.test.ts` fails when a
   route in `ROUTES` is not registered, or the reverse, and when a
   documented example does not match. Run it after any route change.
4. Add a test for the handler beside the others in
   `packages/api/tests/`.

## Add a migration

Files are in `packages/api/migrations/`, named `<3 or 4 digits>_<name>.sql`
and applied in numeric order, each in its own transaction, by
`pnpm api:migrate` (and at server start). Never edit one that has
shipped; add the next number. A tenant table needs row-level security
on `company_id` (see `packages/api/migrations/2002_tenant_config.sql`).

## Configuration versions and rollback

`packages/tenant/src/versions.ts` is a pure library over the resolved
configuration:

- `startHistory` / `appendVersion` add a numbered version. Each keeps
  the whole configuration, its SHA-256, who, when (given by the caller,
  never a clock) and a reason.
- Versions are chained: each carries a hash over its own fields and the
  chain hash before it. `verifyHistory` reports an edited, reordered or
  removed version. Cut-off tail versions are found only when you pass
  the head hash you kept.
- `diffVersions(a, b)` reuses `diffConfig` and returns plain sentences.
- `rollbackTo(history, n, who, when, reason)` appends a NEW version equal
  to version n. History is never rewritten. It is refused when the chain
  is broken, when n is current, or when a later version changed a base
  lock key or a legal setting (`payroll`, `rulePacks`): change those
  forward, with their own sign-off.
- The versions are not signed. Packs have an optional `signature` field,
  but nothing verifies it yet ("signature not checked in the demo").
- The database already stores applied packs append only
  (`tenant_config_versions`); `GET /v1/tenant/versions` lists them.
  There is no write or rollback route, and the history library is not
  yet connected to those tables.
- The demo page is `#/config-versions` (`apps/web/src/config-versions/`),
  read only, over a seeded history of the fictional Zarqan Demo Bank.

## OpenAPI and the developer guide

- Built in code by `buildOpenApi()` in `packages/contract/src/openapi.ts`.
- Served by the API, public, cached for five minutes:
  `GET /v1/openapi.json` (OpenAPI) and `GET /v1/developer/guide`
  (the developer guide document). Handlers:
  `packages/api/src/routes/channels-developer.ts`.
- To write the OpenAPI file without a server:
  `pnpm --filter @payroll/contract openapi` (writes
  `packages/contract/dist/openapi.json`).
