STATUS: NOT DONE: partial. 4 of 6 folders finished at look level; 2 partial; no e2e, no screenshots, no join-final merge.

Base: origin/claude/join-final at a8cfc09f. Branch: claude/restyle-w07.
Scope: apps/web/src/setup folders n to z, excluding security:
privacy, rule-change, rules, signing, structure, wps-route.

| Screen (page address) | File | Kit / shared pieces | Status |
| --- | --- | --- | --- |
| #/setup/privacy/register, requests, run, settings | privacy/*.tsx | FilterList, SettingsPage (shared), Status to StatusChip | Done (look) |
| #/setup/privacy/removal | privacy/Removal.tsx | Card, SectionHeader, PageHead | Done (look) |
| #/setup/rule-change | rule-change/RuleChange.tsx | Card, SectionHeader, StatusChip, ReportPage framed | Done (look) |
| #/setup/rules/leave, hours, holidays, end-of-service, deductions, wps, company | rules/RuleSettings.tsx | PageHead, PageFoot, Card, SectionHeader, LinkItem | Done (look) |
| #/setup/rules/packs, packs/<id> | rules/RuleList.tsx, RuleRecord.tsx | Card, StatusChip, StatTile flat, shared Empty, Sheet | Done (look) |
| #/setup/rules/calendar | rules/PayCalendar.tsx | Card, StatusChip | Done (look) |
| #/setup/structure/checklists, exemptions, holidays, jobs, kpis, letters, sign-off | structure/*.tsx | Card, StatusChip, FilterList, MonthCalendar (shared) | Done locally |
| #/setup/structure/grades | people/team/Grades.tsx (outside) | not done | NOT DONE: outside folder |
| #/setup/structure/devices | structure/Devices.tsx; clock/AttendanceNotice.tsx (outside) | StatusChip | NOT DONE: outside folder |
| #/setup/structure/documents | structure/Documents.tsx | SettingsPage (shared) | NOT DONE: shared template |
| #/setup/who-signs (edit) | signing/WhoSigns.tsx, signing.module.css | Card, SectionHeader, Timeline | Done (edit view) |
| #/setup/who-signs (list) | signing/WhoSigns.tsx | FilterList (shared) | NOT DONE: shared template |
| #/setup/request-templates (edit) | signing/Templates.tsx | Card, StatusChip | Done (edit view) |
| #/setup/request-templates (list) | signing/Templates.tsx | FilterList (shared) | NOT DONE: shared template |
| #/setup/wps-route | wps-route/WpsRoute.tsx | PageHead, Card, SectionHeader, Empty; radio rows in module CSS | Done (look) |

Strings added: none. No visible wording changed.

Tests changed: none. No unit test matched old class names or markup.

Needed outside the folders (not edited):
- ui/templates FilterList, RecordTabs, SettingsPage, MonthCalendar, PageHead still carry the old look.
- people/team/Grades.tsx and clock/AttendanceNotice.tsx.
- ui/templates form field class and ui/button.module.css have no kit equivalent.
- Kit has no list, table, radio, button, search icon or EmptyArt export.

Exit codes (controller tree, last run):
- pnpm lines: 0
- apps/web tsc --noEmit: 0
- vitest: per-folder runs by the agents, all exit 0 (rule-change, privacy, wps-route, structure, signing, rules).

Not run: e2e specs, phone-no-sideways, no-dead-clicks self-tests, screenshots at 1440x900 and 390x844, conformance baseline update, join-final merge.

Screenshot file names: none yet (docs/design/visual-v2/restyle/w07/ not created).
