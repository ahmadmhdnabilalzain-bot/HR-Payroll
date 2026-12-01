# Modularity: removable groups, boundary test, wiring map (task 18)

Branch claude/build-modularity. Owner rulings that shaped this build
(30 Nov 2026): first modules would be switched in Setup and sold by
editions inside one repository; then LEDGER 24dm reversed it. The repo
is the MASTER, everything built and on. A client gets a DUPLICATE with
what it did not buy DELETED. So the Setup Modules page, the edition
data and the per-edition matrix were stopped and not merged
(packages/tenant is untouched). What was built instead is the removal
kit, the proof that it works, and the structure that keeps it cheap.

## What was built
1. Import boundary test: `apps/web/tests/unit/module-boundary.test.ts`.
   Core never imports an optional module; optional modules meet only in
   `ports.ts`; the `wiring/` folder is the one place adapters live and
   nothing outside it imports an adapter; `ledger/books.ts` and
   `derive.ts` may import only `<module>/postings` or `ports`. Known
   exceptions (okr, fleet and sales readers in core) are listed with a
   reason and the test checks each is still real, so the list only
   shrinks. A scanner self-test on fixture strings keeps it honest.
   The single id array is `tests/unit/helpers/optional-ids.ts`.
2. Module inventory map: `docs/specs/module-inventory-map.md` (every
   registered module id, cross-module links, posting hooks, ports, gaps)
   with `module-wiring-doc.test.ts` that fails if a module id is missing.
   (`docs/specs/module-wiring-map.md` is the adapter map of task 27.)
3. The REMOVAL KIT: `scripts/remove-module.mjs <group,...> [--dry-run]
   [--root dir] [--check]`; groups are data in `scripts/removal/*.json`
   (delete, strip, edit; a path glob with a trailing star; a test whose
   relative import no longer resolves is pruned; several groups in one
   run). Groups: hr (takes payroll with it), payroll, finance (takes
   sales, procurement, inventory with it), sales (CRM and sales invoicing
   as one), inventory (needs finance), procurement (needs finance).
   Each group has a note file `scripts/removal/<group>.md` (what goes,
   what stays and why).
4. The proof: `scripts/removal/run-on-copy.mjs <set>` makes a temporary
   git worktree, applies the kit, installs, then runs lines, typecheck,
   the web unit suite, shard verify, the script tests and the ledger
   check (trial balance when Finance stays; no ledger left when it
   goes). `scripts/removal/kit-copy.test.mjs` runs every set
   (REMOVAL_KIT=1; minutes per set). Results: docs/ops/new-client-fork.md
   section 8.
5. Master refactors (behaviour neutral, headline figures unchanged) so
   that groups can go: the sign-off chain and helpers to `signoff/`,
   `Status` and `Page` to `ui/`, `useMakerChecker` to `demo/`, the PRO
   payables half to `pro/payables` behind `pro/payport.ts`, the bank
   channel salary loop to `payrun/flow/channel.ts`, shared amount field
   and form styles to `ui/`, `http/guarded.ts` in the api.
6. Registries per module so merges stop conflicting and deleting a
   folder deletes its entries: `kernel.expect.ts` and `state.reviewed.ts`
   inside each module folder (kernel-registry and module-state tests
   assemble them by glob), `e2e/shards.d/<module>.json` for shard
   membership, and the i18n catalogue index found by glob. Sections in
   docs/ops/new-client-fork.md explain each.
7. `docs/ops/new-client-fork.md`: how to set up a client by duplicating.

## Checks run
- `pnpm lines`, `pnpm -r typecheck`, web unit suite: only the master's
  own `ui-conformance` ratchet fails ("the audit covers every routed
  screen"); it fails the same on the integration wave without this
  branch. Boundary, inventory-map, crm-removal, kernel-registry and
  module-state tests pass.
- Eight kit sets on temporary copies of the master (payroll, sales,
  inventory, procurement, finance, all-optional, hr-payroll-only,
  finance-only): lines, typecheck, shard verify, leak-route regeneration
  and the ledger check pass; unit and script tests show only the
  master's baseline failures (ui-conformance; pg list, tenant-words and
  ci-coverage).

## Not run, so not claimed
Playwright on any kit copy (spec edits and the kept specs are unproven
in a browser), the golden text files (need `GOLDEN_WRITE=1` in a
browser run), the PostgreSQL api tests, the packages' own unit tests on
the copies, and any e2e spec for this task (nothing user-facing was
added: there is no Modules page).

## Reviewer findings (independent read) and what was done
- Fixed: a miss in a multi-group run was silent; it now prints DRIFT
  with a count unless an earlier group changed that file, and
  `--strict` throws. A strict run of `finance` shows real stale edits
  (for example messaging-channel/LogPage.tsx): they are a to-do list
  for the next freeze, not fixed. `--dry-run` cannot show prunes
  (documented). The copy overlay ignores renames (`--no-renames`).
- Documented, not fixed: the finance check is a smoke test; the prune
  is single pass and ignores package-alias imports and `vi.mock`;
  hr.json has many sentinel regex edits that are hard to review;
  `kit-copy.test.mjs` needs a baseline allowance to be a gate; the
  boundary test does not yet treat pos, helpdesk, contracts, einvoice
  and the payroll and HR folders as optional, sees no template-string
  dynamic import or `import.meta.glob`, and lets any package barrel and
  any `ports.ts` import freely.
- `ui/AmountInput` is not behaviour neutral for the leaveadv, loanask,
  assets, budgets and bulkexit screens: the merge with wave 9's version
  shows an empty hidden field empty (not masked) and adds placeholder
  and `type="text"`. Accepted as wave 9's intended behaviour.

## What remains and the honest risks
- The kit is DATA over a moving master: every merged wave can break a
  group file (wave 9 did: pos, helpdesk, contracts). Re-run
  `REMOVAL_KIT=1 node --test scripts/removal/kit-copy.test.mjs` at each
  release freeze and fix group files then; the cost per wave is small
  but not zero. The owner decided on duplicate-and-delete knowing every
  later fix is ported to each client copy (docs/ops/new-client-fork.md).
- HR cannot be removed whole: the people master, the shell and Home rest
  on it. hr.md lists what stays and why; a client who bought Finance
  only still gets the staff base.
- The backend: payroll kernel data (wps, engine, demo-data payroll sets)
  stays in a copy without payroll; finance backend is removed;
  migrations stay (one ordered chain). Each is stated in the group note.
- `pnpm lines:test` and shard verify show baseline failures that are the
  master's own (tenant-words count, ci-coverage for packages/ai, pg list,
  duplicate shard entries for waiting-count, devices, session-reminder).
- Core files that still reach okr, fleet and sales (listed as known
  exceptions in the boundary test) each want a port or a move.
