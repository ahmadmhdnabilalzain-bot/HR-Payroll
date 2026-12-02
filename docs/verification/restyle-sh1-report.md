STATUS: NOT DONE: Pay tab strip not checked on screen (Pay's tab pages were not shot; the Pay landing is the pay-run step page, which has no tab strip)

Branch: claude/restyle-sh1, base claude/join-final a8cfc09f (no newer join-final head at merge time; merge was a no-op).

## Scope (sh1, shell pieces only)
| Piece | File | Done |
|---|---|---|
| Group tabs, one row + More | shell/GroupTabs.tsx, GroupTabs.module.css, shell/tabFit.ts | yes |
| Top bar and phone bottom bar (look only) | shell/TopBar.module.css | yes (CSS only) |
| Rail (look only) | shell/Rail.module.css | yes (CSS only) |

No TSX markup or logic changed in TopBar.tsx or Rail.tsx. Labels, targets and order unchanged.

## GroupTabs behaviour
- Every tab is measured once in a hidden copy of the row; tabFit.ts decides the split at the row's width.
- Wide (>= 760 px): tabs that fit show on one line; the rest fold into "More". The current tab always shows, marked aria-current.
- "More" is a disclosure button; its links are real links; Esc closes and returns focus.
- Phone (< 760 px): the whole row scrolls sideways inside its own box; the current tab is scrolled into view; the page does not scroll sideways.

## Strings added (EN and AR)
- shell.groupMoreHidden: "More: {count} hidden" / "المزيد: {count} مخفي" (Arabic marked NEEDS NATIVE REVIEW in the file's existing header).

## Tests
- Added: apps/web/tests/unit/group-tabs-fit.test.ts (fit rule; every Pay, People and Setup tab is shown or under More and none clipped, at four row widths and for every role; More string present in both languages). Widths in this test are estimated from label length; real widths are checked by the screenshots only.
- Unchanged and passing: group-tabs.test.ts, shell-pill-docked.test.ts, tokens.test.ts.

## Checks (exit codes)
- pnpm -r typecheck: 0
- pnpm lines: 0 (max 80)
- vitest (group-tabs-fit, group-tabs, tokens, shell-pill-docked): 0, 21 passed
- e2e phone-no-sideways.spec.ts + arabic-rtl.spec.ts, phone and desktop projects: 82 passed, 0 failed
- e2e nodead-home shard: passed 7 (skipped 7 are the shard's own skips)
- Not run: no-dead-clicks desktop self-test; dark theme; the full e2e golden shard.

## Screenshots (docs/design/visual-v2/restyle/sh1/, JPEG q70, each under 100 KB)
home-en-1440x900.jpg, home-ar-1440x900.jpg, home-en-390x844.jpg, home-ar-390x844.jpg,
people-en-1440x900.jpg, people-ar-1440x900.jpg, people-en-390x844.jpg, people-ar-390x844.jpg,
pay-en-1440x900.jpg, pay-ar-1440x900.jpg, pay-en-390x844.jpg, pay-ar-390x844.jpg

What the screenshots show: People at 1440 has one tab row with More at its end; Arabic 1440 mirrors it (More at the start of the line); phone People scrolls the row inside itself; no sideways page overflow in any shot.
Pay shots show the pay-run review step, which has no tab strip (by design: OWN_STEPS in GroupTabs.tsx). The Pay tab strip on a Pay tab page was not shot, so its on-screen look is not verified.

## Outside my folders
- None needed.

## Known gaps
- Pay tab strip not seen on screen (see status).
- Dark theme not checked.
- Conformance rows not updated (the shell is not a routed screen).
