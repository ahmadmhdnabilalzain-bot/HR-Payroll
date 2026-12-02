STATUS: DONE

Restyle report for ID r4a (branch claude/restyle-r4a, base a8cfc09f).
Owned folders: apps/web/src/readersync, apps/web/src/mileage.

| Screen (page address) | File(s) | Kit template and components used | Done |
|---|---|---|---|
| #/readers (switch wall, read-only or switch-on card) | readersync/ReaderView.tsx | PageHead (shared), Card (container or informational) | Done |
| #/readers, IT health tile | readersync/Health.tsx | Card as section (container), SectionHeader level 2, KeyValues (shared) | Done |
| Person register tab, reader punches | readersync/RegisterTab.tsx | Timeline (dense, items informational), IdCard icon from ui/kit/icons | Done |
| #/readers/runs, #/readers/runs/<id> | readersync/Runs.tsx, RunRecord.tsx | FilterList, RecordTabs, KeyValues (shared templates, unchanged) | Done (no change needed; shared templates already on kit) |
| #/mileage/setup | mileage/Setup.tsx | PageHead (shared), Card (container for form; informational for connector and versions), SectionHeader level 2, StatusChip (attention and critical), ui/Button | Done |
| Mileage claim sheet (My expenses) | mileage/MileageClaim.tsx | StatTile flat (total), StatusChip attention (no-rate note, distance flag), Sheet and f.* (shared) | Done |

Strings added: none. No visible text changed. Arabic and English wording untouched; text-changes.md not edited.

Tests changed: none. No test was weakened, skipped or deleted; no allow-list or golden file touched.

Styles removed: readersync .tile, .h2, .raw (unused); mileage .warn, .flag, .total, .error (replaced by kit StatusChip and StatTile). Added: mileage .note (status line wraps at 390 px), input full width inside the card at 390 px.

Needed outside owned folders: nothing.

Not done:
- Conformance rows (apps/web/tests/unit/ui-conformance.baseline.json and docs/verification/ui-conformance.latest.json, rows "#/mileage/setup" and "#/readers") were not updated. `pnpm ui:conformance --hash` and `--only` both audited 0 screens here, and the full 599-route run did not finish within the foreground window, so no measured values were available. Rows left as they are.
- Dark theme and Arabic (RTL) were not checked visually. Screenshots are English, light theme only.
- KeyValues figures in the health tile were kept (shared template) rather than StatTile.

Exit codes:
- pnpm -r typecheck: 0
- pnpm lines: 0
- cd apps/web && pnpm vitest run tests/unit/readersync.test.ts tests/unit/mileage.test.ts tests/unit/style-rules.test.ts tests/unit/rtl-css.test.ts tests/unit/type-scale.test.ts: 0 (82 tests, 5 files). The wider set including ui-conformance.test.ts: 0 (88 tests, 6 files).
- e2e desktop, e2e/mileage.spec.ts and e2e/reader-sync.spec.ts: 5 passed (first run), then mileage 3 passed and reader-sync 2 passed on a fresh build.
- e2e phone, mileage, reader-sync and phone-no-sideways (390 px and 375 px, en and ar): 29 passed on the final build.
- pnpm ui:conformance --hash / --only: audited 0 screens (see Not done).

Screenshots (docs/design/visual-v2/restyle/r4a/):
- readers-1440x900.jpg
- readers-390x844.jpg
- mileage-setup-1440x900.jpg
- mileage-setup-390x844.jpg

Viewed: the first set of all four. The 390 px mileage screenshot showed the rate input overflowing the card and the warning clipped; both were fixed and the screen retaken. After the fix, the 390 px mileage shot was viewed again and looks right. The final 1440 px mileage shot and the readers shots were not re-viewed; the readers code did not change after the first look.

Commits: one per folder. readersync, then mileage. Pushed to claude/restyle-r4a.
