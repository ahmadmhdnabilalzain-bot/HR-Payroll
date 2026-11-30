# Removal kit: the HR group (scripts/removal/hr.json)

Run on a COPY: `node scripts/remove-module.mjs hr --root <copy>`.
`needs: []`, but Payroll has `needs: ["hr"]`, so removing HR also
removes Payroll (the closure runs HR first, then Payroll). Target: a
client who bought Finance only. Checked on a fresh copy of edd6964d
(waves 7 and 8, HR and Payroll applied together).

## Decision
HR cannot go whole. The people master is the platform's staff base:
sign-in and seats, Home per role, the approval chain (maker and
checker are people), the org chart, Setup, messages, tasks, the audit
trail and every "who" in Finance read `data.people`. Cutting it means
rebuilding the shell. So the kit removes every HR module that goes
cleanly and keeps the people base with an empty set of HR pages around
it. A module whose callers are platform files stays when an edit
cannot cut the caller cleanly (see KEEP below).

## What goes
- People sub-modules: appraisal, esign, exit, expiry, growth, hiring,
  more, moves, papers, referrals, requests, safety, talent, verify.
- Modules: absence, clock, emirati, fleet, hirepol, hrflags, it,
  labour, okr, pro, recruiting, resign, shifts, timeoff, warnings.
- Wave 7 and 8 HR modules: airticket, assist (rules over leave and
  payslips, and the receipt scanner with it), benchmarks, calsync,
  compoff, dayrules, engage, hirecost, intranet, labourrules,
  learning, mailmerge, parttime, partleave, pension (and the two
  pension reports), peopleterms, postings, resume, review360,
  staffing, suspension, talentx, tempstaff, wfhagent, ux/people (the
  onion, recognition wall, delegate board), the leave picker in
  ux/flow, and the desk ideas hiroi, ipleak, midday, policygap.
- Their state slices, audit cases, nav area files, i18n files, e2e
  specs, leak route files and unit tests (the engine prunes more).
- Edits (data) cut every caller: Home boards and tiles, Company
  status rows, Me pages, search records, palette actions, People
  profile and record, Reports (headcount joiners, pension), docread,
  item resolvers, seat area lists, the MCP report catalogue, shard
  lists, and the test lists that name removed modules.

## What stays, and why (KEEP)
- `people`, `people-files`, `people-team`, `me`: see Decision.
- `time` shell + `ops`: `#/time-off` serves tasks and team today.
- `tasks`, `asks`, `docs`, `docread`, `messages`, `welcome`, `desk`
  (non-HR ideas), `reports*`, `intel`, `ux/shell`, `ux/flow`.
- `meetings`: Home, the shell actions, desk week and focus and the
  1-on-1 page all call it; its leave and roster inputs are cut.
- `entities`, `taxreturns`, `exppolicy`, `workflow`, `schedule`:
  finance or platform in use (group view, tax flags, expense limits,
  approvals, scheduled reports).
- `residency`, `security-review`: security records, not HR.
- Helpers: `okr/dates.ts` and `okr/fmt.ts` (ledger, monitor and
  accountant call them), `people/hiring/hiring.module.css` and
  `timeoff/timeoff.module.css` (residency and meetings use them).
- Seats: all grants stay, so seat holders and the seat tests hold;
  pro_coordinator, office_admin, compliance_officer, fleet_manager,
  recruiter and branch_manager lose only the removed area ids.
- Data: demo-data, engine, contract, api keep leave, time, hiring as
  inert data (as Payroll does). Migrations stay.

## Smallest master refactors that would let more go later
1. Give `people` a person overlay seam, so joiners, moves and detail
   changes stop living in `DemoState` slices.
2. Make approval kinds a registry, not a switch in `approvals.ts`.
3. Give `meetings` a port for leave and rosters, then it can go.
4. Move shared css (`requests`, `hiring`, `timeoff`) into `ui/`.

## How an edit works here
Where a file was also cut by Payroll, HR writes the final text and
Payroll's later lines find nothing (a note, not an error). Some older
HR edits find nothing now (a note); they are dead and harmless.
`kernel-registry.test.ts` filters today's lists with an `HR_GONE` set.

## Checked on a fresh copy (edd6964d)
- `pnpm lines`: ok. `pnpm -r typecheck`: clean (web src and tests).
- Unit: 3562 pass. Fails are only the baseline ones (i18n
  ar-files-flagged, ui-conformance x3) and leak-routes (regen below).
  Finance trial balance tests pass.
- `pnpm lines:test`: only the three baseline failures (pg list,
  tenant-words, ci-coverage).
- `pnpm e2e:shard verify`: only the waiting-count, devices and
  session-reminder duplicates.

## Post-steps and not done
- After the kit run once: `LEAK_ROUTES_WRITE=1 npx vitest run
  tests/unit/leak-routes.test.ts` (rewrites e2e/leak-routes.d; the
  test then passes). The files cannot be encoded as edits.
- `e2e/golden/*.golden.txt`: needs `GOLDEN_WRITE=1` in a browser run.
- Playwright was not run: spec edits are unverified in a browser.
- Stale dead links: Home still links "My schedule" (me/schedule).
- Backend: packages/api HR routes, contract and engine stay.
