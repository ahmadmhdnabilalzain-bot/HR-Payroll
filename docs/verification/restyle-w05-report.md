STATUS: NOT DONE: e2e, screenshots, phone and Arabic checks and conformance rows were not run; the kit lacks table, button, input and tab components, so those stay as private CSS.

Branch: claude/restyle-w05. Base: origin/claude/join-final at a8cfc09f (unchanged at the time of finishing, so no merge was needed).

Commits (one per folder):
- 7cd384f3 intel/ops
- 08aaebe7 intel/pay
- 59d3517f intel/people
- 22be4813 intel/workforce

## Checks (real exit codes)

- `pnpm -r typecheck` : exit 0
- `pnpm lines` : exit 0 (max 80)
- `pnpm vitest run` on 42 intel, pension, emirati, desk-equity, tenant and module-state unit files : 42 files passed; 444 tests passed, 1 skipped (pre-existing; the diff adds no skips)
- e2e, phone-no-sideways, no-dead-clicks self-tests : NOT RUN
- ui-conformance rows : NOT UPDATED (conformance command not run)
- Screenshots (1440 x 900 and 390 x 844) : NOT TAKEN

## Screens

| Screen (route) | File(s) | Kit used | Done? |
|---|---|---|---|
| #/intel/bus-factor | ops/BusFactorPage.tsx | Card, SectionHeader, StatusChip, flat StatTile | Done |
| #/intel/clash | ops/ClashPage.tsx | Card, Basis, tinted Card | Done |
| #/intel/contractors | ops/ContractorsPage.tsx | Card, SectionHeader, Avatar, StatusChip | Partly: invoice table is private CSS |
| #/intel/housing | ops/HousingPage.tsx | Card, SectionHeader, Avatar, StatusChip | Done |
| #/intel/one-on-one | ops/OneOnOnePage.tsx | Card, SectionHeader, Avatar, StatusChip | Done; embedded ScheduleOneOne (meetings/) not touched |
| #/intel/roll-call | ops/RollCallPage.tsx | Card, SectionHeader, Avatar | Done |
| #/intel/skills | ops/SkillsPage.tsx | Card, SectionHeader, Avatar, StatusChip | Done |
| #/intel/ramp | ops/RampPage.tsx | Card, SectionHeader, Avatar | Done |
| #/intel-pay (hub) | pay/Hub.tsx | Card, SectionHeader | Done |
| #/intel-pay/liability | pay/liability/Liability.tsx | Card, SectionHeader, StatTile, Note | Done; bar ticker and tables private |
| #/intel-pay/holdback | pay/holdback/Holdback.tsx | Card, SectionHeader, Avatar, StatusChip, Note | Done; tables private |
| #/intel-pay/wps | pay/wps/Wps.tsx | Card, SectionHeader, Note, StatTile | Done |
| #/intel-pay/slider | pay/slider/Slider.tsx | Card, SectionHeader, StatusChip, Note | Done |
| #/intel-pay/dependants | pay/dependants/Dependants.tsx | Card, SectionHeader, StatusChip, Note | Done |
| #/intel-pay/recurring | pay/recurring/Recurring.tsx | Card, SectionHeader, StatusChip | Done |
| #/intel-pay/lattice | pay/lattice/Lattice.tsx | Card, SectionHeader, StatTile, Note | Done |
| #/intel-pay/travel | pay/travel/Travel.tsx | Card, SectionHeader, StatusChip, Note | Done |
| #/intel-pay/settings | pay/Settings.tsx | Card, Avatar | Done |
| #/intel/alumni | people/Alumni.tsx | Card, SectionHeader, Avatar, StatTile | Done; table private |
| #/intel/concerns (+ id) | people/Concerns.tsx | Card, StatusChip, StatTile | Done; list private |
| #/intel/decisions | people/Decisions.tsx | Card, SectionHeader, StatusChip, Notice | Done |
| #/intel/exit (+ id) | people/Exit.tsx | Card, SectionHeader, StatusChip, Notice, StatTile | Done |
| #/intel/knowledge | people/Knowledge.tsx | Card, SectionHeader, Notice | Done |
| #/intel/pulse | people/Pulse.tsx | Card, SectionHeader, ProgressBar | Done |
| #/intel/report | people/Report.tsx | Card, SectionHeader, Notice | Done |
| #/intel/retention | people/Retention.tsx | Card, SectionHeader, Avatar, StatusChip | Done |
| #/intel/room (+ share) | people/Room.tsx | Card, SectionHeader, StatTile | Done; Viewer and tables untouched |
| #/intel/survey (+ answer) | people/Survey.tsx | Card, SectionHeader, ProgressBar, Notice | Done |
| #/intel/esg | people/Esg.tsx | Card, SectionHeader, Notice, StatusChip | Done |
| #/intel/culture-settings | people/Settings.tsx | Card, SectionHeader, Notice | Done |
| #/intel/emiratisation | workforce/Emiratisation.tsx | Card, SectionHeader, StatusChip, StatTile | Done |
| #/intel/merge (+ merge-shared) | workforce/OrgMerge.tsx | Card, SectionHeader, StatusChip, StatTile | Done |
| #/intel/equity | workforce/PayEquity.tsx | Card, SectionHeader, StatusChip, StatTile | Done |
| #/intel/whatif | workforce/WhatIf.tsx | Card, SectionHeader, StatusChip, StatTile | Done |
| #/intel/settings | workforce/Settings.tsx | Card, SectionHeader | Done |

## Strings

None added. No word-file changes, so English and Arabic are untouched.

## Tests changed

None. Unit and e2e specs checked by the agents match text, roles and headings rather than classes.

## Needed outside the folders (not edited)

- The kit has no Table, Button, Input, Tabs or EmptyArt-in-use component; the old private CSS remains for these. This is a kit gap.
- intel/pay/holdback/HoldBackLines.tsx is used by pay/variable/Statement.tsx and me/MyCommission.tsx; left unchanged, so those pages keep the old block.
- intel/workforce/intel.module.css is shared with emirati and pension pages; only unused classes were removed. Nav tab selection changed for those pages too.
- The audit lists #/intel/settings under governance/SettingsPage.tsx, but the router sends it to workforce/Settings.tsx. The audit row looks wrong.
- Room.tsx has a pre-existing `new Date(ms)` in when(); outside this change, not touched.

## Not verified

- 390 px layout, Arabic (RTL) and dark theme were not checked in a browser.
- Status tone mapping in workforce StatusMark/StateMark and the DraftBoard drag and drop (handlers moved to an inner div) need a human look.
