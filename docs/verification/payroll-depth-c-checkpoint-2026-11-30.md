# Payroll depth C: checkpoint (30 Nov 2026)

Branch `claude/build-payroll-depth-c`, worktree `/home/user/wt-c`.
Items 2 (bulk final settlement, resettlement run) and 5 (salary
history import, SWIFT code on bank records).

## DONE
1. Engine (`packages/engine/src/bulk/`, exported from the index):
   `csv.ts` (RFC 4180 and tab paste reader, header matching),
   `settle-import.ts` (row-level checks with row and column; good rows
   go through `calculateSettlement`; unpaid leave days come off the
   service by the existing pack value `unpaidDaysExcluded`, DL 33/2021
   Art 51(4); no new rule value), `resettle.ts` (`balanceDue`, traced),
   `revision-import.ts` (history only; before joining refused and
   pointed to Pay before joining 4.11; future refused; duplicates and
   already-stored refused; warning when last row differs from today's
   basic), `swift.ts` (ISO 9362 form check, IBAN country cross-check).
   Tests: `tests/bulk-settle.test.ts`, `tests/bulk-records.test.ts`.
2. Web module `apps/web/src/bulkexit/` (section `bulkexit`): `#/bulkexit`
   paste or choose file, check, preview with explain per row, book as
   a batch (BS-xxxx, HR only, undo by booker); `#/bulkexit/<BS-id>`
   batch page; `#/bulkexit/resettle` record payments made at exit,
   leavers left without full pay with explained balance, make a
   resettlement run (RS-xxxx, "Not a payroll", 24ba);
   `#/bulkexit/resettle/<RS-id>` GM signs off or declines (maker never
   signs), HR records paid with reference, CSV/Excel file (money column
   masked by Hide amounts). Audit line for every action, no amounts.
3. Web module `apps/web/src/payhist/` (section `payhist`): `#/payhist`
   salary history import (paste or file, check, preview with explained
   change, store as RH-xxxx, undo); `#/payhist/person/<id>`;
   `#/payhist/banks` bank records with SWIFT code and form check summary;
   `#/payhist/banks/<id>` view and edit (HR), change history. SWIFT is a
   bank identifier, not an amount: not masked by Hide amounts; pages are
   HR and GM only (IT turned away, noIt). Import textarea hidden while
   amounts are hidden.
4. Nav: new group `pay/imports` ("Imports and history") appended in
   `nav/groups.ts`, so no existing page's group tabs change. 4 areas, no
   counts. kernel-registry ADDED lists updated; leak-routes regenerated
   (new `bulkexit.json`, `payhist.json`, tenant lists).
5. Web tests: `tests/unit/bulkexit.test.ts` (11 pass),
   `tests/unit/payhist.test.ts` (8 pass). Arabic parity asserted (same
   keys and placeholders). Seeded leaver settlement asserted 191,702.27.

## REMAINING
1. Confirm the background run of the shared unit tests (arabic, audit,
   nav, route guard, seat matrix, style, mask leaks) passes; fix any.
2. E2E spec `e2e/bulk-settle.spec.ts` (sample, error row, book, record
   payment, run, GM sign-off, paid, Hide amounts, IT refused; SWIFT
   edit; history import) and register it in
   `apps/web/scripts/e2e-shards.mjs`; `pnpm e2e:shard verify`.
3. Run it on desktop and phone (preview port 4203, flock).
4. Golden text: the 8 new routes (hr, gm) are added to the walk by
   leak-routes; existing route text should be unchanged. Verify with
   `GOLDEN_DIR=<tmp> GOLDEN_WRITE=1` and diff; the golden files need the
   new route sections appended (controller decision).
5. MASTER-FEATURES rows PEO-027 and the 24da rows 26/27 status update
   (append-only); final `docs/verification/payroll-depth-c-2026-11-30.md`.
6. Not built (honest): no ledger journals for batches or resettlement
   runs (Other payments post through ledger/sources; not wired); the
   Finance seat cannot open the pages (no grant added); the reducer does
   not cap a payment at exit to the balance (the screen does).

## Exact next step
Shorten the `pay.bank-records` label (see Failing tests), rerun
`tests/unit/panel-labels.test.ts`, then write the e2e spec.

## Test commands
- `cd packages/engine && npx vitest run tests/bulk-settle.test.ts
  tests/bulk-records.test.ts`
- `cd apps/web && npx vitest run tests/unit/bulkexit.test.ts
  tests/unit/payhist.test.ts tests/unit/kernel-registry.test.ts
  tests/unit/leak-routes.test.ts tests/unit/boundaries.test.ts`
- `pnpm lines`; `cd apps/web && npx tsc --noEmit`

## Failing tests
1. `tests/unit/panel-labels.test.ts` labels-are-plain-short-names:
   area `pay.bank-records` label "Bank records and SWIFT codes" has
   more than 3 words. Fix: rename the nav label to "SWIFT codes" (en)
   and a short Arabic equivalent in `apps/web/src/payhist/module.ts`.
Everything else in the shared run passed (248 of 249, 21 files). Passing: engine bulk (22), bulkexit (11), payhist (8),
kernel-registry, leak-routes, boundaries, audit-coverage, brand,
module-state, style-rules, arabic-surfaces. The wider shared run was
in progress at the checkpoint.

## Decisions
- New nav group instead of an existing one, to keep other pages' text.
- A resettlement run covers leavers with a recorded payment below the
  settlement; a leaver with nothing paid is listed and pointed to the
  own page or batch (no double payment path).
- Route lines (notice, warning allowance) are not computed in bulk;
  shown as not computed, per 24cd.
