STATUS: DONE

# Visual v2 design audit: screens outside the fourteen sessions' folders

Branch `claude/design-audit` from `a8cfc09f` (claude/join-final). Auditor only: no product code changed. Method, classification rules and limits are in the last two sections.

## Counts

- Routed screens (rows in `docs/verification/ui-conformance.latest.json`): **612**
- NEW: **4**  |  MIXED: **247**  |  OLD: **361**
- OLD or MIXED: **608**. Inside the fourteen sessions' folders: **49** (OLD 49, MIXED 0). Outside them: **559** (OLD 312, MIXED 247).
- Screenshots taken: **60** files at 1440 x 900 under `docs/verification/design-audit/shots/`, covering 186 of the 559 outside screens (one shot per component file, cap 60 screens). The other outside screens are classified from source only.

## Outside the fourteen folders, grouped by module folder

Each group is one restyle assignment. `Page` is the route address, `Component` the file that renders it, `Shot` the screenshot of that component (or the shot of the same component file).

### people  (69 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/people/emp-001/payslip` | `people/Payslip.tsx` | MIXED | kit: Card; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people` | `people/People.tsx` | MIXED | kit: Avatar, Card, IconChip; old card CSS in 17 file(s) | not shot (cap of 60) |
| `#/people/emp-001` | `people/People.tsx` | MIXED | kit: Avatar, Card, IconChip; old card CSS in 17 file(s) | not shot (cap of 60) |
| `#/me/appraisal` | `people/appraisal/MyAppraisal.tsx` | MIXED | kit: Card, SectionHeader; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/appraisal/apr-cyc-2026-q4-emp-007` | `people/appraisal/appraisal.module.css` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |
| `#/people/esign/link` | `people/esign/Esign.tsx` | MIXED | kit: Card; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/esign/links` | `people/esign/Esign.tsx` | MIXED | kit: Card; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/esign/profiles` | `people/esign/Esign.tsx` | MIXED | kit: Card; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/me/sign` | `people/esign/Sign.tsx` | MIXED | kit: Card; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/exit` | `people/exit/Exit.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/files/documents` | `people/files/Files.tsx` | MIXED | kit: Card; old card CSS in 3 file(s) | not shot (cap of 60) |
| `#/people/files/signatures` | `people/files/Files.tsx` | MIXED | kit: Card; old card CSS in 3 file(s) | not shot (cap of 60) |
| `#/people/growth/appraisals` | `people/growth/Growth.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 3 file(s) | not shot (cap of 60) |
| `#/people/growth/appraisals/cyc-2026-q4/calibration` | `people/growth/Growth.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 3 file(s) | not shot (cap of 60) |
| `#/people/growth/appraisals/cyc-2026-q4/nine-box` | `people/growth/Growth.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 3 file(s) | not shot (cap of 60) |
| `#/people/growth/appraisals/cyc-2026-q4/outcomes` | `people/growth/Growth.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 3 file(s) | not shot (cap of 60) |
| `#/people/growth/appraisals/cyc-2026-q4/overview` | `people/growth/Growth.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 3 file(s) | not shot (cap of 60) |
| `#/people/growth/appraisals/cyc-2026-q4/reports` | `people/growth/Growth.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 3 file(s) | not shot (cap of 60) |
| `#/people/growth/goals` | `people/growth/Growth.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 3 file(s) | not shot (cap of 60) |
| `#/people/growth/performance` | `people/growth/Growth.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 3 file(s) | not shot (cap of 60) |
| `#/people/growth/probation` | `people/growth/Growth.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 3 file(s) | not shot (cap of 60) |
| `#/people/hiring/budget` | `people/hiring/Hiring.tsx` | MIXED | kit: Card, StatTile, StatusChip; old card CSS in 3 file(s) | not shot (cap of 60) |
| `#/people/hiring/requests` | `people/hiring/Hiring.tsx` | MIXED | kit: Card, StatTile, StatusChip; old card CSS in 3 file(s) | not shot (cap of 60) |
| `#/people/more/cover` | `people/more/More.tsx` | MIXED | kit: Card; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/more/new` | `people/more/More.tsx` | MIXED | kit: Card; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/moves/board` | `people/moves/Moves.tsx` | MIXED | kit: Card, StatTile, StatusChip; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/moves/end` | `people/moves/Moves.tsx` | MIXED | kit: Card, StatTile, StatusChip; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/moves/joiners` | `people/moves/Moves.tsx` | MIXED | kit: Card, StatTile, StatusChip; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/moves/leavers` | `people/moves/Moves.tsx` | MIXED | kit: Card, StatTile, StatusChip; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/moves/offers` | `people/moves/Moves.tsx` | MIXED | kit: Card, StatTile, StatusChip; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/moves/referrals` | `people/moves/Moves.tsx` | MIXED | kit: Card, StatTile, StatusChip; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/moves/requisitions` | `people/moves/Moves.tsx` | MIXED | kit: Card, StatTile, StatusChip; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/moves/transfers` | `people/moves/Moves.tsx` | MIXED | kit: Card, StatTile, StatusChip; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/moves/vacancies` | `people/moves/Moves.tsx` | MIXED | kit: Card, StatTile, StatusChip; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/papers/calendar` | `people/papers/Papers.tsx` | MIXED | kit: Card, IconChip; old card CSS in 4 file(s) | shots/01-people-papers-calendar.jpg |
| `#/people/papers/compliance` | `people/papers/Papers.tsx` | MIXED | kit: Card, IconChip; old card CSS in 4 file(s) | shots/01-people-papers-calendar.jpg |
| `#/people/papers/emiratisation` | `people/papers/Papers.tsx` | MIXED | kit: Card, IconChip; old card CSS in 4 file(s) | shots/01-people-papers-calendar.jpg |
| `#/people/papers/expiring` | `people/papers/Papers.tsx` | MIXED | kit: Card, IconChip; old card CSS in 4 file(s) | shots/01-people-papers-calendar.jpg |
| `#/people/papers/gov-letters` | `people/papers/Papers.tsx` | MIXED | kit: Card, IconChip; old card CSS in 4 file(s) | shots/01-people-papers-calendar.jpg |
| `#/people/papers/letters` | `people/papers/Papers.tsx` | MIXED | kit: Card, IconChip; old card CSS in 4 file(s) | shots/01-people-papers-calendar.jpg |
| `#/people/papers/pension` | `people/papers/Papers.tsx` | MIXED | kit: Card, IconChip; old card CSS in 4 file(s) | shots/01-people-papers-calendar.jpg |
| `#/people/papers/pro` | `people/papers/Papers.tsx` | MIXED | kit: Card, IconChip; old card CSS in 4 file(s) | shots/01-people-papers-calendar.jpg |
| `#/people/papers/requests` | `people/papers/Papers.tsx` | MIXED | kit: Card, IconChip; old card CSS in 4 file(s) | shots/01-people-papers-calendar.jpg |
| `#/people/papers/visas` | `people/papers/Papers.tsx` | MIXED | kit: Card, IconChip; old card CSS in 4 file(s) | shots/01-people-papers-calendar.jpg |
| `#/people/papers/waiting` | `people/papers/Papers.tsx` | MIXED | kit: Card, IconChip; old card CSS in 4 file(s) | shots/01-people-papers-calendar.jpg |
| `#/people/papers/warnings` | `people/papers/Papers.tsx` | MIXED | kit: Card, IconChip; old card CSS in 4 file(s) | shots/01-people-papers-calendar.jpg |
| `#/people/requests/access` | `people/requests/Requests.tsx` | MIXED | kit: Card, SectionHeader; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/requests/changes` | `people/requests/Requests.tsx` | MIXED | kit: Card, SectionHeader; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/requests/helpdesk` | `people/requests/Requests.tsx` | MIXED | kit: Card, SectionHeader; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/requests/splits` | `people/requests/Requests.tsx` | MIXED | kit: Card, SectionHeader; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/requests/travel` | `people/requests/Requests.tsx` | MIXED | kit: Card, SectionHeader; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/safety/iloe` | `people/safety/Safety.tsx` | MIXED | kit: Avatar, Card, StatusChip; old card CSS in 3 file(s) | not shot (cap of 60) |
| `#/people/safety/incidents` | `people/safety/Safety.tsx` | MIXED | kit: Avatar, Card, StatusChip; old card CSS in 3 file(s) | not shot (cap of 60) |
| `#/people/safety/insurance` | `people/safety/Safety.tsx` | MIXED | kit: Avatar, Card, StatusChip; old card CSS in 3 file(s) | not shot (cap of 60) |
| `#/people/safety/policies` | `people/safety/Safety.tsx` | MIXED | kit: Avatar, Card, StatusChip; old card CSS in 3 file(s) | not shot (cap of 60) |
| `#/people/talent/skills` | `people/talent/Talent.tsx` | MIXED | kit: Avatar, Card, StatTile; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/talent/surveys` | `people/talent/Talent.tsx` | MIXED | kit: Avatar, Card, StatTile; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/talent/training` | `people/talent/Talent.tsx` | MIXED | kit: Avatar, Card, StatTile; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/team/cost-centres` | `people/team/Team.tsx` | MIXED | kit: Avatar, Card; old card CSS in 4 file(s) | not shot (cap of 60) |
| `#/people/team/grades` | `people/team/Team.tsx` | MIXED | kit: Avatar, Card; old card CSS in 4 file(s) | not shot (cap of 60) |
| `#/people/team/org` | `people/team/Team.tsx` | MIXED | kit: Avatar, Card; old card CSS in 4 file(s) | not shot (cap of 60) |
| `#/people/team/org/emp-017` | `people/team/Team.tsx` | MIXED | kit: Avatar, Card; old card CSS in 4 file(s) | not shot (cap of 60) |
| `#/people/team/overview` | `people/team/Team.tsx` | MIXED | kit: Avatar, Card; old card CSS in 4 file(s) | not shot (cap of 60) |
| `#/people/team/positions` | `people/team/Team.tsx` | MIXED | kit: Avatar, Card; old card CSS in 4 file(s) | not shot (cap of 60) |
| `#/people/team/sites` | `people/team/Team.tsx` | MIXED | kit: Avatar, Card; old card CSS in 4 file(s) | not shot (cap of 60) |
| `#/people/verify/check` | `people/verify/Verify.tsx` | MIXED | kit: Card; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/verify/expiry` | `people/verify/Verify.tsx` | MIXED | kit: Card; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/verify/intake` | `people/verify/Verify.tsx` | MIXED | kit: Card; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/people/verify/letters` | `people/verify/Verify.tsx` | MIXED | kit: Card; old card CSS in 2 file(s) | not shot (cap of 60) |

### intel  (46 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/intel/culture-settings` | `intel/IntelRouter.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 4 file(s) | shots/02-intel-culture-settings.jpg |
| `#/intel/emirati-records` | `intel/IntelRouter.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 4 file(s) | shots/02-intel-culture-settings.jpg |
| `#/intel/esg` | `intel/IntelRouter.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 4 file(s) | shots/02-intel-culture-settings.jpg |
| `#/intel/governance-settings` | `intel/IntelRouter.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 4 file(s) | shots/02-intel-culture-settings.jpg |
| `#/intel/law` | `intel/IntelRouter.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 4 file(s) | shots/02-intel-culture-settings.jpg |
| `#/intel/merge-shared` | `intel/IntelRouter.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 4 file(s) | shots/02-intel-culture-settings.jpg |
| `#/intel/ops-settings` | `intel/IntelRouter.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 4 file(s) | shots/02-intel-culture-settings.jpg |
| `#/intel/ppe` | `intel/IntelRouter.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 4 file(s) | shots/02-intel-culture-settings.jpg |
| `#/intel/role-creep` | `intel/IntelRouter.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 4 file(s) | shots/02-intel-culture-settings.jpg |
| `#/intel/binder` | `intel/governance/BinderPage.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/fraud` | `intel/governance/FraudPage.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/latency` | `intel/governance/LatencyPage.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/routing` | `intel/governance/RoutingPage.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/settings` | `intel/governance/SettingsPage.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/step-up` | `intel/governance/StepUpPage.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/bus-factor` | `intel/ops/BusFactorPage.tsx` | MIXED | kit: Card, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/clash` | `intel/ops/ClashPage.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/contractors` | `intel/ops/ContractorsPage.tsx` | MIXED | kit: Card, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/housing` | `intel/ops/HousingPage.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/one-on-one` | `intel/ops/OneOnOnePage.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/roll-call` | `intel/ops/RollCallPage.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/skills` | `intel/ops/SkillsPage.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/ramp` | `intel/ops/ramp.ts` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |
| `#/intel-pay/dependants` | `intel/pay/IntelPayView.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel-pay/holdback` | `intel/pay/IntelPayView.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel-pay/lattice` | `intel/pay/IntelPayView.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel-pay/liability` | `intel/pay/IntelPayView.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel-pay/recurring` | `intel/pay/IntelPayView.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel-pay/slider` | `intel/pay/IntelPayView.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel-pay/travel` | `intel/pay/IntelPayView.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel-pay/wps` | `intel/pay/IntelPayView.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel-pay/settings` | `intel/pay/settings.ts` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |
| `#/intel/alumni` | `intel/people/Alumni.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/concerns` | `intel/people/Concerns.tsx` | MIXED | kit: Card, StatTile, StatusChip; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/decisions` | `intel/people/Decisions.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/exit` | `intel/people/Exit.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/knowledge` | `intel/people/Knowledge.tsx` | MIXED | kit: Card, StatTile, StatusChip; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/pulse` | `intel/people/Pulse.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/report` | `intel/people/Report.tsx` | MIXED | kit: StatTile, StatusChip; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/retention` | `intel/people/Retention.tsx` | MIXED | kit: Avatar, Card, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/room` | `intel/people/Room.tsx` | MIXED | kit: StatTile, StatusChip; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/survey` | `intel/people/Survey.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/emiratisation` | `intel/workforce/Emiratisation.tsx` | MIXED | kit: StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/merge` | `intel/workforce/OrgMerge.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/equity` | `intel/workforce/PayEquity.tsx` | MIXED | kit: StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intel/whatif` | `intel/workforce/WhatIf.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 1 file(s) | not shot (cap of 60) |

### setup  (44 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/setup/erp/erp` | `setup/Setup.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 11 file(s) | not shot (cap of 60) |
| `#/setup/erp/gl` | `setup/Setup.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 11 file(s) | not shot (cap of 60) |
| `#/setup/more/calendar` | `setup/Setup.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 11 file(s) | not shot (cap of 60) |
| `#/setup/more/email-in` | `setup/Setup.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 11 file(s) | not shot (cap of 60) |
| `#/setup/more/whatsapp` | `setup/Setup.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 11 file(s) | not shot (cap of 60) |
| `#/setup/pro` | `setup/Setup.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 11 file(s) | not shot (cap of 60) |
| `#/setup/request-templates` | `setup/Setup.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 11 file(s) | not shot (cap of 60) |
| `#/setup/rule-change` | `setup/Setup.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 11 file(s) | not shot (cap of 60) |
| `#/setup/access/review` | `setup/auditor/AuditorAccess.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: KeyValues, Loading, RecordTabs | not shot (cap of 60) |
| `#/setup/access/roles` | `setup/auditor/AuditorAccess.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: KeyValues, Loading, RecordTabs | not shot (cap of 60) |
| `#/setup/access/rules` | `setup/auditor/AuditorAccess.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: KeyValues, Loading, RecordTabs | not shot (cap of 60) |
| `#/setup/access/separation` | `setup/auditor/AuditorAccess.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: KeyValues, Loading, RecordTabs | not shot (cap of 60) |
| `#/setup/access/sign-in` | `setup/auditor/AuditorAccess.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: KeyValues, Loading, RecordTabs | not shot (cap of 60) |
| `#/setup/access/sso` | `setup/auditor/AuditorAccess.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: KeyValues, Loading, RecordTabs | not shot (cap of 60) |
| `#/setup/access/users` | `setup/auditor/AuditorAccess.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: KeyValues, Loading, RecordTabs | not shot (cap of 60) |
| `#/setup/access/who` | `setup/auditor/AuditorAccess.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: KeyValues, Loading, RecordTabs | not shot (cap of 60) |
| `#/setup/auditor` | `setup/auditor/AuditorAccess.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: KeyValues, Loading, RecordTabs | not shot (cap of 60) |
| `#/setup/migration/fields` | `setup/migration/SetupMigration.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead, ReportPage, SettingsPage | not shot (cap of 60) |
| `#/setup/migration/parallel` | `setup/migration/SetupMigration.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead, ReportPage, SettingsPage | not shot (cap of 60) |
| `#/setup/privacy/register` | `setup/privacy/SetupPrivacy.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/setup/privacy/requests` | `setup/privacy/SetupPrivacy.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/setup/privacy/run` | `setup/privacy/SetupPrivacy.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/setup/privacy/settings` | `setup/privacy/SetupPrivacy.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/setup/rules/calendar` | `setup/rules/SetupRules.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); old templates: Loading | not shot (cap of 60) |
| `#/setup/rules/company` | `setup/rules/SetupRules.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); old templates: Loading | not shot (cap of 60) |
| `#/setup/rules/deductions` | `setup/rules/SetupRules.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); old templates: Loading | not shot (cap of 60) |
| `#/setup/rules/end-of-service` | `setup/rules/SetupRules.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); old templates: Loading | not shot (cap of 60) |
| `#/setup/rules/holidays` | `setup/rules/SetupRules.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); old templates: Loading | not shot (cap of 60) |
| `#/setup/rules/hours` | `setup/rules/SetupRules.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); old templates: Loading | not shot (cap of 60) |
| `#/setup/rules/leave` | `setup/rules/SetupRules.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); old templates: Loading | not shot (cap of 60) |
| `#/setup/rules/packs` | `setup/rules/SetupRules.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); old templates: Loading | not shot (cap of 60) |
| `#/setup/rules/wps` | `setup/rules/SetupRules.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); old templates: Loading | not shot (cap of 60) |
| `#/setup/who-signs` | `setup/signing/WhoSigns.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: FilterList, PageFoot, PageHead | not shot (cap of 60) |
| `#/setup/structure/checklists` | `setup/structure/SetupStructure.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 1 file(s) | shots/03-setup-structure-checklists.jpg |
| `#/setup/structure/devices` | `setup/structure/SetupStructure.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 1 file(s) | shots/03-setup-structure-checklists.jpg |
| `#/setup/structure/documents` | `setup/structure/SetupStructure.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 1 file(s) | shots/03-setup-structure-checklists.jpg |
| `#/setup/structure/exemptions` | `setup/structure/SetupStructure.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 1 file(s) | shots/03-setup-structure-checklists.jpg |
| `#/setup/structure/grades` | `setup/structure/SetupStructure.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 1 file(s) | shots/03-setup-structure-checklists.jpg |
| `#/setup/structure/holidays` | `setup/structure/SetupStructure.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 1 file(s) | shots/03-setup-structure-checklists.jpg |
| `#/setup/structure/jobs` | `setup/structure/SetupStructure.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 1 file(s) | shots/03-setup-structure-checklists.jpg |
| `#/setup/structure/kpis` | `setup/structure/SetupStructure.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 1 file(s) | shots/03-setup-structure-checklists.jpg |
| `#/setup/structure/letters` | `setup/structure/SetupStructure.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 1 file(s) | shots/03-setup-structure-checklists.jpg |
| `#/setup/structure/sign-off` | `setup/structure/SetupStructure.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 1 file(s) | shots/03-setup-structure-checklists.jpg |
| `#/setup/wps-route` | `setup/wps-route/WpsRoute.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s); old templates: Empty, PageHeader | not shot (cap of 60) |

### reports  (41 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/reports` | `reports/Reports.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 10 file(s) | shots/04-reports.jpg |
| `#/reports/ask` | `reports/Reports.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 10 file(s) | shots/04-reports.jpg |
| `#/reports/board-pack` | `reports/Reports.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 10 file(s) | shots/04-reports.jpg |
| `#/reports/comp-plan` | `reports/Reports.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 10 file(s) | shots/04-reports.jpg |
| `#/reports/dashboard-exec` | `reports/Reports.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 10 file(s) | shots/04-reports.jpg |
| `#/reports/dashboard-hr` | `reports/Reports.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 10 file(s) | shots/04-reports.jpg |
| `#/reports/dews-statement` | `reports/Reports.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 10 file(s) | shots/04-reports.jpg |
| `#/reports/documents` | `reports/Reports.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 10 file(s) | shots/04-reports.jpg |
| `#/reports/employer-cost` | `reports/Reports.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 10 file(s) | shots/04-reports.jpg |
| `#/reports/error-remedies` | `reports/Reports.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 10 file(s) | shots/04-reports.jpg |
| `#/reports/gratuity-liability` | `reports/Reports.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 10 file(s) | shots/04-reports.jpg |
| `#/reports/gratuity-provision` | `reports/Reports.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 10 file(s) | shots/04-reports.jpg |
| `#/reports/it-dashboard` | `reports/Reports.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 10 file(s) | shots/04-reports.jpg |
| `#/reports/nationality` | `reports/Reports.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 10 file(s) | shots/04-reports.jpg |
| `#/reports/owner-brief` | `reports/Reports.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 10 file(s) | shots/04-reports.jpg |
| `#/reports/pension-contributions` | `reports/Reports.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 10 file(s) | shots/04-reports.jpg |
| `#/reports/safety-incidents` | `reports/Reports.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 10 file(s) | shots/04-reports.jpg |
| `#/reports/workforce-plan` | `reports/Reports.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 10 file(s) | shots/04-reports.jpg |
| `#/reports/analysis` | `reports/analysis/Analysis.tsx` | MIXED | kit: Card; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/reports/elements` | `reports/analysis/Elements.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); old templates: Crumb, ReportPage | not shot (cap of 60) |
| `#/reports/journal` | `reports/analysis/Journal.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); old templates: Crumb, ReportPage | not shot (cap of 60) |
| `#/reports/sign-offs` | `reports/analysis/SignOffs.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); old templates: ReportPage | not shot (cap of 60) |
| `#/reports/builder` | `reports/builder/Builder.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/reports/feed` | `reports/builder/Feed.tsx` | MIXED | kit: Card, SectionHeader; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/reports/statutory` | `reports/builder/Statutory.tsx` | MIXED | kit: Card, SectionHeader; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/reports/departments` | `reports/builder/datasets/departments.ts` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |
| `#/reports/anomalies` | `reports/checks/Anomalies.tsx` | MIXED | kit: Card; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/reports/summary` | `reports/dash/Summary.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1 | not shot (cap of 60) |
| `#/reports/inspection` | `reports/inspection/Inspection.tsx` | MIXED | kit: Card, SectionHeader; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/reports/inspection/room` | `reports/inspection/Inspection.tsx` | MIXED | kit: Card, SectionHeader; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/setup/data/import` | `reports/inspection/data.ts` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |
| `#/setup/data/location` | `reports/inspection/data.ts` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |
| `#/reports/loans` | `reports/more/LoansReport.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); old templates: Cell, ReportPage | not shot (cap of 60) |
| `#/reports/cost-budget` | `reports/planning/CostBudget.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s); old templates: Crumb, ReportPage | not shot (cap of 60) |
| `#/reports/forecast` | `reports/planning/Forecast.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s); old templates: Crumb, ReportPage | not shot (cap of 60) |
| `#/reports/files` | `reports/screens/Files.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Cell, Crumb, Empty | not shot (cap of 60) |
| `#/reports/headcount` | `reports/screens/Headcount.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); old templates: Cell, Crumb, ReportPage | not shot (cap of 60) |
| `#/reports/leave` | `reports/screens/Leave.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); old templates: Crumb, ReportPage | not shot (cap of 60) |
| `#/reports/overtime` | `reports/screens/Overtime.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); old templates: BarChart, Cell, Crumb | not shot (cap of 60) |
| `#/reports/trend` | `reports/screens/Trend.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/reports/variance` | `reports/screens/Variance.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s); old templates: Cell, Crumb, ReportPage | not shot (cap of 60) |

### desk  (27 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/desk/agency` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/asof` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/building` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/cashflow` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/concierge` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/courier` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/cover` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/ct-flags` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/dates` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/dup-work` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/equity` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/focus` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/fuel` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/hiroi` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/ip-leak` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/landing` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/midday` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/paste` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/policy-gap` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/quota` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/remit` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/residence` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/space` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/table` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/trees` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/vendors` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |
| `#/desk/week` | `desk/DeskRouter.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: HeaderState, Loading, PageHead | shots/05-desk-agency.jpg |

### time  (22 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/time-off/against` | `time/Against.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: ReportPage | not shot (cap of 60) |
| `#/time-off/balances` | `time/Balances.tsx` | MIXED | kit: Card; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/time-off/overtime` | `time/Overtime.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: FilterList, KeyValues, PageHead | not shot (cap of 60) |
| `#/time-off/overtime/crew` | `time/Overtime.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: FilterList, KeyValues, PageHead | not shot (cap of 60) |
| `#/time-off/punches` | `time/Punches.tsx` | MIXED | kit: Card; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/time-off/register` | `time/Register.tsx` | MIXED | kit: Card; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/time-off/roster` | `time/Roster.tsx` | MIXED | kit: Card, SectionHeader; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/time-off` | `time/TimeRouter.tsx` | MIXED | kit: Card, IconChip, SectionHeader; old card CSS in 4 file(s) | not shot (cap of 60) |
| `#/time-off/plan` | `time/TimeRouter.tsx` | MIXED | kit: Card, IconChip, SectionHeader; old card CSS in 4 file(s) | not shot (cap of 60) |
| `#/time-off/today` | `time/Today.tsx` | MIXED | kit: Card; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/me/timecard` | `time/extra/MyTimeCard.tsx` | MIXED | kit: Card, SectionHeader; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/me/report-incident` | `time/finish/ReportIncident.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: ApprovalForm, FilterList | not shot (cap of 60) |
| `#/time-off/more/comp-off` | `time/more/More.tsx` | MIXED | kit: Card, IconChip, SectionHeader; old card CSS in 2 file(s) | shots/06-time-off-more-comp-off.jpg |
| `#/time-off/more/corrections` | `time/more/More.tsx` | MIXED | kit: Card, IconChip, SectionHeader; old card CSS in 2 file(s) | shots/06-time-off-more-comp-off.jpg |
| `#/time-off/more/cover` | `time/more/More.tsx` | MIXED | kit: Card, IconChip, SectionHeader; old card CSS in 2 file(s) | shots/06-time-off-more-comp-off.jpg |
| `#/time-off/more/encash` | `time/more/More.tsx` | MIXED | kit: Card, IconChip, SectionHeader; old card CSS in 2 file(s) | shots/06-time-off-more-comp-off.jpg |
| `#/time-off/more/grants` | `time/more/More.tsx` | MIXED | kit: Card, IconChip, SectionHeader; old card CSS in 2 file(s) | shots/06-time-off-more-comp-off.jpg |
| `#/time-off/more/kiosk` | `time/more/More.tsx` | MIXED | kit: Card, IconChip, SectionHeader; old card CSS in 2 file(s) | shots/06-time-off-more-comp-off.jpg |
| `#/time-off/more/leave-for` | `time/more/More.tsx` | MIXED | kit: Card, IconChip, SectionHeader; old card CSS in 2 file(s) | shots/06-time-off-more-comp-off.jpg |
| `#/time-off/more/liability` | `time/more/More.tsx` | MIXED | kit: Card, IconChip, SectionHeader; old card CSS in 2 file(s) | shots/06-time-off-more-comp-off.jpg |
| `#/time-off/more/phone` | `time/more/More.tsx` | MIXED | kit: Card, IconChip, SectionHeader; old card CSS in 2 file(s) | shots/06-time-off-more-comp-off.jpg |
| `#/time-off/more/wfh` | `time/more/More.tsx` | MIXED | kit: Card, IconChip, SectionHeader; old card CSS in 2 file(s) | shots/06-time-off-more-comp-off.jpg |

### insights  (13 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/insights/access` | `insights/AccessPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Empty, PageFoot, PageHead | not shot (cap of 60) |
| `#/insights/alerts` | `insights/AlertsPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 3 file(s), card-styled 2; old templates: Empty, PageFoot, PageHead | not shot (cap of 60) |
| `#/insights/analysis/acquisition` | `insights/AnalysisView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 4 file(s), card-styled 3; old templates: CopySlide, Empty, PageFoot | shots/07-insights-analysis-acquisition.jpg |
| `#/insights/analysis/campaigns` | `insights/AnalysisView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 4 file(s), card-styled 3; old templates: CopySlide, Empty, PageFoot | shots/07-insights-analysis-acquisition.jpg |
| `#/insights/analysis/compare` | `insights/AnalysisView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 4 file(s), card-styled 3; old templates: CopySlide, Empty, PageFoot | shots/07-insights-analysis-acquisition.jpg |
| `#/insights/analysis/content` | `insights/AnalysisView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 4 file(s), card-styled 3; old templates: CopySlide, Empty, PageFoot | shots/07-insights-analysis-acquisition.jpg |
| `#/insights/analysis/funnel` | `insights/AnalysisView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 4 file(s), card-styled 3; old templates: CopySlide, Empty, PageFoot | shots/07-insights-analysis-acquisition.jpg |
| `#/insights/import` | `insights/ImportPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: Empty, PageFoot, PageHead | not shot (cap of 60) |
| `#/insights/schedules` | `insights/InsightsView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 10 file(s), card-styled 5; old templates: CopySlide, Empty, Loading | not shot (cap of 60) |
| `#/insights/privacy` | `insights/PrivacyPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Empty, PageFoot, PageHead | not shot (cap of 60) |
| `#/insights/saved` | `insights/SavedPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 3 file(s), card-styled 2; old templates: Empty, PageFoot, PageHead | not shot (cap of 60) |
| `#/insights/social` | `insights/SocialHub.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 3 file(s), card-styled 3; old templates: CopySlide, Empty, PageFoot | not shot (cap of 60) |
| `#/insights/website` | `insights/WebsiteHub.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 3 file(s), card-styled 2; old templates: CopySlide, Empty, PageFoot | not shot (cap of 60) |

### pay  (13 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/pay-run/corrections` | `pay/Corrections.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: ApprovalForm, FilterList, FormValues | not shot (cap of 60) |
| `#/pay-run/expenses` | `pay/Expenses.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: FilterList, KeyValues, Loading | not shot (cap of 60) |
| `#/pay-run/fines` | `pay/Fines.tsx` | MIXED | kit: Card; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/pay-run/loans` | `pay/Loans.tsx` | MIXED | kit: Card; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/pay-run/revisions` | `pay/Revisions.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: ApprovalForm, FilterList, FormValues | not shot (cap of 60) |
| `#/pay-run/settlements` | `pay/Settlements.tsx` | MIXED | kit: Card, SectionHeader; old card CSS in 1 file(s) | shots/08-pay-run-settlements.jpg |
| `#/pay-run/settlements/emp-001` | `pay/Settlements.tsx` | MIXED | kit: Card, SectionHeader; old card CSS in 1 file(s) | shots/08-pay-run-settlements.jpg |
| `#/payelements` | `pay/elements/ElementsView.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/payelements/contributions` | `pay/elements/ElementsView.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/pay-run/more/exit` | `pay/more/Exit.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: FilterList, Loading, PageHead | not shot (cap of 60) |
| `#/pay-run/more/prior` | `pay/more/Prior.tsx` | MIXED | kit: Avatar; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/pay-run/bonus` | `pay/variable/Bonus.tsx` | MIXED | kit: Avatar, Card, StatusChip; old card CSS in 3 file(s) | not shot (cap of 60) |
| `#/pay-run/commission` | `pay/variable/Commission.tsx` | MIXED | kit: Avatar, Card; old card CSS in 3 file(s) | not shot (cap of 60) |

### me  (12 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/me/access-request` | `me/Me.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 5 file(s), card-styled 5; old templates: ApprovalForm, CalEvent, FilterList | shots/09-me-ask.jpg |
| `#/me/ask` | `me/Me.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 5 file(s), card-styled 5; old templates: ApprovalForm, CalEvent, FilterList | shots/09-me-ask.jpg |
| `#/me/change-details` | `me/Me.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 5 file(s), card-styled 5; old templates: ApprovalForm, CalEvent, FilterList | shots/09-me-ask.jpg |
| `#/me/help` | `me/Me.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 5 file(s), card-styled 5; old templates: ApprovalForm, CalEvent, FilterList | shots/09-me-ask.jpg |
| `#/me/hr-requests` | `me/Me.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 5 file(s), card-styled 5; old templates: ApprovalForm, CalEvent, FilterList | shots/09-me-ask.jpg |
| `#/me/kpis` | `me/Me.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 5 file(s), card-styled 5; old templates: ApprovalForm, CalEvent, FilterList | shots/09-me-ask.jpg |
| `#/me/calendar` | `me/MyCalendar.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); old templates: CalEvent, MonthCalendar | not shot (cap of 60) |
| `#/me/documents` | `me/MyDocuments.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: FilterList | not shot (cap of 60) |
| `#/me/leave` | `me/MyLeave.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |
| `#/me/payslips` | `me/MyPayslips.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: FilterList | not shot (cap of 60) |
| `#/me/profile` | `me/MyProfile.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); old templates: KeyValues, RecordTabs | not shot (cap of 60) |
| `#/me/policies` | `me/policies/Policies.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: PageHead | not shot (cap of 60) |

### payrun  (11 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/pay-run/approve` | `payrun/ApproveStep.tsx` | MIXED | kit: Avatar, Card, Delta; old card CSS in 5 file(s) | not shot (cap of 60) |
| `#/pay-run/deductions` | `payrun/PayRun.tsx` | MIXED | kit: Avatar, Card, Delta; old card CSS in 5 file(s) | shots/10-pay-run-deductions.jpg |
| `#/pay-run/elements` | `payrun/PayRun.tsx` | MIXED | kit: Avatar, Card, Delta; old card CSS in 5 file(s) | shots/10-pay-run-deductions.jpg |
| `#/pay-run/fix` | `payrun/PayRun.tsx` | MIXED | kit: Avatar, Card, Delta; old card CSS in 5 file(s) | shots/10-pay-run-deductions.jpg |
| `#/pay-run/gm` | `payrun/PayRun.tsx` | MIXED | kit: Avatar, Card, Delta; old card CSS in 5 file(s) | shots/10-pay-run-deductions.jpg |
| `#/pay-run/off-cycle` | `payrun/PayRun.tsx` | MIXED | kit: Avatar, Card, Delta; old card CSS in 5 file(s) | shots/10-pay-run-deductions.jpg |
| `#/pay-run/pay` | `payrun/PayRun.tsx` | MIXED | kit: Avatar, Card, Delta; old card CSS in 5 file(s) | shots/10-pay-run-deductions.jpg |
| `#/pay-run/run-corrections` | `payrun/PayRun.tsx` | MIXED | kit: Avatar, Card, Delta; old card CSS in 5 file(s) | shots/10-pay-run-deductions.jpg |
| `#/pay-run/runs` | `payrun/PayRun.tsx` | MIXED | kit: Avatar, Card, Delta; old card CSS in 5 file(s) | shots/10-pay-run-deductions.jpg |
| `#/pay-run/review` | `payrun/ReviewStep.tsx` | MIXED | kit: Avatar, Card, Delta; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/pay-run/check` | `payrun/flow/CheckView.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 2 file(s) | not shot (cap of 60) |

### stock  (11 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/stock/by-place` | `stock/ByPlace.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Cell, Crumb, PageHead | shots/11-stock-by-place.jpg |
| `#/stock/counts` | `stock/Counts.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Crumb, Guide, PageHead | not shot (cap of 60) |
| `#/stock/items` | `stock/Items.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Crumb, PageHead | not shot (cap of 60) |
| `#/stock/locations` | `stock/Locations.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Crumb, PageHead | not shot (cap of 60) |
| `#/stock/movements` | `stock/Movements.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Crumb, PageHead | not shot (cap of 60) |
| `#/stock/receipts` | `stock/Receipts.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Crumb, Empty, PageHead | not shot (cap of 60) |
| `#/stock/reservations` | `stock/Reservations.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Crumb, Empty, PageHead | not shot (cap of 60) |
| `#/stock/low` | `stock/StockView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Cell, Crumb, Empty | not shot (cap of 60) |
| `#/stock/transfers` | `stock/Transfers.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Crumb, Empty, PageHead | not shot (cap of 60) |
| `#/stock/valuation` | `stock/Valuation.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Cell, Crumb, PageHead | not shot (cap of 60) |
| `#/stock/variances` | `stock/Variances.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Cell, Crumb, PageHead | not shot (cap of 60) |

### crm  (10 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/crm/activities` | `crm/Activities.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: Empty, PageHead, SharedEmpty | shots/12-crm-activities.jpg |
| `#/crm/contacts` | `crm/Contacts.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: Empty, PageHead, SharedEmpty | not shot (cap of 60) |
| `#/crm` | `crm/CrmView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 7 file(s), card-styled 5; old templates: CellView, Empty, Nothing | not shot (cap of 60) |
| `#/crm/leads` | `crm/Leads.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: Empty, PageHead, SharedEmpty | not shot (cap of 60) |
| `#/crm/nudges` | `crm/Nudges.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Empty, PageHead, SharedEmpty | not shot (cap of 60) |
| `#/crm/pipeline` | `crm/Pipeline.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: Empty, PageHead, SharedEmpty | not shot (cap of 60) |
| `#/crm/quotes` | `crm/Quotes.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: Empty, PageHead, SharedEmpty | not shot (cap of 60) |
| `#/crm/renewals` | `crm/Renewals.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Empty, PageHead, SharedEmpty | not shot (cap of 60) |
| `#/crm/reports` | `crm/Reports.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: CellView, Empty, PageHead | not shot (cap of 60) |
| `#/crm/templates` | `crm/Templates.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Empty, Nothing, PageHead | not shot (cap of 60) |

### demo  (8 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/desk/access` | `demo/access-chain.ts` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |
| `#/desk/bonus` | `demo/bonus-state.ts` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |
| `#/hirepol/check` | `demo/data/checks-types.ts` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |
| `#/it/requests` | `demo/data/requests-types.ts` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |
| `#/desk/safety` | `demo/data/safety-types.ts` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |
| `#/pay-run/more/sandbox` | `demo/sandbox-state.ts` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |
| `#/me/tasks` | `demo/tasks-state.ts` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | shots/15-me-tasks.jpg |
| `#/time-off/tasks` | `demo/tasks-state.ts` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | shots/15-me-tasks.jpg |

### entities  (8 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/entities` | `entities/EntitiesView.tsx` | MIXED | kit: Card; old card CSS in 3 file(s) | shots/16-entities.jpg |
| `#/entities/pay` | `entities/EntitiesView.tsx` | MIXED | kit: Card; old card CSS in 3 file(s) | shots/16-entities.jpg |
| `#/entities/ledger` | `entities/Ledger.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |
| `#/entities/moves` | `entities/Moves.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |
| `#/entities/profile` | `entities/Profile.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |
| `#/entities/rates` | `entities/Rates.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |
| `#/entities/recharges` | `entities/Recharges.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |
| `#/entities/setup` | `entities/SetupSwitch.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |

### helpdesk  (8 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/helpdesk/articles` | `helpdesk/Articles.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, HeaderState, PageHead | not shot (cap of 60) |
| `#/helpdesk` | `helpdesk/HelpdeskView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 4 file(s), card-styled 2; old templates: Empty, HeaderState, PageHead | shots/17-helpdesk.jpg |
| `#/helpdesk/my` | `helpdesk/HelpdeskView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 4 file(s), card-styled 2; old templates: Empty, HeaderState, PageHead | shots/17-helpdesk.jpg |
| `#/helpdesk/intake` | `helpdesk/Intake.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Empty, HeaderState, PageHead | not shot (cap of 60) |
| `#/helpdesk/reports` | `helpdesk/Reports.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: Empty, HeaderState, PageHead | not shot (cap of 60) |
| `#/helpdesk/setup` | `helpdesk/SetupPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Empty, HeaderState, PageHead | not shot (cap of 60) |
| `#/helpdesk/tickets` | `helpdesk/Tickets.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Empty, HeaderState, PageHead | not shot (cap of 60) |
| `#/helpdesk/visits` | `helpdesk/Visits.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, HeaderState, PageHead | not shot (cap of 60) |

### okr  (8 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/okr/checkins` | `okr/CheckIns.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/okr/dashboard` | `okr/Dashboard.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/okr/departments` | `okr/Departments.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/okr/company` | `okr/OkrView.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 2 file(s) | shots/18-okr-company.jpg |
| `#/okr/me` | `okr/OkrView.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 2 file(s) | shots/18-okr-company.jpg |
| `#/okr/report` | `okr/Report.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |
| `#/okr/review/q4-2026` | `okr/Review.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/okr/tree` | `okr/Tree.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 2 file(s) | not shot (cap of 60) |

### purchase  (8 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/purchase/bills` | `purchase/Bills.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 3 file(s), card-styled 1; old templates: Crumb, Empty, PageHead | not shot (cap of 60) |
| `#/purchase/orders` | `purchase/Orders.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |
| `#/purchase/commitments` | `purchase/PurchaseView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 4 file(s), card-styled 1; old templates: Crumb, Empty, Guide | shots/14-purchase-commitments.jpg |
| `#/purchase/performance` | `purchase/PurchaseView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 4 file(s), card-styled 1; old templates: Crumb, Empty, Guide | shots/14-purchase-commitments.jpg |
| `#/purchase/rfq` | `purchase/PurchaseView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 4 file(s), card-styled 1; old templates: Crumb, Empty, Guide | shots/14-purchase-commitments.jpg |
| `#/purchase/receipts` | `purchase/Receipts.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 3 file(s), card-styled 1; old templates: Crumb, Empty, PageHead | not shot (cap of 60) |
| `#/purchase/requisitions` | `purchase/Requisitions.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Crumb, Empty, PageHead | not shot (cap of 60) |
| `#/purchase/settings` | `purchase/SettingsPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 3 file(s), card-styled 1; old templates: Crumb, PageHead | not shot (cap of 60) |

### recruiting  (8 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/people/recruiting` | `recruiting/Recruiting.tsx` | MIXED | kit: Avatar, Card, IconChip; old card CSS in 1 file(s) | shots/13-people-recruiting.jpg |
| `#/people/recruiting/board` | `recruiting/Recruiting.tsx` | MIXED | kit: Avatar, Card, IconChip; old card CSS in 1 file(s) | shots/13-people-recruiting.jpg |
| `#/people/recruiting/interviews` | `recruiting/Recruiting.tsx` | MIXED | kit: Avatar, Card, IconChip; old card CSS in 1 file(s) | shots/13-people-recruiting.jpg |
| `#/people/recruiting/offers` | `recruiting/Recruiting.tsx` | MIXED | kit: Avatar, Card, IconChip; old card CSS in 1 file(s) | shots/13-people-recruiting.jpg |
| `#/people/recruiting/pool-match` | `recruiting/Recruiting.tsx` | MIXED | kit: Avatar, Card, IconChip; old card CSS in 1 file(s) | shots/13-people-recruiting.jpg |
| `#/people/recruiting/postings` | `recruiting/Recruiting.tsx` | MIXED | kit: Avatar, Card, IconChip; old card CSS in 1 file(s) | shots/13-people-recruiting.jpg |
| `#/people/recruiting/referrals` | `recruiting/Recruiting.tsx` | MIXED | kit: Avatar, Card, IconChip; old card CSS in 1 file(s) | shots/13-people-recruiting.jpg |
| `#/people/recruiting/reports` | `recruiting/Recruiting.tsx` | MIXED | kit: Avatar, Card, IconChip; old card CSS in 1 file(s) | shots/13-people-recruiting.jpg |

### pos  (7 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/pos` | `pos/PosView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead | shots/19-pos.jpg |
| `#/pos/products` | `pos/Products.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |
| `#/pos/returns` | `pos/Returns.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |
| `#/pos/sales` | `pos/Sales.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead | not shot (cap of 60) |
| `#/pos/setup` | `pos/Setup.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |
| `#/pos/shifts` | `pos/Shifts.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |
| `#/pos/till` | `pos/Till.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |

### learning  (6 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/learning/catalogue` | `learning/Catalogue.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: FilterList, StatusPill, StatusTone | shots/20-learning-catalogue.jpg |
| `#/learning/expiring` | `learning/Expiring.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageFoot, PageHead, StatusPill | not shot (cap of 60) |
| `#/learning` | `learning/LearningView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, FilterList, KeyValues | not shot (cap of 60) |
| `#/learning/mine` | `learning/Mine.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageFoot, PageHead | not shot (cap of 60) |
| `#/learning/paths` | `learning/Paths.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageFoot, PageHead, StatusPill | not shot (cap of 60) |
| `#/learning/reports` | `learning/Reports.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageFoot, PageHead, StatusPill | not shot (cap of 60) |

### ledger  (6 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/ledger/expense-map` | `ledger/ExpenseMapPage.tsx` | MIXED | kit: Card, SectionHeader; old card CSS in 1 file(s) | shots/21-ledger-expense-map.jpg |
| `#/ledger/journals` | `ledger/JournalsPage.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/ledger/matrix` | `ledger/MatrixPage.tsx` | MIXED | kit: Card; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/ledger/periods` | `ledger/PeriodsPage.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/ledger/trial` | `ledger/TrialPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Cell, Guide, PageHead | not shot (cap of 60) |
| `#/ledger/accounts` | `ledger/accounts.ts` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |

### contracts  (5 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/contracts` | `contracts/ContractsView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead | shots/24-contracts.jpg |
| `#/contracts/library` | `contracts/Library.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |
| `#/contracts/obligations` | `contracts/Obligations.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead | not shot (cap of 60) |
| `#/contracts/register` | `contracts/Register.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead | not shot (cap of 60) |
| `#/contracts/setup` | `contracts/Setup.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |

### fleet  (5 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/fleet/report` | `fleet/FleetReport.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageFoot, PageHead | not shot (cap of 60) |
| `#/fleet/fines` | `fleet/FleetView.tsx` | MIXED | kit: Card, StatusChip; old card CSS in 2 file(s) | shots/22-fleet-fines.jpg |
| `#/fleet/vehicles` | `fleet/FleetView.tsx` | MIXED | kit: Card, StatusChip; old card CSS in 2 file(s) | shots/22-fleet-fines.jpg |
| `#/fleet/mine` | `fleet/Mine.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageFoot, PageHead | not shot (cap of 60) |
| `#/fleet/reminders` | `fleet/reminders.ts` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |

### home  (5 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/` | `home/Home.tsx` | MIXED | kit: Avatar, Card, IconChip; old card CSS in 15 file(s) | shots/23-home.jpg |
| `#/home/notices` | `home/Home.tsx` | MIXED | kit: Avatar, Card, IconChip; old card CSS in 15 file(s) | shots/23-home.jpg |
| `#/me/cover` | `home/extra/Cover.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: ApprovalForm, FilterList | not shot (cap of 60) |
| `#/me/expenses` | `home/extra/MyExpenses.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: ApprovalForm, FilterList | not shot (cap of 60) |
| `#/me/team-reviews` | `home/extra/TeamReviews.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: ApprovalForm, FilterList | not shot (cap of 60) |

### payables  (5 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/payables/bills` | `payables/Bills.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Crumb, Empty, HeaderState | shots/25-payables-bills.jpg |
| `#/payables/statement` | `payables/PayablesView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Crumb, Empty, HeaderState | not shot (cap of 60) |
| `#/payables/payments` | `payables/Payments.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Crumb, Empty, HeaderState | not shot (cap of 60) |
| `#/payables/suppliers` | `payables/Suppliers.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Crumb, HeaderState, PageHead | not shot (cap of 60) |
| `#/books/payables` | `payables/payables.module.css` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |

### peopleterms  (5 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/pterms/categories` | `peopleterms/Categories.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageFoot, PageHead | shots/26-pterms-categories.jpg |
| `#/pterms/people` | `peopleterms/People.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageFoot, PageHead | not shot (cap of 60) |
| `#/pterms/person/emp-017` | `peopleterms/Person.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageFoot, PageHead | not shot (cap of 60) |
| `#/pterms` | `peopleterms/PtermsView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageFoot, PageHead | not shot (cap of 60) |
| `#/pterms/report` | `peopleterms/Report.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageFoot, PageHead | not shot (cap of 60) |

### sales  (5 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/sales/aging` | `sales/Aging.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); old templates: ReportPage | shots/27-sales-aging.jpg |
| `#/sales/customers` | `sales/Customers.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Crumb, PageHead | not shot (cap of 60) |
| `#/sales/invoices` | `sales/Invoices.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Crumb, Empty, PageHead | not shot (cap of 60) |
| `#/sales/quotes` | `sales/Quotes.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Crumb, PageHead | not shot (cap of 60) |
| `#/sales/receipts` | `sales/Receipts.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Crumb, PageHead | not shot (cap of 60) |

### absence  (4 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/absence` | `absence/Absences.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, Guide, PageHead | shots/35-absence.jpg |
| `#/absence/balances` | `absence/Balances.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |
| `#/absence/bradford` | `absence/Bradford.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |
| `#/absence/person/emp-017` | `absence/Person.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead | not shot (cap of 60) |

### airticket  (4 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/airticket/register` | `airticket/Register.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |
| `#/airticket/setup` | `airticket/Setup.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |
| `#/airticket/claims` | `airticket/View.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageHead | shots/31-airticket-claims.jpg |
| `#/airticket/my` | `airticket/View.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageHead | shots/31-airticket-claims.jpg |

### assets  (4 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/assets/report` | `assets/AssetReport.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Cell, CellView, Crumb | shots/36-assets-report.jpg |
| `#/assets/run` | `assets/AssetsView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Cell, CellView, Crumb | not shot (cap of 60) |
| `#/assets/categories` | `assets/Categories.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Crumb, Empty, PageHead | not shot (cap of 60) |
| `#/assets/register` | `assets/Register.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Crumb, PageHead | not shot (cap of 60) |

### books  (4 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/books/import` | `books/BooksView.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 3 file(s) | shots/37-books-import.jpg |
| `#/books/close` | `books/close/close-page.module.css` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |
| `#/books/integrity` | `books/integrity/integrity-page.module.css` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |
| `#/books/recurring` | `books/recurring/NewRecurring.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageFoot, PageHead | not shot (cap of 60) |

### clock  (4 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/time-off/clock-log` | `clock/ClockLog.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 1 file(s) | shots/38-time-off-clock-log.jpg |
| `#/me/clock` | `clock/ClockPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead, Sheet | not shot (cap of 60) |
| `#/me/attendance` | `clock/MyAttendance.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: ApprovalForm, Loading, PageHead | not shot (cap of 60) |
| `#/setup/erp/teams` | `clock/team-status.ts` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |

### exppolicy  (4 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/exppolicy/breaches` | `exppolicy/Breaches.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageHead | shots/39-exppolicy-breaches.jpg |
| `#/exppolicy/mine` | `exppolicy/ExpView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Cell, Guide, PageHead | not shot (cap of 60) |
| `#/exppolicy/reports` | `exppolicy/Reports.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Cell, ReportPage | not shot (cap of 60) |
| `#/exppolicy/setup` | `exppolicy/Setup.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |

### hirecost  (4 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/hirecost` | `hirecost/HireCostView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Empty, PageHead | shots/32-hirecost.jpg |
| `#/hirecost/emirati` | `hirecost/HireCostView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Empty, PageHead | shots/32-hirecost.jpg |
| `#/hirecost/report` | `hirecost/ReportPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Empty, PageHead | not shot (cap of 60) |
| `#/hirecost/retention` | `hirecost/RetentionPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Empty, PageHead | not shot (cap of 60) |

### intranet  (4 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/intranet/directory` | `intranet/Directory.tsx` | MIXED | kit: Card; old card CSS in 1 file(s) | shots/40-intranet-directory.jpg |
| `#/intranet` | `intranet/IntranetView.tsx` | MIXED | kit: Card; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intranet/manage` | `intranet/Manage.tsx` | MIXED | kit: Card; old card CSS in 1 file(s) | not shot (cap of 60) |
| `#/intranet/pages` | `intranet/Pages.tsx` | MIXED | kit: Card; old card CSS in 1 file(s) | not shot (cap of 60) |

### labourrules  (4 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/labourrules/exit` | `labourrules/LabourRulesView.tsx` | MIXED | kit: Card; old card CSS in 1 file(s) | shots/29-labourrules-exit.jpg |
| `#/labourrules/hire` | `labourrules/LabourRulesView.tsx` | MIXED | kit: Card; old card CSS in 1 file(s) | shots/29-labourrules-exit.jpg |
| `#/labourrules/reference` | `labourrules/LabourRulesView.tsx` | MIXED | kit: Card; old card CSS in 1 file(s) | shots/29-labourrules-exit.jpg |
| `#/labourrules/notice` | `labourrules/NoticePage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |

### notify  (4 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/notify-cards` | `notify/cards/ChatCards.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageFoot, PageHead | not shot (cap of 60) |
| `#/notify-email/mailbox` | `notify/email/Mailbox.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s); old templates: DEFAULT_LINK, DIGEST_KIND, EMAIL_KINDS | not shot (cap of 60) |
| `#/notify-email/mine` | `notify/email/View.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s); old templates: DEFAULT_LINK, DIGEST_KIND, EMAIL_KINDS | shots/33-notify-email-mine.jpg |
| `#/notify-email/settings` | `notify/email/View.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s); old templates: DEFAULT_LINK, DIGEST_KIND, EMAIL_KINDS | shots/33-notify-email-mine.jpg |

### ops  (4 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/time-off/attendance` | `ops/AttendanceToday.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/me/schedule` | `ops/Schedules.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 4 file(s) | shots/34-me-schedule.jpg |
| `#/time-off/schedules` | `ops/Schedules.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 4 file(s) | shots/34-me-schedule.jpg |
| `#/time-off/team-today` | `ops/TeamToday.tsx` | MIXED | kit: Avatar, Card, SectionHeader; old card CSS in 2 file(s) | not shot (cap of 60) |

### partleave  (4 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/partleave/book` | `partleave/PartleaveView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageHead, StatusPill | shots/28-partleave-book.jpg |
| `#/partleave/mine` | `partleave/PartleaveView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageHead, StatusPill | shots/28-partleave-book.jpg |
| `#/partleave/setup` | `partleave/PartleaveView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageHead, StatusPill | shots/28-partleave-book.jpg |
| `#/partleave/signoff` | `partleave/PartleaveView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageHead, StatusPill | shots/28-partleave-book.jpg |

### review360  (4 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/review360/ninebox/cyc-2026-q4` | `review360/NineBoxPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead | shots/41-review360-ninebox-cyc-2026-q4.jpg |
| `#/review360/requests` | `review360/Requests.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead | not shot (cap of 60) |
| `#/review360` | `review360/Review360View.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead, Sheet | not shot (cap of 60) |
| `#/review360/subject/r360-q4-2026/emp-017` | `review360/SubjectPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |

### shifts  (4 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/me/shifts` | `shifts/MyShifts.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 2 file(s) | not shot (cap of 60) |
| `#/time-off/shifts` | `shifts/Shifts.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 2 file(s) | shots/30-time-off-shifts.jpg |
| `#/time-off/shifts/pay` | `shifts/Shifts.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 2 file(s) | shots/30-time-off-shifts.jpg |
| `#/time-off/shifts/reports` | `shifts/Shifts.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 2 file(s) | shots/30-time-off-shifts.jpg |

### assist  (3 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/assist/ask` | `assist/AssistView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: PageHead | shots/43-assist-ask.jpg |
| `#/assist/rules` | `assist/Rules.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |
| `#/assist/scan` | `assist/receipt/Scan.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: PageHead | not shot (cap of 60) |

### billing  (3 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/billing` | `billing/BillingView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageHead, StatusPill | shots/44-billing.jpg |
| `#/billing/drafts` | `billing/Drafts.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageHead, StatusPill | not shot (cap of 60) |
| `#/billing/mine` | `billing/Mine.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageHead, StatusPill | not shot (cap of 60) |

### budgets  (3 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/budgets/actual` | `budgets/ActualPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Cell, Crumb, PageHead | shots/45-budgets-actual.jpg |
| `#/budgets/approval` | `budgets/ApprovalPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Crumb, Empty, PageHead | not shot (cap of 60) |
| `#/budgets/plan` | `budgets/BudgetsView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Cell, Crumb, Empty | not shot (cap of 60) |

### einvoice  (3 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/einvoice/checks` | `einvoice/Checks.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: PageFoot, PageHead | shots/46-einvoice-checks.jpg |
| `#/einvoice` | `einvoice/EinvoiceView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Empty, PageFoot, PageHead | not shot (cap of 60) |
| `#/einvoice/export` | `einvoice/Export.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Empty, PageFoot, PageHead | not shot (cap of 60) |

### messaging-channel  (3 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/messaging` | `messaging-channel/MessagingView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: Empty, PageFoot, PageHead | shots/42-messaging.jpg |
| `#/messaging/log` | `messaging-channel/MessagingView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: Empty, PageFoot, PageHead | shots/42-messaging.jpg |
| `#/messaging/setup` | `messaging-channel/SetupPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2; old templates: Empty, PageFoot, PageHead | not shot (cap of 60) |

### monitor  (3 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/monitor` | `monitor/MonitorView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageFoot, PageHead | shots/47-monitor.jpg |
| `#/monitor/rules` | `monitor/RulesPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageFoot, PageHead | not shot (cap of 60) |
| `#/monitor/uptime` | `monitor/UptimePage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageFoot, PageHead | not shot (cap of 60) |

### suspension  (3 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/suspension/person/emp-017` | `suspension/Person.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, Guide, PageFoot | shots/48-suspension-person-emp-017.jpg |
| `#/suspension/settings` | `suspension/Settings.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageFoot, PageHead | not shot (cap of 60) |
| `#/suspension` | `suspension/SuspensionView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, Guide, PageFoot | not shot (cap of 60) |

### bulkexit  (2 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/bulkexit/resettle` | `bulkexit/Resettle.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | shots/51-bulkexit-resettle.jpg |
| `#/bulkexit` | `bulkexit/View.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |

### calsync  (2 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/calsync` | `calsync/CalsyncView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, Guide, PageHead | shots/49-calsync.jpg |
| `#/calsync/mine` | `calsync/CalsyncView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, Guide, PageHead | shots/49-calsync.jpg |

### dayrules  (2 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/dayrules/days` | `dayrules/Days.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | shots/52-dayrules-days.jpg |
| `#/dayrules` | `dayrules/View.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |

### devices  (2 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/devices` | `devices/DevicesView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: FilterList, Guide, PageFoot | shots/53-devices.jpg |
| `#/devices/match` | `devices/Match.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageFoot, PageHead | not shot (cap of 60) |

### docgaps  (2 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/docgaps` | `docgaps/DocGapsView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, Guide, PageFoot | shots/54-docgaps.jpg |
| `#/docgaps/mine` | `docgaps/Mine.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageFoot, PageHead | not shot (cap of 60) |

### emirati  (2 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/intel/nafis` | `emirati/NafisPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | shots/55-intel-nafis.jpg |
| `#/intel/pension` | `emirati/PensionPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead | not shot (cap of 60) |

### gexport  (2 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/ledger/export` | `gexport/ExportPage.tsx` | MIXED | kit: Card, SectionHeader; old card CSS in 1 file(s) | shots/56-ledger-export.jpg |
| `#/ledger/feed` | `gexport/feed.ts` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |

### mailmerge  (2 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/mailmerge/batches` | `mailmerge/Batches.tsx` | MIXED | kit: Card, SectionHeader; old card CSS in 1 file(s) | shots/57-mailmerge-batches.jpg |
| `#/mailmerge` | `mailmerge/MailMergeView.tsx` | MIXED | kit: Card, SectionHeader; old card CSS in 1 file(s) | not shot (cap of 60) |

### parttime  (2 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/parttime` | `parttime/PartTimeView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Empty, PageHead | shots/58-parttime.jpg |
| `#/parttime/probation` | `parttime/ProbationPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Empty, PageHead | not shot (cap of 60) |

### payhist  (2 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/payhist/banks` | `payhist/Banks.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | shots/59-payhist-banks.jpg |
| `#/payhist` | `payhist/View.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |

### schedule  (2 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/schedule/list` | `schedule/List.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageHead | shots/60-schedule-list.jpg |
| `#/schedule/log` | `schedule/ScheduleView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageHead | not shot (cap of 60) |

### staffing  (2 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/staffing/setup` | `staffing/Setup.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead | not shot (cap of 60) |
| `#/staffing` | `staffing/Staffing.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead | not shot (cap of 60) |

### taxreturns  (2 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/taxreturns/ct` | `taxreturns/TaxView.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 2 file(s) | shots/50-taxreturns-ct.jpg |
| `#/taxreturns/vat` | `taxreturns/TaxView.tsx` | MIXED | kit: Card, SectionHeader, StatTile; old card CSS in 2 file(s) | shots/50-taxreturns-ct.jpg |

### warnings  (2 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/warnings/person/emp-017` | `warnings/Person.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Empty, PageFoot, PageHead | not shot (cap of 60) |
| `#/warnings` | `warnings/WarningsView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Empty, PageFoot, PageHead | not shot (cap of 60) |

### wfhagent  (2 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/wfh-agent/people` | `wfhagent/People.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead | not shot (cap of 60) |
| `#/wfh-agent/me` | `wfhagent/WfhAgentView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead, Sheet | not shot (cap of 60) |

### accountant  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/accountant` | `accountant/AccountantView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, KeyValues, Loading | not shot (cap of 60) |

### attpay  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/attpay` | `attpay/Page.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |

### benchmarks  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/benchmarks` | `benchmarks/BenchmarksView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageHead | not shot (cap of 60) |

### compoff  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/compoff` | `compoff/CompOffView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead | not shot (cap of 60) |

### config-versions  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/config-versions` | `config-versions/ConfigVersionsView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s); old templates: FilterList, KeyValues, PageHead | not shot (cap of 60) |

### dataimport  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/dimport` | `dataimport/DataImportView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageFoot, PageHead | not shot (cap of 60) |

### dedbasis  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/dedbasis` | `dedbasis/Page.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead | not shot (cap of 60) |

### docread  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/docread` | `docread/DocreadView.tsx` | MIXED | kit: Card, SectionHeader, StatusChip; old card CSS in 1 file(s) | not shot (cap of 60) |

### docs  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/doc` | `docs/DocPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: FilterList, MoreMenu, PageHead | not shot (cap of 60) |

### exitdocs  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/exitdoc` | `exitdocs/MyDoc.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageHead | not shot (cap of 60) |

### gratacc  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/gratacc` | `gratacc/GratAccView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Cell, ReportPage | not shot (cap of 60) |

### hirepol  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/hirepol` | `hirepol/HirePolView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageHead | not shot (cap of 60) |

### hrflags  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/paypolicy` | `hrflags/Settings.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |

### it  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/it/report` | `it/ItReport.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageFoot, PageHead | not shot (cap of 60) |

### leaveadv  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/leaveadv` | `leaveadv/LeaveAdvView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageHead | not shot (cap of 60) |

### loanask  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/loanask` | `loanask/LoanAskView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1 | not shot (cap of 60) |

### meetings  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/meetings` | `meetings/MeetingsView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 3 file(s), card-styled 2; old templates: Guide, PageHead | not shot (cap of 60) |

### messages  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/messages` | `messages/Messages.tsx` | MIXED | kit: Avatar; old card CSS in 1 file(s) | not shot (cap of 60) |

### midmonth  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/midmonth` | `midmonth/Page.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead | not shot (cap of 60) |

### nav  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/pay-run/groups` | `nav/groups.ts` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |

### otherpay  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/otherpay` | `otherpay/OtherView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, HeaderState, PageHead | not shot (cap of 60) |

### photo-privacy  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/photo-privacy` | `photo-privacy/PhotoPrivacy.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Guide, PageHead | not shot (cap of 60) |

### pro  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/pro/c1-92d3ku` | `pro/ProPortal.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHeader | not shot (cap of 60) |

### recon  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/pay-run/recon` | `recon/Recon.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: KeyValues, MoreMenu, PageFoot | not shot (cap of 60) |

### residency  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/residency` | `residency/ResidencyView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 1; old templates: Empty, PageHead | not shot (cap of 60) |

### resign  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/resign` | `resign/ResignView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: ApprovalForm, FilterList, KeyValues | not shot (cap of 60) |

### resume  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/resume` | `resume/Page.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |

### runkey  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/runkey` | `runkey/Page.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s); old templates: Empty, PageHead | not shot (cap of 60) |

### second-step  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/second-step` | `second-step/SecondStepPage.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead | not shot (cap of 60) |

### security-review  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/security-review` | `security-review/SecurityReview.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s); old templates: FilterList, PageHead | not shot (cap of 60) |

### selpay  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/selpay` | `selpay/Page.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHead | not shot (cap of 60) |

### tempstaff  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/tempstaff` | `tempstaff/TempView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageFoot, PageHead | not shot (cap of 60) |

### timeoff  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/me/requests` | `timeoff/RequestSheet.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 2 file(s), card-styled 2 | not shot (cap of 60) |

### ui  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/reports/templates` | `ui/templates/templates.module.css` | OLD | no ui/kit block (no Card, StatTile, SectionHeader) | not shot (cap of 60) |

### ux  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/uxpeople` | `ux/people/PeopleUxView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: Empty, PageHeader, StatusPill | not shot (cap of 60) |

### workflow  (1 screens)

| Page | Component | Class | What is old | Shot |
|---|---|---|---|---|
| `#/workflow` | `workflow/WorkflowView.tsx` | OLD | no ui/kit block (no Card, StatTile, SectionHeader); own CSS 1 file(s), card-styled 1; old templates: PageHead | not shot (cap of 60) |

## Inside the fourteen sessions' folders (for the controller's check only)

All 49 OLD screens inside those folders, by folder: talentx 12, engage 6, b6 4, directory-sync 3, esign-provider 3, notice-channels 3, finswitch 3, setup/access 2, readersync 2, acct-split 2, bankchan 1, feature-switch 1, forecast 1, projects 1, connectors 1, hireplus 1, mileage 1, perf 1, clock/WorkSites.tsx 1. No MIXED or NEW screen is inside them.

## Shared pieces every page shows

Checked from source (kit imports, private CSS, markup). The 60 shots above show the shell and the shared states on live pages, so the shell rows are also checked visually. "Kit" means an import from `ui/kit`.

| Piece | File(s) | Kit | Old styling | State |
|---|---|---|---|---|
| Sign-in page | `shell/SignIn.tsx`, `shell/SignIn.module.css`, `ui/button.module.css` | none | private CSS | OLD (not shot: the demo signs in from storage). `UaePassSignIn.tsx` and `SmsCodeStep.tsx` are in the `shell` folder, which the fourteen sessions own. |
| Top bar | `shell/TopBar.tsx`, `shell/TopBar.module.css` | none | private CSS | OLD. Visible in every shot: the search field, icons and the role and name block are the old look. `ui/kit` README lists the top bar as not yet done. |
| Rail (desktop nav) | `shell/Rail.tsx`, `shell/Rail.module.css` | none | private CSS | OLD. Group labels, count pills and the company card are old in every shot. README: rail not yet done. |
| Phone bottom bar | `shell/TopBar.tsx` (`PhoneTabs`) | none | `TopBar.module.css` | OLD in source. Not shot at phone width (this audit is 1440 x 900 only). |
| All pages index | `shell/SectionPage.tsx`, `shell/SectionList.tsx`, `shell/SectionPanel.tsx` (with their `.module.css`) | none | private CSS | OLD in source. The "All pages" entry is in `shell/Rail.tsx`; the index was not opened. |
| Command bar | `shell/CommandPalette.tsx`, `shell/CommandPalette.module.css`, `shell/actions/actions.module.css` | none | private CSS | OLD. Its trigger field shows in every shot. The palette itself was not opened. |
| Tab strip under the top bar | `shell/GroupTabs.tsx`, `shell/GroupTabs.module.css` | none | private CSS | OLD. Visible in every shot (the pill tabs and row of links). |
| Toasts | `ui/Toast.tsx`, `ui/Toast.module.css` | none | private CSS | OLD in source. Not triggered in the shots. |
| Sheets and drawers | `ui/Drawer.tsx`, `ui/Drawer.module.css`, `ui/templates/Sheet.tsx` (`templates.module.css`) | none | private CSS | OLD in source. |
| Dialogs and menus | `ui/templates/Menu.tsx` (`templates.module.css`), `shell/DisplayMenu.tsx` (`DisplayMenu.module.css`), `shell/RoleMenu.tsx` (`TopBar.module.css`, `PersonMenu.module.css`) | none | private CSS | OLD in source. |
| Refusal and switched-off pages | `shell/Outside.tsx`, `shell/RouteBoundary.tsx`, `tenant/NotOn.tsx` | none | `templates.module.css`, `button.module.css` | OLD. The "Group view is off" page is in shot 16-entities and uses this look. |
| Empty states | `ui/templates/Empty.tsx` | `EmptyArt` (imported from `ui/kit/EmptyArt`, not from the kit index) | `templates.module.css` | MIXED. The art is v2, the text block is old. |
| Loading state | `ui/templates/Loading.tsx` | none | `Loading.module.css`, `motion.module.css`, `templates.module.css` | OLD. |
| Page shell for screens | `ui/templates/PageHead.tsx`, `PageHeader.tsx`, `PageFoot.tsx`, `ReportPage.tsx` | none | `templates.module.css`, `PageHeader.module.css` | OLD. Used by 435 files. Every shot shows its title row, count pill and page-foot line in the old look. |
| Printed documents | `pdf/*.ts`, `pdf/pdf.module.css`, `people/payslip-pdf.ts`, `pdf/engine/*` | none | no kit | OLD in source (the generator has no kit or v2 tokens; `pdf/pdf.module.css` has no shadows or card styling). The PDFs were not rendered in this audit. |
| Payslip screen (on screen) | `people/Payslip.tsx`, `people/Payslip.module.css` | `Card` | `Payslip.module.css` (card-styled) | MIXED. Shown in the people route group, not shot. |
| Letters | `pdf/letter.ts`, `pdf/letterAr.ts`, `pdf/letterhead.ts`, `setup/structure/Letters.tsx` | none on the page; letter PDF has no kit | private CSS | OLD in source. Letter previews are in `ux/flow/LetterPreview.tsx`, not checked. |
| E-mail and notice templates | `notify/email/templates.ts` (plain-text copy and `fill`), `notify/email/email.module.css` (mailbox screens) | none | private CSS for the mailbox | OLD in source. `templates.ts` has no HTML or inline styles; the mail itself was not rendered, so its look is not verified. |

## Method

1. Routes: the 612 rows of `docs/verification/ui-conformance.latest.json` (one per route shape). Each row's section (first path segment) was mapped to its view file through the `views: () => ({...})` entries in every `module.ui.tsx` (111 sections, none unmapped). A page file was taken as the file in the view's import closure (depth 5) whose name contains the route's leaf segment; where none matched, the view file itself was used. 405 of 612 routes resolved to a leaf-named file; the rest use the view file.
2. Classification (per screen, over the module folder's import closure):
   - **NEW**: imports and renders kit blocks (`Card`, `StatTile`, `SectionHeader`, `IconChip`, `StatusChip`, `ProgressBar`, `Avatar`, `Timeline`, `Delta`, `EmptyArt`) and has a `ui/templates` shell, and no private CSS file with card styling.
   - **MIXED**: kit blocks, plus either private CSS with card styling (`box-shadow`, `--card-line`, `--elev-*` or `var(--color-surface)`) or no `ui/templates` shell.
   - **OLD**: no kit block.
   The distinction is by imports and markup, as the brief asks. The NEW and MIXED edge is a heuristic on the CSS text, so treat a MIXED row as "kit present, old CSS still in the module" rather than as a verified measurement.
3. Conformance measures: 530 of 612 rows pass every check in `ui-conformance.latest.json`; "flat" fails on 12 rows and "empty" on 44. The checks do not separate old from new, so they are not used for the classification.
4. Screenshots: 60 files, one per distinct component file outside the fourteen folders, chosen across module groups (`scratchpad` selection, not committed). Each is a 1440 x 900 viewport at DPR 1, JPEG quality 70, light theme, English, signed in as the screen's seat role (HR for 56 of 60). The screenshots confirmed the classification of the shell, the page title rows and the card style of the shots; they did not check every row.

## Limits

- Only 60 of the 354 distinct outside component files were shot (the cap). Classification of the other outside screens comes from source only.
- Not shot: NEW rows (4), the sign-in page, phone-width layouts, dark and Arabic themes, toasts, drawers, the command palette, PDFs and e-mails.
- Route-to-file resolution is by name match. A route whose leaf name does not appear in any file of its view's closure is classified by the whole view file, so a page could be assigned to a neighbour's component. The "Component" column shows which file was used for each row.
- The four NEW rows (`books/statements`, `it/assets`, `it/stock`, `reports/audit`) are NEW by the rule above and were not shot; `it/Assets.tsx` and `it/Stock.tsx` use one `Card` and the old `FilterList`, so they are the most doubtful.
- Nothing in the product code was changed. The preview server was started from `apps/web` (`node scripts/e2e-shard.mjs serve`) and stopped at the end.
