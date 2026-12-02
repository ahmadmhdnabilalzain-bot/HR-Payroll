STATUS: NOT DONE: e2e specs (desktop, phone, no-sideways, dead-clicks),
screenshots at 1440 and 390 px, and conformance rows were not run.

# Restyle w06 report (setup folders a to m, except setup/access)

Branch claude/restyle-w06, base origin/claude/join-final (a8cfc09f).
Join-final was re-checked after the work: no new commits, no merge needed.

## Folders (one commit each, in alphabetical order)

| Folder | Commit | Screens | Kit pieces used | Done |
| --- | --- | --- | --- | --- |
| setup/auditor | 204ab1e4 | #/setup/auditor | Card, SectionHeader, StatTile flat, StatusChip, PageHead, PageFoot | Yes |
| setup/erp | 664a78a3 | #/setup/erp/erp, #/setup/erp/gl, teams card | Card, SectionHeader, StatusChip, KitIcon, PageHead, PageFoot | Yes |
| setup/home | a868966b | #/setup | Card, SectionHeader, StatusChip (already on kit) | Yes (two CSS edits) |
| setup/migration | 3aa8fc3b | #/setup/migration/parallel, #/setup/migration/fields | Card, SectionHeader, StatTile flat, PageHead, PageFoot, Empty, CellView | Yes |
| setup/more | c5caa3f7 | #/setup/more/calendar, email-in, whatsapp | Card, SectionHeader, StatusChip, LinkItem, PageHead, Sheet | Yes |
| setup page files (Setup.tsx, wait.tsx, module.ui.tsx) | none | router and loading fallback only | none | No visual markup; nothing to restyle |

## Strings
None added, changed or removed. text-changes.md not edited.
Golden files not touched.

## Tests changed
None. Checked: tests/unit route-guard, connect-state, setup-home, setup-access,
setup-structure, setup-rules, audit-room-wp22, erp-it-mask, boundaries,
module-state, tokens. 11 files, 66 tests, all pass.

## Outside my folders (not edited)
- ui/templates/SettingsPage.tsx is still used by about 15 other screens; its
  conversion belongs to its own pass.
- ui/templates/RecordTabs.tsx and templates.module.css keep the old tab chrome.
- reports/inspection/audit.module.css is still used elsewhere. The auditor page
  no longer imports it.
- auditor still imports the AuditData type and useAuditDataSoft from
  reports/inspection (logic, not style). Moving them needs a change outside
  my folder.
- Shared Sheet, Empty, DownloadData and button.module.css keep their old look.
- ui/RowLink.module.css adds its own hover and focus on LinkItem rows.

## Behaviour notes
- migration/Parallel: ReportPage's entrance and reveal animations are dropped
  on this screen. The header actions (PDF, print, share, CSV) are reproduced.
- more/Connect and erp/Erp: they no longer render SettingsPage. Their rows,
  edit sheet, error alert, change log and canEdit gate are reproduced with the
  same logic. erp's onSave is always passed; the sheet opens only for canEdit
  seats, as before.
- erp Teams card: the buttons that looked clickable but did nothing are now
  plain muted text.

## Checks run (real exit codes)
- pnpm -r typecheck: exit 0 (after each folder)
- pnpm lines: exit 0 (after each folder)
- vitest, the 11 files above: exit 0

## Not done
- e2e specs (desktop, phone, phone-no-sideways, no-dead-clicks): not run.
- Screenshots at 1440 x 900 and 390 x 844 under docs/design/visual-v2/restyle/w06/: not taken.
- ui-conformance rows: not updated (no measures taken).
- Arabic and dark-theme visual check: by reading only.
