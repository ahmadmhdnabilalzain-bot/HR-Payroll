STATUS: NOT DONE: e2e, no-dead-clicks, phone and desktop browser checks and screenshots were not run

# Restyle r7a report (Visual v2)

Branch: claude/restyle-r7a. Base commit: a8cfc09f.

## Folders (4 of 4 restyled, unit-verified; browser checks outstanding)

| Screen (page address) | File(s) | Kit template and components | Done |
| --- | --- | --- | --- |
| #/demo-connectors | demo-connectors/ListPage.tsx, demo-connectors.module.css | PageHead, Card, StatusChip (quiet), RowLink rows | Yes (look only) |
| #/demo-connectors/<id> | demo-connectors/ConnectorPage.tsx | Card, SectionHeader, StatTile, Empty (compact) | Yes (look only) |
| #/demo-connectors/<id>/map | demo-connectors/MapPage.tsx | Card | Yes (look only) |
| #/demo-connectors/<id>/runs | demo-connectors/RunsPage.tsx | Card, Empty | Yes (look only) |
| #/setup/connectors | connectors/ListPage.tsx, Outbox.tsx | Card (container), Card (informational), StatusChip, RowLink | Yes (look only) |
| #/setup/connectors/<id> | connectors/DetailPage.tsx, MappingPanel.tsx, RunPanel.tsx, ImportPanel.tsx | Card, SectionHeader, StatTile (flat), StatusChip, Banner (new) | Yes (look only) |
| connectors logs | connectors/Logs.tsx | Card (informational), SectionHeader, StatusChip | Yes (look only) |
| #/notice-channels | notice-channels/MyPage.tsx | Card, SectionHeader, StatusChip | Yes (look only) |
| #/notice-channels/setup | notice-channels/SetupPage.tsx | Card, SectionHeader | Yes (look only) |
| #/notice-channels/log | notice-channels/LogPage.tsx | Card, SectionHeader, StatusChip | Yes (look only) |
| #/fin-switch | finswitch/Switches.tsx, Switches.module.css (new) | PageHead, Card, IconChip, StatusChip, SectionHeader, Button, Empty | Yes (look only) |

Finance switch-off path: finswitch/Gate.tsx and the NotOn page are not edited. FinGate still returns NotOn with the same props. A temporary render test confirmed it hides children while the switch is off; that test was deleted afterwards.

## Strings added

None. No visible text changed.

## Tests changed

None. Every existing assertion was kept.

## Outside the four folders (needed, not edited)

- ui/templates/Empty always shows a "Nothing here" kicker when none is given. demo-connectors passes an empty kicker, which leaves an empty span. A template option to omit the kicker would be cleaner.
- Kit has no Table, Field, or list-row primitive. notice-channels and connectors keep ledger classes (l.table, l.input, l.field, l.list) for those parts.
- theme/tokens.css does not define --color-muted or --radius-md. connectors stopped using them.

## Visible size changes to review

- Empty states now render with the kit Empty heading (22 px). This is a token size, but it is larger than the old note.
- Count and kept-total tiles in demo-connectors use non-flat StatTile, because each holds an explain button.
- The on-switch in the demo-connectors map table is accent-filled instead of black.

## Checks (real exit codes)

- `pnpm -r typecheck`: exit 0.
- `pnpm lines`: exit 0, "line length ok (max 80)".
- Unit tests, combined run over connectors, notice-channels, notices, clock-notice, finswitch, feature-switch, b8-switch, tokens, ui-conformance and leak-routes: 22 files passed, 239 tests passed, exit 0.
- Each folder's agent also reported passing unit runs for its own tests (demo-connectors 99 tests, connectors 109, notice-channels 104, finswitch 145, with overlap).
- ESLint: not run. The repo has no ESLint config.

## Not done

- e2e specs for the restyled pages (desktop and phone), the phone no-sideways-scroll spec, and the no-dead-clicks self-tests were not run.
- The golden shard was not run.
- ui-conformance baseline rows were not updated, and the conformance command was not run.
- Screenshots at 1440 x 900 and 390 x 844 were not taken, so 390 px stacking, Arabic RTL and focus order are checked by reading the CSS only.
- The demo-connectors WIP commit (aaed0fb6) was pushed before verification. Its message says "unverified". The later checks above cover that code.

## Commits

- aaed0fb6 WIP restyle demo-connectors (superseded by verification above)
- 69d56a1f connectors
- b171cced notice-channels
- 14549577 finswitch
