STATUS: NOT DONE: e2e, phone and desktop screenshots and the no-dead-clicks self-tests were not run; look-only restyle is committed for all five folders.

Base: origin/claude/join-final at a8cfc09f (no later join-final commits at the time of writing).

| Folder | Commits | Status |
|---|---|---|
| time/ | aece0a77 | Restyled (kit Card, SectionHeader, StatusChip, Money masking kept). Unverified visually. |
| timeoff/ | 22480a2f (WIP), feaba00b | Restyled: header, stat tiles, request list, team calendar, request sheet summary. Sheet shell open/close untouched. |
| compoff/ | 383893cd | Restyled: comp-off and person pages, stat tiles, avatars, chips, HR forms. |
| leaveadv/ | 5b499b3a | Restyled (kit Card, headers, chips). Unverified visually. |
| midmonth/ | 0e8cf1a7 | Restyled (kit Card, header). Unverified visually. |

Checks (on final tree): pnpm -r typecheck exit 0; pnpm lines exit 0; vitest on the 23 unit files covering the five folders: 343 tests passed. No unit test was changed.

Gaps needing a decision outside the folders:
- ui/kit/icons.ts has no close (X) icon; the request sheet close button still uses ui/Icon name="x".
- The request sheet shell is the old dialog; ui/templates/Sheet.tsx would change its open/close behaviour.
- TeamCalendar chevrons use ui/Icon (KitIcon does not mirror in RTL).
- compoff person page explain drawer uses ui/Drawer (not a kit component).
- apps/web/src/meetings/MonthMeetings.tsx imports timeoff.module.css and reads s.filter, which that file does not define (pre-existing).

Not done: e2e specs for these pages (desktop and phone), phone-no-sideways spec, screenshots at 1440x900 and 390x844 under docs/design/visual-v2/restyle/w11/, conformance rows, and a second merge of claude/join-final for its behaviour changes (none had landed at the time of writing).
