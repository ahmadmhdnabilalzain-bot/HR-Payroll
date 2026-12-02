STATUS: NOT DONE: no-dead-clicks run has 2 failures outside engage and no summary line; poll page and report-post not shot; ui-conformance rows not updated.

# Restyle report, ID r2b (branch claude/restyle-r2b, base a8cfc09f)

Folders owned: apps/web/src/engage, page files not already in
origin/claude/v2-integration. These are the points, polls and xtra page files.
Top-level engage files already exist on v2-integration and were left alone.

Folders done: 3 of 3 (xtra, polls, points), one commit each, pushed.

| Screen (address) | File | Kit used | Done |
|---|---|---|---|
| #/engage/points, #/engage/redeem, #/engage/rewards, #/engage/points-report | points/PointsRoute.tsx | Card, SectionHeader, StatTile flat, StatusChip | yes |
| report post (on praise posts) | points/ReportPost.tsx | Card (flat, container) | yes, not seen on a demo post |
| #/engage/polls | polls/PollList.tsx | StatusChip | yes |
| #/engage/poll/<id> | polls/PollPage.tsx | Card, SectionHeader, StatTile flat, StatusChip | code yes, NOT screenshotted (no demo poll) |
| #/engage/poll-builder | polls/PollBuilder.tsx | Card (flat, container) | yes |
| #/engage-extras (Setup) | xtra/Switches.tsx | Card, SectionHeader | yes |
| polls/PollsRoute.tsx | no change needed | - | n/a |

Shared pieces kept as they are (not in my folders to edit): Page, NotAvailable,
Problems and Bar from engage/parts.tsx; engage.module.css.

New CSS: points/points.module.css (figures grid; stacking of row words)
and xtra/xtra.module.css (stacking of log rows). Tokens only.

Strings added: none. Every visible string is unchanged.

Tests changed: none. No unit test, e2e spec or golden was edited.

Behaviour: unchanged in code (handlers, guards, validation, audit, routes).

Visible changes to check:
- StatTile flat puts the label above the value; Strip had the value first.
- Status chips replace pills and show an icon.
- Some rows gain a tone (attention on open or signed-off items).

Outside my folders: none needed.

Not verified:
- ui-conformance rows (no conformance command run for these routes; no
  engage points/polls rows exist in the baseline).
- no-dead-clicks: the desktop run shows 80 passing results and 2 failures,
  both in groups outside engage (dedbasis+dimport+directory-sync+doc+docgaps+docread+einvoice,
  "nothing that looks pressable" and "every link opens a page"). The log has no summary line. Not checked against the base commit.

Exit codes:
- pnpm -r typecheck: 0
- pnpm lines: 0
- vitest, 9 engage and leak-related files: 161 passed (first pass);
  5 engage files after the CSS fix: 105 passed
- e2e engage-extras, engage, phone-no-sideways (desktop and phone, own preview on :4300): 80 passed
- e2e no-dead-clicks (desktop): see above, not clean

Screenshots (docs/design/visual-v2/restyle/r2b/, JPEG quality 70, 1440x900 and 390x844):
- engage-extras-{1440x900,390x844}.jpg
- points-{1440x900,390x844}.jpg
- points-report-{1440x900,390x844}.jpg
- redeem-{1440x900,390x844}.jpg
- rewards-{1440x900,390x844}.jpg
- polls-{1440x900,390x844}.jpg
- poll-builder-{1440x900,390x844}.jpg

Each was looked at. Fixed during review: row words ran together (added stacking
and a gap before status chips); polls switch shot timing.
