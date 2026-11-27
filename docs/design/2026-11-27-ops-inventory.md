# Ops inventory: what the founder asked for, what exists, what is missing

Read-only code reading of branch `claude/quirky-wozniak-b7xkvr` at 4df6771.
Paths are under `apps/web/src` unless they start with `packages/`.
No browser was run. "Exists" means a live nav area plus a view in the code.

## 1. The HR Home today (what the owner sees)

`home/Home.tsx`. For `hr` and `gm` (both fall through to the same page),
top to bottom:

| Section | Component | What drives it |
|---|---|---|
| Pay run hero | `home/PayRunHero.tsx`, `StatusLead`, `StepTracker` | `figures()` (demo/figures.ts), `runPhase`, `approvalBlockedBy` in demo/derive.ts |
| People strip, 4 cards | `home/PeopleStrip.tsx` | Nationals: `data.papers.nationalities()`. Leave this week: `requestRows`/`offOn` (demo/time-off.ts). Expiring: `data.documents()` within 30 days. Waiting: `waitingList()` (demo/approvals.ts) |
| Issue list "blockers" (the "one big bank issue") | `home/IssueList.tsx`, `IssueRow.tsx` | `openIssues(data,state)`; at most 3 shown; these are pay-file blockers (IBAN etc.) |
| Approvals | `home/Approvals.tsx` | `approvalsShown()`. Kinds: leave, expense, pay-run, overtime only (`ApprovalKind`, demo/data/types.ts:92) |
| Make-up (Oct vs Sep) | `home/MakeUp.tsx` | `data.headline()`, `useRunDetail` |
| Setup to confirm | `home/Setup.tsx` | `confirmations(data)` |
| Documents expiring (60 days) | `home/Expiries.tsx` | `data.documents()`, `daysLeft <= 60` |
| Tasks and notices | `home/inbox/Inbox.tsx` | `inboxTasks()`/notes in `home/inbox/model.ts` over data `HomeTask` (packages/demo-data/src/wp10.ts:74, has `dueOn`, `urgency`, `assigneeId`) |
| Departments cost/headcount | `home/Departments.tsx` | `data.departments()` |
| NetTrend (phone only) | `home/NetTrend.tsx` | pay history |

Other roles: `EmployeeHome`, `ManagerHome` (leave waiting + `TeamToday`
attendance of own reports), `ItHome`.

Why the owner sees "one big bank issue": the page is a pay-run page. The
hero and the issue list take the top two thirds. There is no row for
staff KPIs, rosters, attendance today, insurance, government letters,
staff requests or a "what each person is doing" view. `PeopleStrip` has
only four fixed cards and none is attendance, staff requests, letters or
insurance. The audience is "can October be paid", not "how is the
company running".

## 2. Navigation facts that explain "I could not find it"

- Bar per role (`nav/registry.ts` BAR): HR and GM get Home, People, Time,
  Pay, Reports, Setup. Manager and employee get Home, Pay, Time,
  Requests, Me.
- Panels are groups (`nav/groups.ts`); the page shows a group's first
  area and the other areas are tabs (`shell/GroupTabs.tsx`). So
  "Insurance" is a small tab inside the "Papers and safety" group, behind
  People, behind a sheet.
- Short labels (`nav/short.ts`): "Checks", "Pension", "Departments" for
  `people.performance`, "To decide" for overtime, "Punches", "Late and
  absent". None says roster, KPI, schedule or government letter.
- Phone (`shell/TopBar.tsx` `PhoneTabs`): only the first four words show
  (HR: Home, People, Time, Pay). Reports and Setup are behind More
  (`#/s`). Role menu holds notifications, hide amounts, theme on phone.
- Arabic labels repeat English for most People areas (people-team.ts).
- Search palette (`shell/CommandPalette.tsx`) lists live areas the role
  may open, with keywords. It is the only fast path, and keywords such as
  "roster", "kpi" exist but nothing on Home points at search.

## 3. Item by item

| # | Ask | Exists? | Where | Linked to approvals / audit / tasks / notifications | Who opens | Gap |
|---|---|---|---|---|---|---|
| 1 | Staff KPIs | Partly | `people.goals` `#/people/growth/goals` (`people/growth/Goals.tsx`, `data.team.goals()`); `people.performance` `#/people/growth/performance` (dept ratings); `people.appraisals`; `reports.dashboard-hr`; employee `me.kpis` (`home/extra/MyKpis.tsx`); manager `me.team-reviews`; KPI definitions `setup.kpis` (`setup/structure/Kpis.tsx`) | Appraisals have steps; no tasks, no notices, no Home tile | hr, gm (goals); employee/manager see own | Not on Home. Label "Departments" hides performance. No per-person KPI scorecard on the profile. No company-wide "red goals" tile |
| 2 | Staff schedules / rosters | Yes | `time.roster` `#/time-off/roster` (`time/Roster.tsx`, area CA); `time.plan` (drafts, publish, checks); `time.against` (attendance vs shifts); `time.cover` | Planning has publish and checks; not in tasks or notices; count `draftWeeks` only | hr, gm, manager (TEAM); employee sees `me.calendar` | Not on Home. Nested under Time > Rosters. GM has no "today across everyone" |
| 3 | Attendance | Yes | `time.today` `#/time-off/attendance` (`time/Today.tsx`, count `attendanceLook`); `time.register`; `time.punches`; `time.corrections`; `time.wfh`; `time.kiosk`; `time.phone`; `time.my-card` | Corrections are FA forms; counts feed the Time panel; no Home tile | WATCH = hr, gm, manager, it | Manager Home has `TeamToday`; HR/GM Home has nothing. A present/late/absent tile is the obvious add |
| 4 | Visa expiry | Yes | `people.visas` `#/people/papers/visas` (`people/papers/Visas.tsx`, cases with stages); `people.expiring` -> `#/reports/documents` (`reports.documents`); `people.doc-expiry` `#/people/verify/expiry`; Home `Expiries` and strip card | Tasks of kind "document" exist (`inboxTasks`); visa stage steps use the papers slice | hr, gm | Strip card and Expiries merge all document kinds, so visa is not a number of its own. No separate visa vs labour card split on Home |
| 5 | Labour card expiry | Partly | Only as a document kind inside `data.documents()` (kind text) and `setup.documents` reminder windows | Same as 4 | hr, gm | No labour-card-specific screen or count; confirm the document kinds in the data before promising it |
| 6 | Expired insurance | Partly | `people.insurance` `#/people/safety/insurance` (`people/safety/Insurance.tsx`; `InsuranceCoverRow` has `renewalOn`, `endsOn`, status covered / card-pending / ended) | No tasks, no Home tile, not in the expiring list | hr, gm | Insurance renewal dates are not in `data.documents()`, so the Home expiry card and `reports.documents` never show an expired policy. Needs merging in |
| 7 | Government letters | No (visas and cases only) | Closest: `people.visas` ("Visas and government cases"); `people.letters` is employee letters; `people.letter-codes`/`letter-check` verify issued letters | - | - | No inbound government letter register (fines, notices, MOHRE and similar), owner, due date, reply. Not in search keywords either |
| 8 | Staff requests | Yes | `people.staff-requests` `#/people/papers/requests` (`people/papers/Requests.tsx`, `NewRequest` in demo/papers-state.ts); `people.profile-changes`; `people.helpdesk`; `people.travel`; `setup.access-requests`; employee `requests.asks` `#/me/hr-requests` | `paper-step` records who/role/date; letters and requests are not in `ApprovalKind`, so they do not appear in Home Approvals; leave and expense do | hr, gm | Home Approvals omits them. Count `changes` only on profile-changes. No single "everything waiting on HR" list |
| 9 | Role switch (log in as employee, request a role) | Yes, demo only | `shell/RoleMenu.tsx`; `useSwitchRole` in demo/actions.ts; `state.role` | Switch resets Home, falls back to Home if route is not allowed (`mayOpen`) | Anyone | See section 4. No "request a role" workflow. Access requests exist (`requests.access`, `setup.access-requests`) but are not wired to the menu |
| 10 | Org chart and who reports to whom | Yes | `people.org` `#/people/team/org` (`people/team/OrgChart.tsx`, `data.team.chart()`, outline with search, keyboard) | None | hr, gm | Reporting line is derived: `approverIn()` in demo/data/people.ts picks the most senior grade in the same department, not an explicit manager field. Profile does not state "reports to". The list does not show it |
| 11 | Company guidelines | Partly | `people.policies` `#/people/safety/policies` (`people/safety/Policies.tsx`, versions and who has read; e-sign link); employee `me.policies` "Policy answers" (`me/policies`, asks a question, answers quoted) | Acknowledgement is tracked in the safety slice; no task or notice | hr, gm (register); all roles (answers) | Employee has no plain "read the guidelines" list, only a Q and A. Not on Home |
| 12 | Grades next to names ("5C") | No | Grade is a number 1 to 10 (`packages/demo-data/src/roster-data.ts` `GRADE_BASIC`; `BASIC_STEP` 250 AED, 0 to 8 steps); `gradeBands` in packages/demo-data/src/wpd-structure.ts; shown only on the profile (`people/Profile.tsx` line ~229), the Jobs and grades setup list (`setup/structure/Jobs.tsx`) and hiring budget (`stepText`) | - | hr, gm | No letter step (the "C" in 5C) in the data model, no grade chip in the people list, org chart, picker or avatar rows. Needs a defined step-to-letter rule (0 to 8 steps -> A to I?) and one `GradeChip` component |
| 13 | Letters: employee must not choose the signer | Gap | `people.letters` (`people/papers/Letters.tsx`), employee `requests.asks` (`me/MyAsks.tsx`), model `people/papers/model.ts` `letterRows` | Letter steps via `paper-step`; no audit entry; not in tasks/inbox | See 5 below | Both forms pass `checkerId: gm`, so the signer is hardcoded to the GM, never chosen by the employee. The real gap: one signer for every kind, no chain, no per-letter rule |
| 14 | Defined signers per letter type (HR then GM) | No | `setup.letters` (`setup/structure/Letters.tsx`) is a read-only list with `signedBy` text; `setup.sign-off` (`setup/structure/SignOff.tsx`) is read-only, covers pay requests with steps and thresholds, not letters | - | hr, gm | No data field `signers: Role[]` per `LetterKind`; the `Approval` type has one `checkerId` only. Two-step needs a chain |
| 15 | Templates: bank letter, visa/embassy letter, employment proof; employee picks only purpose or embassy from drop-downs | Partly | `LetterKind` is only salary-certificate, noc, experience (`demo/data/papers-types.ts:10`). Preview in setup uses a drop-down of purposes ("a bank account", "a rental contract", "a visa application", "a loan application") and a free-text embassy | - | - | Purpose and addressee are free text in both request forms. Need: kinds bank-letter, embassy-letter, employment-proof; option lists (purposes, bank names, embassies) held in Setup |
| 16 | In-app chat between staff | No | Nothing. `setup.teams` is an ERP "Teams messages" connection; `people.helpdesk` and `Thread.tsx` are request threads with HR | - | - | Whole feature missing |
| 17 | GM: what everyone is doing today, tasks and deadlines | No | Pieces: `TeamToday` (home/inbox/TeamToday.tsx, own reports only), `time.today`, `HomeTask` data with `assigneeId`, `dueOn`, `urgency`; `TaskList` shows only the viewer's own tasks | Tasks have a done action `task-done` | gm | No view of other people's tasks, no per-person "today" row joining attendance + roster shift + open tasks + due dates |

## 4. Role switch (a)

- Control: `shell/RoleMenu.tsx`, top-right avatar button, label "Viewing
  as" plus the role name. `ROLES = [hr, gm, it, manager, employee]`.
- Any visitor can become any role; there is no login, no password, no
  role request. `switchRole(r)` dispatches `{type:"role", role}`, and
  fades. If the current route is not allowed for the new role it moves to
  Home (`mayOpen`, nav/registry.ts).
- Identities (demo/data/people.ts `adaptPeople` personas):
  - hr: the pay-run maker (`workplace.ts` `emp-028`, an HR person in the
    seed; seeded HR staff are Fatima Al Ketbi, HR manager, and Grace
    Wanjiru, HR officer)
  - gm: `emp-001`, Khalid Al Nuaimi, General manager
  - it: Vikram Rao, IT manager
  - employee: Jose Reyes, payments officer, grade 3 (the one with the
    overtime case)
  - manager: `approverIn(Jose)` = senior grade, same department: Arjun
    Menon, operations manager
- Presentation today: the role word plus the person's name as a subtitle
  inside the menu. On desktop the avatar chip looks like an account menu,
  so it reads as "my account", not "switch demo identity".
- Suggested: label the chip "Viewing as <name>, <role>", add a "Demo:
  switch person" heading, keep the five personas, and add a visible
  banner when not HR. For a real login later, replace with a profile menu
  plus a "Request a role" item that raises an access request into
  `setup.access-requests` (exists) with the GM/HR step defined.

## 5. Request and approval machinery (b)

- Store: one reducer in `demo/state.tsx` composes slices:
  requests (`requests-state.ts`), papers (`papers-state.ts`), leave
  (`leave-state.ts`), time (`time-state.ts`), esign (`esign-state.ts`),
  moves, hiring, files, safety, verify, planning, bonus, commission and
  more. `state.decided` and `time-decide` hold decisions.
- Approvals: `demo/approvals.ts`. One source: `approvalItems` = package
  approvals + demo requests + crew overtime. `mayDecide` = viewer is
  `checkerId` and not `makerId`. `ApprovalKind` is leave, expense,
  pay-run, overtime. Letters, staff requests, document steps are NOT
  approval items.
- Papers slice: `PaperStep` {status, by, role, on}. `request-new`,
  `letter-new`, `paper-step`, `paper-undo`. Letters: `NewLetter.checkerId`
  is set by the form (`gm` from `personas().gmId`) in
  `people/papers/Letters.tsx` and `me/MyAsks.tsx`; `letterRows` in
  `people/papers/model.ts` makes `signerId` = `checkerId` for new
  letters and `gm` for seeded ones. So signer is chosen in code, one per
  letter, never by the employee, and there is no chain.
- Who signs: only the GM, via `people/esign/Sign.tsx`, which dispatches
  `paper-step` (line ~330). Esign log (`esign-state.ts`) is append-only
  and records name, title, role, date.
- Tasks / notices (inbox): `home/inbox/model.ts` merges data tasks and
  notices with `task-done`/read state; links come from `areasFor`, so a
  task opens a screen only when the role can reach it. Not fed by letters.
- Audit: `demo/audit-state.ts` adds entries for actions that call it;
  letters and requests do not.
- Reporting lines: derived by `approverIn()`; the real API has
  `lineManagerUserId` (`packages/api/src/approvals/resolve.ts`), so
  production already has the concept.

## 6. Other existing assets (c)

- Org chart: `people.org`, `data.team.chart()` (team-types.ts).
- Grades: `GRADE_BASIC`, `GRADE_TRANSPORT`, `BASIC_STEP`, `gradeBands`
  (`setup.jobs`), hiring bands (`demo/data/hiring-types.ts band()`).
- Time: `time/` Today, Register, Punches, Roster, Against, Overtime,
  Balances; more/ and finish/ subfolders for corrections, wfh, kiosk,
  phone, cover, comp-off, grants, liability, encash.
- Documents: `data.documents()` -> `DocumentExpiry` (daysLeft,
  expiresOn); `reports.documents`; `people.expiring` is just a link to it.
- Insurance: `people/safety/Insurance.tsx`; ILOE, incidents, policies.
- KPI, goals, performance: `people/growth/*`, `setup/structure/Kpis.tsx`,
  `me.kpis`, `reports.dashboard-hr`, `reports.dashboard-exec` (gm only).
- Letters: `people/papers/Letters.tsx`, `setup/structure/Letters.tsx`,
  `people.letter-codes`, `people.letter-check`.

## 7. Ten most important gaps, ranked

1. HR/GM Home is a pay-run page. Add an "operations today" row: present,
   late, absent; shift cover gaps; expiries by type; staff requests
   waiting; letters to sign; KPIs at risk. This answers the founder's
   first complaint.
2. Letters have no defined signer chain. Add `signers` per letter kind
   (HR manager then GM), stored in Setup, and make `letter-new` take no
   signer from the form.
3. Letters and staff requests are not approval items, tasks or audit
   entries. Extend `ApprovalKind`, feed the Home Approvals list, the
   inbox and the audit trail.
4. Letter templates and drop-downs: add bank letter, embassy/visa letter
   and employment proof; employee chooses purpose and embassy from
   admin-managed lists, not free text.
5. GM "what everyone is doing today": one per-person row joining
   attendance, roster shift, open tasks and due dates (`TaskList` today
   shows only the viewer's tasks).
6. Grade with step ("5C") next to every name: define the letter rule and
   add a grade chip to people list, org chart, picker and profile.
7. Insurance and labour card expiry missing from the expiry feeds:
   merge insurance `renewalOn` and labour card into `data.documents()`
   (or a joined selector) so Home, reports and search all agree.
8. Government letters register does not exist (inbound notices, fines,
   MOHRE-type letters: owner, due date, reply, status).
9. In-app chat does not exist.
10. Reporting line is derived, not stored or shown; org chart exists but
    profile and lists never say "reports to". Also role switch presents
    as an account menu: rename and add a "request a role" path.

Lower: KPI scorecard per person on the profile; employee guidelines list
(not only Q and A); phone shows only four tabs so People/Time are the
only deep paths to these areas.
