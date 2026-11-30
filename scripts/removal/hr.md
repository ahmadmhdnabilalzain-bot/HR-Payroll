# Removal kit: the HR group (scripts/removal/hr.json)

Run on a COPY: `node scripts/remove-module.mjs hr --root <copy>`.
`needs: []`, but Payroll has `needs: ["hr"]`, so removing HR also
removes Payroll (the closure runs HR first, then Payroll). Target: a
client who bought Finance only. Checked on a copy of b61e7029 (HR and
Payroll applied together). Master HEAD has since moved (see Not done).

## Decision
HR cannot go whole. The people master is the platform's staff base:
sign-in and seats (`demo/sign-in`, `nav/seats`), Home per role, the
approval chain (maker and checker are people), the org chart, Setup,
messages, tasks, the audit trail and every "who" in Finance read
`data.people`. Cutting it means rebuilding the shell. So the kit
removes every HR module that goes cleanly and keeps the people base
with an empty but correct set of HR pages around it.

## What goes
- People sub-modules: appraisal, esign, exit, expiry, growth, hiring,
  more (new employee, time card fixes, cover), moves, papers,
  referrals, requests (help desk, access requests), safety, talent,
  verify.
- Modules: absence, clock, emirati, fleet, hirepol, hrflags, it,
  labour, okr, pro, recruiting, resign, shifts, timeoff, warnings.
- Time: leave, attendance, overtime, roster and balance pages.
- Desk ideas that read leave, fleet, IT or referrals: access, agency,
  cover, dates, fuel, paste.
- Their state slices, audit cases, nav area files, e2e specs, leak
  route files and unit tests (55 more are pruned by the engine).
- Edits (data) cut every caller: audit-actions and audit-gaps cases,
  approvals (access and overtime kinds), Home boards and tiles, Me
  pages and help, search records, palette actions, the chairman's
  board, reports (headcount joiners, safety), item resolvers (expiry,
  letter, hiring, gov letter), docread targets, People profile (leave,
  KPIs, equipment, e-sign), seat grants, test id lists.

## What stays, and why
- `people`, `people-files`, `people-team`: staff list, profile,
  documents, org chart. Seats, approvals and Finance need them.
- `me`: profile, documents, expenses, policies, request catalogue.
- `time` shell + `ops`: the `#/time-off` section now serves only
  tasks and team today (Operations needs a route).
- `tasks`, `asks`, `docs`, `docread`, `messages`, `welcome`, `desk`
  (landing, week, equity, bonus, concierge, courier, safety, table,
  trees, vendors, asof), `reports*`.
- `intel`: wired into `nav/registry` and `nav/seats`; its three
  families stay with the Emirati, shift and 1-on-1 leave parts cut.
- Seats pro_coordinator, office_admin, fleet_manager keep a grant with
  no areas (they sign in to Home only). Removing the grants needs
  `demo/seats.ts`, e2e seat lists and `docread/access` edits.
- Data: demo-data, engine, contract, api keep leave, time, hiring as
  inert data (as the Payroll group does). Migrations stay.
- `people/requests/requests.module.css`: Me pages import its classes.

## Smallest master refactors that would let more go later
1. Move `requests.module.css` into `ui/` (Me, policies, help use it).
2. Give `people` a person overlay seam, so joiners, moves and detail
   changes stop living in `DemoState` slices.
3. Make approval kinds a registry, not a switch in `approvals.ts`.
4. Move `shell/Outside` `NotFound` out of papers (done here by edit).
5. Let `ops` own its task pages, so `time` can go whole.

## How an edit works here
Where a file was also cut by Payroll, HR writes the final text and
Payroll's later lines find nothing (a note, not an error).

## Checked on the copy
`pnpm lines`, `pnpm -r typecheck` (web src and tests), unit tests
(156 of 159 files; the finance trial balance tests pass), and
`pnpm e2e:shard verify` pass, apart from the baseline failures
(waiting-count, session-reminder shard, lines:test shard check).

## Not done
- Run once after the kit, to rewrite two data files:
  `LEAK_ROUTES_WRITE=1 npx vitest run tests/unit/leak-routes.test.ts`
  (e2e/leak-routes.d and .t). Until then that test fails.
- `e2e/golden/*.golden.txt`: removed routes are cut, but pages that
  changed (Home, People) need `GOLDEN_WRITE=1` in a browser run.
- Playwright was not run: spec edits and shards are unverified.
- Master HEAD moved to cfe78fc4 (wave 7: about 3,400 files, new HR
  style modules such as airticket, compoff, ats, intranet). Payroll
  alone already fails there (strip home/Kpis.tsx). HR needs a pass on
  that tree: new modules that read people, leave or hiring are not in
  this file yet.
- Backend: packages/api HR routes, contract and engine stay.

## Status at edd6964d (waves 7+8): NOT finished

- hr.json applies with notes only (no hard errors), but it was written
  for the pre-wave-7 module set. A Finance-only copy still has about
  285 type errors from the new HR-style modules.
- Not yet covered (still need deletes plus caller edits): postings,
  hirecost, review360, talentx, pension, staffing, partleave, resume,
  dayrules, labourrules, peopleterms, airticket, meetings, ux/people,
  engage, learning, suspension, tempstaff, entities, mailmerge,
  parttime, compoff, calsync, schedule, residency, exppolicy,
  taxreturns, wfhagent, workflow, intranet, desk idea modules.
- Small helpers must stay (used by finance): pro/money, pro/words,
  okr/dates, okr/fmt. Callers needing edits: demo/state.tsx,
  nav/registry.ts, home/board/tiles.ts, people/Profile.tsx,
  shell/records.ts, reports/screens/Headcount.tsx, desk/week.
- Not run: typecheck, unit, lines:test, shard verify on the result.
