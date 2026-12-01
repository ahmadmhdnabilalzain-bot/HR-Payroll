# New client by duplicating the repository

Owner ruling (30 Nov 2026): the master repository has every group
switched on. A client is a DUPLICATE of the master with the groups the
client did not buy DELETED by the removal kit. Nothing is hidden by a
flag in a client copy: what was not bought is not in the code.

## 1. Duplicate

1. Clone the master and push it to a NEW PRIVATE repository for the
   client (a fork or a plain copy; the client repository must never be
   public). Keep the master as a second remote, called `master`, so
   fixes can be merged later (section 6).
2. Create a new Render service for the client that points at the client
   repository. The repository holds two blueprints, `render.yaml` (the
   placeholder) and `render.live.yaml` (the real web build for the
   demo site), and the notes in `docs/demo/go-live-runbook.md`. Copy
   the shape of those files into the client's own service, with a
   client-specific resource name. Never reuse a resource name that
   already exists in the workspace, and never adopt an existing
   resource. Environment values and keys are set in the Render
   dashboard by the person doing the set-up; they are not in the
   repository and not in this guide.
3. Work on a branch of the client repository, not on its default
   branch, until section 5 passes.

## 2. Remove what was not bought

Run the kit ONLY on the client's copy, never on the master.

```
node scripts/remove-module.mjs sales,inventory --dry-run
node scripts/remove-module.mjs sales,inventory
node scripts/remove-module.mjs sales,inventory --check
```

- `--dry-run` prints every delete, strip and edit and changes nothing.
  The list of tests it would prune is only exact in a real run (a
  dry run prunes on the untouched tree and reports none). Run the kit
  on the duplicate, read the log, and commit the result.
- The groups are data in `scripts/removal/<group>.json`: files to
  `delete`, patterns to `strip`, text to `edit`. A path that is
  already gone is skipped, so the kit can be run again safely.
- A `strip` or `edit` that matches nothing stops the run with an error
  when one group runs alone, or with `--strict` (unless marked
  optional): the master changed and the group file needs updating.
  With several groups a miss on a file an earlier entry already changed
  is a harmless note; any other miss prints `DRIFT` and a count at the
  end. Run `--strict` on a copy at each release freeze and fix every
  DRIFT line. A missing FILE is skipped silently, so a renamed file
  shows up only through typecheck on the copy.
- A group that another group `needs` takes its dependents with it:
  removing Finance also removes Sales and Procurement; removing HR
  also removes Payroll. The kit prints what it will remove.
- Tests and specs whose imports pointed at removed code are deleted
  too ("prune").
- `--check` runs `pnpm lines`, `pnpm -r typecheck` and the web unit
  tests after the removal. `--root <dir>` runs the kit on another
  folder.

## 3. What goes together

| Group | Contains | Needs |
|---|---|---|
| hr | people, leave, time, hiring, performance and the rest of HR | none (core) |
| payroll | pay runs, payslips, salary files | hr |
| finance | ledger, payables, reconciliation, ERP connect | none (core) |
| sales | CRM and sales invoicing, one group | finance |
| inventory | stock and its movements | Finance (stock imports the ledger) |
| procurement | purchase orders, receipts, bills handoff | finance (payables) |

Finance is core: nothing in the other groups is imported back by it,
so it can stay alone. The contract is
`docs/specs/2026-11-30-commercial-modules-contract.md`. The sets used
in testing are: `all-optional` (payroll, sales, inventory,
procurement), `finance-only` (hr, payroll removed), `hr-payroll-only`
(finance, sales, inventory, procurement removed).

## 4. Rename

- Product name: `apps/web/src/brand.ts` (`PRODUCT_NAME`, English and
  Arabic). It is the only file allowed to hold the name; a unit test
  enforces that. The outlined logo is `shell/Wordmark.tsx`.
- Tenant pack: `packages/tenant/packs/<client>.ts`, built with
  `buildPack`. Copy the nearest existing pack, give it a new
  `manifest.id`, and set the company identity (names, address,
  registration numbers) and the `letterhead` block (tagline, footer,
  signatory line, logo asset ids, brand colour used only inside PDFs,
  `demoMark`). Register it in the pack list that `PACKS` reads and
  make it the default for the client's build (`DEFAULT_TENANT`).
  `apps/web/src/tenant/tenant.ts` resolves it at start-up.
- The fictional demo data in `packages/demo-data` (a made-up
  company) and the demo packs (`najma`, `elnilein`, `mirsal`,
  `zarqan`) must be replaced or removed for a real client. Turn
  `demoMark` off only once real data is in. Nothing fictional may
  reach a client's screens, PDFs or files.

## 5. Checks (all must pass on the client copy)

1. `pnpm lines` (80 characters, all text types)
2. `pnpm -r typecheck`
3. `cd apps/web && npx vitest run tests/unit`
4. `pnpm e2e:shard verify` (every end-to-end test is in a shard)
5. `node --test scripts/*.test.mjs`
6. Trial balance: when Finance stays, the ledger tests that assert
   the trial balance balances
   (`apps/web/tests/unit/ledger*.test.ts`,
   `packages/engine/tests/ledger-*.test.ts`); when Finance is removed,
   those files are gone and no remaining file imports a ledger.

`node scripts/removal/run-on-copy.mjs <group|list|set> [--keep]`
does all of this on a temporary copy of the repository and prints a
table (check, pass or fail, seconds). It never touches the master.
The slow proof for every group is
`REMOVAL_KIT=1 node --test scripts/removal/kit-copy.test.mjs`; it takes
many minutes and is skipped otherwise.

## 6. Taking a master fix into a client copy

1. `git fetch master` then merge the master branch (or the commit)
   into a branch of the client repository.
2. Re-run the kit with the same group list. It is idempotent: files
   already deleted are skipped and the master's new text is stripped
   again. The removal edits are data, so nothing is lost.
3. Run the checks in section 5.
4. Expect conflicts where a client changed a file that the master also
   changed (brand, pack, letterhead, any file the client customised).
   Resolve them by hand and never take "theirs" blindly on a pack or
   brand file. A conflict in a deleted file: keep it deleted.

## 7. The trade-off, stated plainly

Every fix and feature is made once on the master and then ported into
each client copy: with N clients that is N merges, N kit runs and N
check runs. Client copies drift as they are customised, and each
conflict is solved by a person. The owner chose this because a client
then holds only the code it bought. The alternative, one codebase
where a pack switches groups on and off, was considered and declined.
It stays the owner's decision whether to revisit it as N grows.

## 8. Verified groups

Run on a temporary copy with `node scripts/removal/run-on-copy.mjs
<set>` on 1 Dec 2026, master HEAD 07bbeb399 (wave 9 complete) plus the
uncommitted master refactors listed in the group notes. The copy is
the master's working tree, so the refactors and the group files are
judged together (those refactors are now commit 6d3792829; the table
was produced one commit earlier). These pass in every row: `lines`
(80 characters), `pnpm -r typecheck`, `pnpm e2e:shard verify` (it
prints the master's duplicate-spec lines but exits 0), the leak-route
lists regenerated once after the kit (`LEAK_ROUTES_WRITE=1`, done by
the script), and the finance check. The finance check is a smoke test,
not a proof of a trial balance for the product: with Finance kept it
re-runs the six ledger test files that still exist; with Finance gone
it looks for ledger import lines in the web source and tests. The
columns after it show what failed beyond the master's own failures.
Note: `kit-copy.test.mjs` asserts zero failing rows, so on the master's
baseline failures it needs a baseline allowance before it can serve as
a gate; until then read the table by hand.

| Set | Removed | Unit tests | Scripts tests | Finance check |
|---|---|---|---|---|
| payroll | payroll | ui-conformance only | baseline only | ledger tests pass |
| sales | sales | none fail | baseline only | ledger tests pass |
| inventory | inventory | none fail | baseline only | ledger tests pass |
| procurement | procurement | none fail | baseline only | ledger tests pass |
| finance | finance, sales, inventory, procurement | baseline only | baseline only | no ledger left behind |
| all-optional | payroll, sales, inventory, procurement | baseline only | baseline only | ledger tests pass |
| hr-payroll-only | finance, sales, inventory, procurement | baseline only | baseline only | no ledger left behind |
| finance-only | hr, payroll | baseline only | baseline only | ledger tests pass |

"Baseline only" means the failures a copy has by itself: the
`ui-conformance` ratchet (a removed module leaves its baseline stale)
in the unit suite; and in the scripts tests the pg list,
the tenant-words count and ci-coverage. Nothing else fails.

NOT run, so not claimed: Playwright (every spec edit and every spec
kept in a copy is unproven in a browser), the golden files
(`e2e/golden/*.golden.txt`, need `GOLDEN_WRITE=1` in a browser run),
the PostgreSQL api tests (`*.integration`, skipped without a
database), and the packages' own unit tests (engine, contract, api,
mcp): the script runs the web unit suite only. `hr` alone is not a
set (it always takes payroll with it): it is covered by `finance-only`.
Per-group notes: `scripts/removal/*.md`.

## Catalogues are found by glob

`apps/web/src/i18n/en/index.ts` and `ar/index.ts` hold no import list.
They `import.meta.glob` every `./<name>.ts` in their folder (not
`index.ts`, not a name with a hyphen) and `collectCatalogue`
(`i18n/catalogue.ts`) merges them in file-name order. The namespace is
the file name and the file must export exactly that name; a clash or a
mismatch throws with the file names.

- Add a catalogue: add `en/<name>.ts` and `ar/<name>.ts`. No edit.
- Delete a module: delete its catalogue files in both folders.
- Types: each file ends with a `declare module "../types"` block that
  adds its own member to `EnCatalogParts` or `ArCatalogParts`, so the
  `t()` key union stays exact with no central list. A missing Arabic
  file fails typecheck (`ArOf<EnCatalog>`).
- A file named with a hyphen (`errors-time.ts`, `errors-gaps.ts`)
  is a helper, never a namespace; copy that block from a sibling file
  when a new namespace is wanted.
- Name a module's own files after its namespace; a file mixing modules
  (`errors`, `common`, `nav`, `shell`) stays where it is.

## 9. Registries are per module

Two central tests used to list every module's areas, sections, action
types, state keys and reviewed module-level state. A list like that is
a merge conflict between build branches and an `edit` entry in the
removal kit. They are now per module:

- `kernel.expect.ts` in a module folder exports its areas, sections,
  itemKinds, fixKinds, reducers, audits, stateKeys and `slices` count.
  `kernel-registry.test.ts` finds them with a glob and adds them up.
- `state.reviewed.ts` in a module folder maps each of its files that
  holds module-level state to the reason it is safe.
  `module-state.test.ts` finds them with a glob.

Adding a module edits neither test; deleting the folder removes its
expectations. A module without a file adds nothing, so anything it
registers that no file explains still fails loudly. The frozen `today`
baseline and the core's own reviewed files stay in the two tests.

## E2E shards are per module

The shard names, groups and time limits live in
`apps/web/scripts/e2e-shards.mjs`. Which specs sit in which quick shard
is data in `apps/web/e2e/shards.d/<module>.json`, one file per module:
`{"<shard name>": ["spec-name", ...]}`, found by a directory read.

- A new spec goes in the shards.d file of its module. A spec in no file
  fails `pnpm e2e:shard verify` and `scripts/e2e-shards.test.mjs`.
- A file naming a spec that does not exist fails the same way, with
  the file to delete in the message.
- A client copy that removes a module deletes its specs and its
  shards.d file (`hr`, `payroll`, `finance`, `finance-payroll`, `sales`,
  `inventory`, `procurement`): the removal kit does this, with no edit
  to `e2e-shards.mjs`. A quick shard left with no spec drops out.
- `finance-payroll.json` holds the specs both groups delete (`recon`,
  `sandbox-ledger`); either removal deletes it.
- The walks and failopen shards are platform and list their specs in
  `e2e-shards.mjs`.
