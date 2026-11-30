# People terms and categories (PEO-004, PEO-028), 30 Nov 2026

Folder `apps/web/src/peopleterms`, module id `peopleterms`, section
`pterms`, action prefix `pt-`. On by default (owner ruling 24dm); no
`?on=` needed. Everything lives in the folder so it can be deleted.

## What was built
- `#/pterms` company payroll policy defaults, versioned and dated (HR
  saves, the General manager reads). Payment-account policy and cut-off
  day are read from Pay settings, not duplicated. The one-off cap goes
  through Money (masked by Hide amounts; IT is shut out).
- `#/pterms/people` everyone with terms in force, category (contingent
  marked), "Waiting for sign-off". `#/pterms/person/<id>` terms in force
  on a chosen date, explain drawer (version, who, when, why), version
  history, HR proposal form, GM sign off / decline, HR take back,
  category assignment with history and take back.
- Terms are effective-dated versions never edited in place. A proposal
  is in force only after the GM signs it off; one open proposal per
  person; only the GM decides and never the proposer.
- `#/pterms/categories` company list (default: permanent, fixed-term,
  part-time, intern, contingent) with flags: counts in headcount reports
  shown here, receives leave, receives gratuity accrual (client policy),
  paid through this payroll, contingent. Lists are versions; a category
  is never dropped. `#/pterms/report` counts per category, drill to
  `#/pterms/category/<id>`.
- Employees read their own terms read-only under Me (`me.pterms`).
- Contract shapes reused as types (`PolicyValues`, `TermsPut`,
  `PayTermsUpdate`); a unit test checks equality with the contract
  defaults and that valid terms pass the contract schemas.
- No existing headcount or headline figure reads this slice.

## Tests run
- `tests/unit/peopleterms.test.ts` (23 passed): contract shapes,
  validation, sign-off rules, take back, idempotence, policy versions,
  categories, audit line for every action type without words or amounts,
  Arabic parity, seats, feeds, module on by default and switched off
  explicitly with `setTenantConfig`.
- `tests/unit/peopleterms-render.test.tsx` (12 passed): pages rendered,
  Hide amounts, IT/employee walls, sign off, decline, category flow.
- Typecheck and `node scripts/check-line-length.mjs`: no errors in the
  folder. The e2e spec `e2e/peopleterms.spec.ts` was written but NOT run
  (controller runs Playwright).

## Remains
- Strings are a module-local en/ar table (`strings.ts`), not the shared
  catalogues; Arabic needs native review.
- Policy saves are not behind a sign-off chain (only terms are).
- The policy defaults are a record; the pay run does not read them.

## Registrations to remove
Outside the folder the controller registers (and removes on deletion):
- Files: `tests/unit/peopleterms.test.ts`,
  `tests/unit/peopleterms-render.test.tsx`, `e2e/peopleterms.spec.ts`,
  this note.
- Module id `peopleterms`; section `pterms`; no item kinds; no fix kinds.
- Reducer action types: `pt-policy-save`, `pt-terms-propose`,
  `pt-terms-signoff`, `pt-terms-decline`, `pt-terms-takeback`,
  `pt-cat-save`, `pt-cat-assign`, `pt-cat-undo`.
- State keys (module-state REVIEWED, kernel-registry ADDED): `ptPolicy`,
  `ptChanges`, `ptCategories`, `ptAssign`; slice id `peopleterms`.
- Area ids: `people.terms`, `setup.pterms`, `setup.pterms-categories`,
  `reports.pterms-category`, `me.pterms` (group `peopleterms`).
- Shard: add `peopleterms` to `scripts/e2e-shards.mjs`.
