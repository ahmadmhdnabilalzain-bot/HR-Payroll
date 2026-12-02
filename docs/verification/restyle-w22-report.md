STATUS: NOT DONE: browser checks not run (e2e specs, no-dead-clicks self-tests, phone-no-sideways, screenshots at 1440 x 900 and 390 x 844 with visual review); unit, typecheck and line gates pass.

# Restyle report, w22 (branch claude/restyle-w22)

Base: origin/claude/join-final at e11d7b85. Brief: docs/briefs/RESTYLE.md and RESTYLE2.md on claude/controller-briefs.

## Commits (in order)

| Commit | Folder(s) |
|---|---|
| f92290d8 | intranet |
| e6d0bce5 | exppolicy, calsync |
| cd9db289 | notify |
| 3398180a | monitor, messaging-channel |
| 76e4029f | devices, docgaps |
| 627ad18a | gexport |
| b92ddc46 | mailmerge |

Note: exppolicy with calsync, monitor with messaging-channel, and devices with docgaps were committed together, not one commit per folder as the brief asks.

## Screens

| Screen | File | Kit pieces | Done |
|---|---|---|---|
| #/intranet, /news/<id> | intranet/News.tsx | Card, StatusChip, SectionHeader | Yes |
| #/intranet/directory | intranet/Directory.tsx | Card (container), Avatar 40 | Yes |
| #/intranet/me | intranet/MyEntry.tsx | Person (Card container) | Yes |
| #/intranet/pages (+ view, edit, history) | intranet/Pages.tsx | Card, SectionHeader, Notice | Yes |
| #/intranet/manage (+ new, edit) | intranet/Manage.tsx | Card, StatusChip, Notice | Yes |
| #/exppolicy/breaches, /mine | exppolicy/Breaches.tsx | Card (li), SectionHeader, StatusChip | Yes |
| #/exppolicy/reports | exppolicy/Reports.tsx | ReportPage framed, StatTile | Yes |
| #/exppolicy/setup | exppolicy/Setup.tsx | Card, SectionHeader | Yes |
| #/exppolicy off page | exppolicy/ExpView.tsx | PageHead and one link, unchanged | Not changed (no block to convert) |
| #/calsync, /calsync/mine | calsync/Setup.tsx, MyCalendar.tsx | Card, SectionHeader, StatusChip | Yes |
| #/notify-cards | notify/cards/ChatCards.tsx | PageHead, PageFoot, Empty, Card, SectionHeader, StatusChip | Yes (requester avatar not added, see gaps) |
| #/notify-email/mailbox | notify/email/Mailbox.tsx | Card (li container), Banner | Yes |
| #/notify-email/mine | notify/email/View.tsx, MyEmail.tsx, common.tsx | Block (Card + SectionHeader) | Yes |
| #/notify-email/settings | notify/email/SetupEmail.tsx | Card, StatusChip | Yes |
| #/monitor | monitor/ErrorsPage.tsx, Tabs.tsx | Card, SectionHeader, PageHead | Yes |
| #/monitor/rules | monitor/RulesPage.tsx | Card, StatusChip | Yes |
| #/monitor/uptime | monitor/UptimePage.tsx | Card, StatusChip | Yes |
| #/messaging, /messaging/log, /messaging/setup | messaging-channel/*.tsx | Card, SectionHeader, StatusChip, Avatar, Empty | Yes |
| #/devices | devices/Registry.tsx | FilterList, flat StatTile, StatusChip | Yes |
| #/devices/match | devices/Match.tsx | Card, SectionHeader, Avatar | Yes |
| #/devices/new, /device/<code> | devices/DeviceForm.tsx | flat StatTile, Card | Yes |
| #/devices/import | devices/Import.tsx | Card | Yes |
| Register tab | devices/RegisterTab.tsx | Card | Yes |
| devices pick and decline sheets | devices/Sheets.tsx | none | Not done (forms inside the shared Sheet template, no kit form field) |
| #/docgaps | docgaps/Missing.tsx, Team.tsx | Card, StatTile, Avatar | Yes |
| #/docgaps/mine | docgaps/Mine.tsx | StatTile, Card informational | Yes |
| #/docgaps/rules | docgaps/RulesPage.tsx | Card, tinted Card | Yes |
| #/ledger/export | gexport/ExportPage.tsx | flat StatTile | Yes |
| #/setup/erp/gl, /erp | gexport/Accounting.tsx, ErpNote.tsx | Card | Yes |
| #/ledger/feed | gexport/feed.ts | none (data only) | No UI to restyle |
| #/mailmerge, /bulk, /batches | mailmerge/*.tsx | Card (mailmerge/Card.tsx folded in and deleted), SectionHeader | Yes |
| demo pages (desk/access, desk/bonus, desk/safety, it/requests, pay-run/more/sandbox, hirepol/check, me/tasks, time-off/tasks) | demo/ has state and data only, no UI | none | Not in this branch: rendered by desk, it, pay, hirepol and other folders owned elsewhere |

## Strings

None changed or added in any folder. One structural order change: in the breach claim header, the count now comes before the amount (SectionHeader puts count before sub).

## Tests

No test was edited. The unit tests for the folders were run and pass.

## Gates (controller run)

- `pnpm -r typecheck`: exit 0
- `pnpm lines`: exit 0
- Unit tests: intranet (35), exppolicy, calsync, notify, monitor, messaging, devices, docgaps (145), gexport and mailmerge (60): all pass

## Not run

- `node scripts/e2e-shard.mjs serve` and the e2e specs for these pages (desktop and phone)
- e2e/phone-no-sideways.spec.ts on the phone project
- no-dead-clicks self-tests on desktop
- Screenshots at 1440 x 900 and 390 x 844 under docs/design/visual-v2/restyle/w22/, and visual review
- Arabic (right-to-left) check in a browser
- ui-conformance rows: the baseline has no rows for these screens, so no row was updated

## Gaps and things outside these folders

- Requester avatar in the chat-card waiting list: PendingDecision has no employee id (notify/cards/pending.ts, outside this brief's edit set).
- Sheets (devices): no kit form-field component.
- Tabs: no link-based tab strip in the kit; monitor tabs keep anchor markup and use tokens.
- Empty: its default kicker is a string the page does not own; used only where already in use.
- ReportPage (ui/templates): a framed figure with an explanation makes a non-flat StatTile whose control sits inside it; a flat or container option would make that explicit. Check the dead-click result on #/exppolicy/reports.
- --font-mono is not defined in theme/tokens.css (monitor and messaging mono class falls back).
- intranet worker reported long lines in intranet/words.ts and areas.ts, which it says predate its changes. `pnpm lines` still exits 0, so the gate does not flag them; not investigated further.
- messaging-channel/SetupPage.tsx imports RUN from ledger/sources (data, import pre-existed).

## Not done in this session

Everything in "Not run" above, and the three demo-page owners listed. The brief needs those checks before this branch can be called DONE.
