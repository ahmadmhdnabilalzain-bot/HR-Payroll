# Commercial removal groups: build checklist

Groups: `sales` (crm + sales + receivables/customers; needs finance),
`inventory` (stock; needs none), `procurement` (purchase; needs finance).
The JSON files declare the paths the builds are expected to create. A
trailing `*` in `delete` matches siblings by name prefix (engine change).

## Checklist each commercial build must satisfy
1. Own folders only: apps/web/src/<m>, packages/{contract,api,engine}/src/
   <m> or <m>*, demo-data files named <m>*, e2e specs `<m>*.spec.ts`,
   unit tests `tests/unit/<m>*`, `e2e/leak-routes.d/<m>.json`. Name every
   file with the module prefix, or the glob misses it.
2. Registration only via `module.ts` and the known lists: kernel-registry
   `ADDED`, module-state `REVIEWED`, `e2e-shards.mjs`, `leak-routes.d`.
   One line per entry that names the module id (so a strip can drop it).
3. No import from finance or core back into the module (boundary test).
4. Cross-module reach only through `ports.ts`, with an off fallback.
5. `postings.ts` exporting `<m>Postings(state, mode)`; the ledger hook
   lists it on ONE line, plus its import on ONE line (shapes below).
6. Lines <= 80 (`pnpm lines`), also in .json and .mjs.
7. Report every file edited OUTSIDE the folders above in the build
   report, so the controller adds each as a `strip` or `edit` entry.
   Expected outside-folder touches: kernel-registry.test.ts,
   module-state.test.ts, e2e-shards.mjs, leak-routes.t/<tenant>.json
   (lists include module routes: regenerate with LEAK_ROUTES_WRITE=1 or
   add a strip), golden files under e2e/*-snapshots, the modules index
   that calls `defineModule`/COMMERCIAL_IDS, shell nav/palette entries,
   demo-data index, contract and api index re-exports, i18n bundles.
   The JSONs already strip only the first three (optional); the rest are
   for the controller to add at merge.
8. Sales needs finance (customer master and receivables sit in sales,
   read by finance via ports only); procurement needs payables.

## Ledger hook: edit shape to strip per group (controller adds at merge)
Files: `apps/web/src/ledger/sources.ts` (and `derive.ts` if the loop is
there). Per module, two removable lines, no other code may mention it:
- import:  `import { <m>Postings } from "../<m>/postings";`
- list:    `  ...<m>Postings(state, mode),` (inside sourcesOf's array)
Modules: sales -> `salesPostings`; inventory -> `stockPostings`;
procurement -> `purchasePostings`. crm posts nothing. The JSONs strip
both lines with optional regexes (`^import ...<m>Postings...;\n` and
`^[^\n]*\b<m>Postings\([^\n]*\n`). Keep the hook lines single-line and
never wrap them, or the strip misses and the typecheck fails.
Any `Sources` field or `derive.ts` loop dedicated to one module must be
a separate whole-line block so it can be stripped the same way.
