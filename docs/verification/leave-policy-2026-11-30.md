# Leave policy, expense policy and air tickets (task 20)

Branch claude/build-leave-policy. Owner ruling 24dm applies: everything
is live in the master; company policy values start neutral (no limit, no
minimum) so no headline figure, golden or pay run moves. Each module has
its own folder, can be deleted cleanly and has its own verification note
(docs/verification/task20-<module>.md, each with its REGISTRATION BLOCK).

| Item | Module (folder) | Engine | Notes |
|---|---|---|---|
| LEA-014, LEA-019 | dayrules | engine/src/dayrules | client day and overtime policy, Days from hours, Try a day |
| LEA-015 | staffing | engine/src/staffing, api GET /v1/time/staffing | minimums per department, explain drawer |
| LEA-020 | partleave | engine/src/partleave | half-day and hourly requests, sign off, book |
| LEA-021 | calsync | engine/src/calsync, api/src/calendar-sync | Demo calendar only; Google and Outlook 'Not connected' |
| EXP-011 | exppolicy | engine/src/exppolicy | limits per category and grade, breaches, reports |
| EXP-017 | airticket | engine/src/airticket | entitlement, accrual, claims, port for requests |

## Registrations outside the module folders (remove with a module)
- tests/unit/kernel-registry.test.ts ADDED lists (areas, sections,
  reducers, stateKeys, slices count).
- apps/web/scripts/e2e-shards.mjs: time shard (dayrules, staffing,
  partleave, calsync), pay shard (exppolicy, airticket).
- packages/engine/src/index.ts barrel lines (six areas).
- apps/web/src/setup/home/summary.ts: six Setup lines.
- apps/web/src/nav/seats.ts: finance grants exppolicy.breaches, .reports.
- packages/contract/src/routes.ts and packages/api/src/routes/time-index.ts
  (staffing route); api tests helpers conformance-time.ts, leak-time.ts.
- e2e/leak-routes.d and leak-routes.t JSON (regenerated).

## Checks run on the merged tree
pnpm lines ok; pnpm -r typecheck ok; web unit 3142 passed; engine 1171
passed; api tests for staffing and calendar sync passed. Headline figures
untouched (no existing file changed except the registries above).

## Golden text and e2e
Golden hr and gm files rewritten on purpose (24dm: the new pages are in
the walk): about 1,890 added lines of new pages, no headline figure
changed (net 933,730.94, gross 938,680.94, file 908,430.94, leaver
191,702.27, Oct vs Sep 19,669.06: same counts before and after). One
state-dependent back link ('Governance' and '/') on #/intel/step-up is
absent in the new walk; that page was not touched. The rewritten files
pass. The six new specs pass on desktop and phone (30 passed, 6 skipped:
the role-menu checks are laptop-only). Rows to update in MASTER-FEATURES:
LEA-014, 015, 019, 020, 021, EXP-011, EXP-017 now built.

## Known gaps
Wiring of ports into existing screens (leave request sheet warning,
claim form, air ticket request page, balance engine) is left to the
owners of those files. Rule-pack overtime values (DL33 art 19) are not
used: everything is labelled client policy. Arabic needs native review.
`waiting-count.spec.ts` is in no shard (not from this task).
E2E status is recorded in the LEDGER note.
