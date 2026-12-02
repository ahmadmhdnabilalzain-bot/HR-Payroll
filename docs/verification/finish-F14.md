STATUS: NOT DONE: e2e specs and the no-dead-clicks self-tests were not run (only unit tests, typecheck, lines and screenshots); the ui-conformance ratchet fails on the base commit too (see below).

# Finisher F14: restyle report

Branch `claude/finish-f14`, base `origin/claude/design-joined-c`.

## Folders

| Folder | Class before | Class after (script) | Pages looked at (1440 and 390) | What is still old and why |
|---|---|---|---|---|
| runkey | MIXED | NEW | #/runkey | Nothing private left. Removed `.card [data-compact] { box-shadow: none }` (no-op: the shared empty state has no shadow). |
| sales | MIXED | NEW | #/sales, #/sales/customers | Overview figures now StatTile links (were private `.tile` boxes). Input fill to surface-2. Dead `.pick` rules removed. Form fieldsets (`.lineBox`) keep their hairline; not a card. |
| second-step | MIXED | NEW | #/second-step | Input fill to surface-2. Sign-on figures and refusals unchanged. |
| selpay | MIXED | NEW | #/selpay | Choice boxes use divider-strong and surface-2; the note is a flat informational Card; RunNote (link) is a container Card, SlipNote an informational Card. Money unchanged. |
| sso | MIXED | NEW | #/setup/access/sso (feature off, shows gate) | Account picker is a set of `aria-pressed` buttons; no kit piece is a selectable card, so it keeps a styled button on surface-2. Sign-on refusals unchanged. |
| streaks | MIXED | NEW | #/streaks | Row divider to the divider token. |
| suspension | MIXED | NEW | #/suspension, #/suspension/person/emp-017 | Inputs to surface-2; dead `.letter` rule removed. |
| taxreturns | MIXED | NEW | #/taxreturns | Active tab lost its raised shadow (surface-2 only); table header and fields to surface-2. |
| tempstaff | MIXED | NEW | #/tempstaff | Tab borders to divider-strong and transparent resting fill; input fill to surface-2. |
| time | MIXED | NEW | #/time-off/register, #/time-off/today | Day lists wrapped in kit Card (pad none, container) in Overtime.tsx and Register.tsx (5 lists). Roster shift links: content in a flat Card. Grid, week row, key cells and today edge moved to tokens (inset edge is a border, not a shadow). |
| timeoff | MIXED | NEW | #/time-off | Request sheet is still its own dialog (not the shared Sheet template: its labels, ids and leave animation differ and changing them would change behaviour). Its private surface is now --color-raised, shadow removed, scrim on ::backdrop as the shared template does. |

Class before/after are from `modaudit.py` (before: all 11 MIXED, each with one CSS file holding old card styling; after: all 11 NEW).

## Checks (real exit codes)

- `pnpm -r typecheck`: exit 0
- `pnpm lines`: exit 0 (line length ok, max 80)
- Unit batch 1 (runkey, runkey-hook, sales-render, sales-rules, second-step-rules, second-step-render, selpay, selpay-render, sso-security, sign-in-gate, c4-sso-flow, sso-flow, streaks, b6-refusal): exit 0, 14 files, 220 tests passed.
- Unit batch 2 (suspension, taxreturns, tempstaff, time-data, shifts, schedule, walkfix-12 x3, clock-geo-security, time-finish, phone-round, people-timeoff, leave-eligibility, desk-paste, ui-conformance): exit 1. 19 files passed; `ui-conformance.test.ts` failed 2 tests: "no new loading state" (setup/migration/Fields.tsx:69) and "baseline only shrinks" (stale `suspense` entry). The same two tests fail on the base commit (checked with a stash), so they are not caused by this work. I did not edit the baseline.
- Unit batch 3 (kernel-registry, module-boundary, devices, intel-oneone, manager-home-decisions, readersync, desk-focus, insights-connect, home-inbox, esign-d5, leak-routes, sec4-switch-undo, books-opening, feature-switch-state, seat-switch-in-page, b3-switch-unified, sign-in-secrets, support-role-sweep, module-state): exit 0, 19 files, 256 tests passed.
- Not run: the e2e specs that cover these pages, phone-no-sideways spec, no-dead-clicks self-tests, the golden shard, and the ui-conformance e2e spec. These need an e2e run on this branch before the report can say DONE.

## Screenshots

Preview server on port 4321 (not 4173); stopped after. Screenshots taken at 1440x900 and 390x844 for all 14 routes, looked at (sales, time register, selpay, tempstaff, timeoff, selpay phone). No sideways overflow at 390 on any route; no page errors. Screenshots are kept out of the repo, not committed.

## Strings

No visible strings added, removed or changed.

## Tests changed

None.

## Outside my folders

None edited. Shared pieces (ui/kit, ui/templates, shell) were read only. The conformance baseline and latest.json were not changed.
