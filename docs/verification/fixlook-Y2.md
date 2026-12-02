STATUS: NOT DONE: 6 of 10 fault rows fixed; the 2 settlement rows and the 2 Arabic rows need changes outside my folders (see below). Minor rows not taken.

Branch: claude/fixlook-y2. Base: origin/claude/design-joined-c (1c2e53c7).
Scope: BLOCKER and MAJOR rows of look reports P5, P6, P7 (second pass). Rows that match a P1..P4 row at the same address and width: none, so nothing was left to Y1.

| Page | Width | Scout's words | Verdict | File changed |
|---|---|---|---|---|
| #/people/emp-001 (equipment) | 1440 | P5: "Old: 7 years" badge overlaps the laptop name and is clipped | Fixed. Checked live before and after: the notice now sits under the row text. | src/it/Equipment.tsx, src/it/equipment.module.css (new) |
| #/people/emp-002 (equipment) | 1440 | P5: same overlap and clip | Fixed. Checked live after the fix. | same |
| #/people/emp-003 (equipment) | 1440 | P5: same overlap and clip | Fixed by the same shared component. Captured after the fix, not viewed by eye. | same |
| #/people/emp-001 (equipment) | 390 | P7: text runs under the tag and button; tag sits on the serial line | Fixed. Checked live at 390 before and after; no sideways scroll. | same |
| #/people/emp-003 (equipment) | 390 | P7: same, tag on the serial line | Fixed by the same component. Not separately viewed at 390. | same |
| #/directory-sync/setup | 390 | P6: words break mid-word ("Depart-ment", "Manage-r", seat keys) | Fixed: table cells use break-word, so columns no longer shrink below a word. Checked at 390 and 1440. | src/directory-sync/sync.module.css |
| #/pay-run/settlements/emp-001 | 1440 | P5: "No such settlement" from a link in the walk list | Not fixed. Live check still shows "No such settlement". The link comes from src/bulkexit/Resettle.tsx; the page reads usePay().settlements (src/pay/Settlements.tsx), built from packages/demo-data finalSettlements. Root cause not found. Needs a look in pay/ and packages/demo-data (outside my folders). | none |
| #/pay-run/settlements/emp-003 | 1440 | P5: same | Not fixed, same cause. | none |
| #/setup/structure/documents (Arabic) | 1440 | P7: UI copy stays English ("Reminders at 90 and 30 days before it ends", "No end date to track", "All staff. No copies on file") | Not fixed. The text is English display strings from packages/demo-data/src/wpd-structure.ts (about line 130), not from a page file or i18n. Needs Arabic in the demo data (outside my folders). | none |
| #/setup/migration/fields (Arabic) | 1440 | P7: helper text stays English ("Matches the door badge.", "Helps plan branch cover.") | Not fixed. Strings come from packages/demo-data/src/wpe-payroll-extras.ts (about line 792), same cause. | none |

Cause in a shared file, written up and not edited: none of the fixed rows needed a shared file. The MAJOR rows for settlements and the Arabic copy need changes in packages/demo-data and pay/, which I may not edit.

MINOR rows (P5, P6, P7): not taken, because the time went to the MAJOR rows.

Coverage notes: P5 and P6 scouted only part of their slices (P5 desktop 0 to 185; P6 routes 0 to 71), so faults on routes they did not view were not in my list. I did not look for them.

Checks (real exit codes):
- pnpm -r typecheck: exit 0 (log /tmp/y2-tc.log)
- pnpm lines (from repo root; "pnpm lines" is not defined inside apps/web): exit 0, "line length ok (max 80)"
- apps/web: npx vitest run tests/unit/directory-sync.test.ts tests/unit/it-requests.test.ts: exit 0, 2 files, 27 tests passed
- No unit test or golden file was changed. No allow-list or baseline entry was added. Screenshots are not committed.

Preview server: built and served on E2E_PORT=4273 for my own checks; stopped at the end.
