# People core (task 19): verification, 30 Nov 2026

Branch claude/build-people-core. Owner ruling 24dm applies: every module is
on in the master repo; nothing is seeded into the default pay run or ledger.
Per-module notes (built, routes, tests, 'Registrations to remove'):
docs/verification/people-core/{peopleterms,dataimport,suspension,tempstaff,
docgaps,intranet,sectors}.md

## Built and routes
| Row | Module | Routes |
|---|---|---|
| PEO-004, PEO-028 | peopleterms | #/pterms, /people, /person/<id>, /categories, /report, /category/<id> |
| PEO-024 | dataimport | #/dimport, /people, /balances, /batch/<n>, /settings |
| PEO-025 | suspension | #/suspension, /new, /settings, /person/<id>, /<case>; #/item/suspension/<id> |
| ATT-026 | tempstaff | #/tempstaff, /workers, /schedule, /sheets, /invoices |
| DOC-022 | docgaps | #/docgaps, /rules, /mine |
| COM-012 | intranet | #/intranet, /manage, /news/<id>, /pages, /directory, /me |
| UAE-012 | packages/tenant layers sub-hospitality@1, sub-logistics@1 | data only |
Status notes for MASTER-FEATURES (not edited there): PEO-004, PEO-024,
PEO-025, PEO-028, ATT-026, DOC-022, COM-012, UAE-012 move to built (UAE-012
as configuration data; WRK-011 extended).

## Checks run on the integrated tree
- `pnpm lines` ok; `pnpm -r typecheck` ok; apps/web unit suite 284 files,
  3180 passed, 1 skipped; packages/tenant 94 passed.
- e2e (desktop, preview on port 4180): peopleterms, dataimport, suspension,
  tempstaff, docgaps, intranet all pass. The phone project skips them, as
  warnings.spec does, because the role menu is an avatar there.
- Golden text (hr, gm) regenerated: 0 lines removed, ~1.45k added (new nav
  and pages); the ten headline figures have equal counts before and after.
- Leak route lists regenerated (leak-routes.d/*.json, leak-routes.t/*.json).
- Walks started on the new tree: no-blank-page (bank) and leak-scan hidden
  (bank); results below.

## Registrations outside the module folders (removal kit)
- tests/unit/kernel-registry.test.ts: ADDED areas, sections, itemKinds,
  fixKinds, reducers, stateKeys, notes and tasks ids, slices 16 to 22.
- apps/web/scripts/e2e-shards.mjs: shard `people-core`.
- apps/web/src/setup/home/summary.ts: lines for setup.pterms,
  setup.pterms-categories, setup.suspension, setup.data-import.
- apps/web/e2e/leak-routes.d/{peopleterms,dataimport,suspension,tempstaff,
  docgaps,intranet}.json and leak-routes.t/*.json; e2e/golden/*.golden.txt.
- apps/web/src/tenant/tenant.ts: `?on=` (not needed under 24dm; harmless).
- packages/tenant/src/tenants.ts (+2 lines) and packages/tenant/layers/
  subprofiles.ts.

## What remains
- Pay run does not read the suspension port or the terms policy record.
- Policy saves in peopleterms have no sign-off chain (terms changes do).
- Dataimport: rolling back an earlier batch under a later one does not
  re-check the later batch's rows.
- Intranet: no Home tiles/notes; no explain drawer on the version list.
- Arabic strings authored by Claude, need native review; modules keep their
  strings in module-local tables.
- `pnpm e2e:shard verify` reports two pre-existing issues not from this
  work: waiting-count.spec.ts is in no shard; session-reminder is in two.
- Warnings screen still states suspension is not built.
