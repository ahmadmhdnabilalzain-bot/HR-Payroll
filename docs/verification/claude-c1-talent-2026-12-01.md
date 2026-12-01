# claude/c1-talent, 1 Dec 2026: talent rows 1 to 3

## Built
1. Succession planning (talentx/succession): impact of loss per critical
   role; development action and due date per successor; readiness bands
   "Ready now", "1 to 2 years", "3+ years" (plus "Emergency cover");
   bench strength by department on the map and the report; nine-box
   placement per successor from review360 (linked, not invented); report
   and its PDF include bench by department and successor actions.
   Routes: #/talent-succession/map, role/<key>, person/<id>, report.
2. Talent pools (same module): review date per pool with an overdue flag
   against the demo's today; requisition panel listing pool members ranked
   by skills and grade (talentx/succession/match.ts, ReqPool.tsx, one
   import in recruiting/panels/ReqPanel.tsx). Visible HR and GM only.
3. Development plans (talentx/devplan, new): goals, competencies, dated
   actions (course, mentoring, stretch), check-ins, manager and employee
   sign-off (final once both sign). Routes: #/talent-devplan/list,
   #/talent-devplan/person/<id>. Links from appraisal Result.tsx and
   career lattice Lattice.tsx, shown only when the switch is on. PDF via
   the shared writer.

## Switches
- succession and devplan are OFF by default (talentx/switch/mirror.ts).
- assess, verify, payprop stay ON (owner ruling 24dm, unchanged).

## Tests
- tsc --noEmit: exit 0.
- vitest: talentx-devplan, talentx-succession, leak-routes, switch,
  module-state, kernel-registry all pass.
- Playwright (own port 4411, workers=1, trace off): talentx-succession,
  talentx-devplan: 12 of 12 desktop, phone run of the same specs and
  talentx-switch passed after the switch spec was updated.
- Shard verify: exit 0 with talentx-devplan added to people.json.

## Golden (not edited; controller to regenerate with figure proof)
golden-text for hr and gm fails with these changes only:
- Removed (succession off): "Succession report", "Succession",
  "Talent pools" (several occurrences each).
- Added: "Development plans"; its description line; "Switch on"; the
  Setup lede "Optional features. Each is off until HR or the General
  Manager switches it on. Switching one off hides its pages and keeps
  everything entered."
No headline figure line changed.

## Leak routes
Regenerated with LEAK_ROUTES_WRITE=1. talentx-succession.json removed
because its routes are hidden while the switch is off, so the leak scan
no longer walks succession pages in the default demo. Restoring coverage
needs a leak run with the switch on.

## Not done / for decision
- Pools are HR and GM (as succession), not HR only as the brief said.
- Nine-box exists in review360 and is linked; no new nine-box built.
- Figures of headline and golden regeneration are the controller's.
- Background verification and job board rows are out of scope.
