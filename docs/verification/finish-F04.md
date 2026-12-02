STATUS: DONE (the ui-conformance ratchet still fails on setup/migration/Fields.tsx, outside this folder; see exit codes)

# Finish F04: home folder

Branch `claude/finish-f04`, base `origin/claude/design-joined-c` (701e6ee6).

## Folder table

| Folder | Class before | Class after | Pages looked at | Still old, and why |
| --- | --- | --- | --- | --- |
| home | MIXED (10 CSS files with old card styling) | NEW | HR Today at 1440 and 390; HR "All priorities" disclosure open at 1440; manager Home at 1440; employee Home at 1440; IT Home at 1440 | Nothing in the folder. GM uses the same HomeHr component as HR, shot not viewed separately. 390 shots of manager, employee, IT and GM were taken and checked for sideways scroll (none) but not viewed. |

Notes on the folder:
- `home/` renders no page of its own only where stated: all pages are routed from `Home.tsx`, so it is a real page folder.
- Private card styling removed in 10 CSS files. Card boxes now use the kit `Card`: HR spine (section), HR disclosure (container), board tile (container, status edge is a border on the face), "ready" block (flat, container), LeaveForm and IbanForm forms (flat, container).
- Inner surfaces (chips, chart tags and unpaid dots, segmented control, input and select fields) use `--color-raised`; the inset to-do group uses `--color-surface-2`. Halo and separator box-shadows became `outline` and `border-inline-end`.
- Logical properties kept, so RTL uses the same rules.
- The "data-static" marks in `today/Provenance.tsx` and `today/ModeLine.tsx` were not touched.
- Figures, counts, links, text and behaviour are unchanged. The 1440 HR screen shows the same numbers as before (net 933,730.94; held 25,300.00; 4 waiting).

## Files changed (folder)

- CSS: `HomeHr`, `NetTrend`, `PeopleStrip`, `Departments`, `today/List`, `PayRunHero`, `board/Board`, `inbox/inbox`, `IssueList`, `Self`.
- TSX: `HomeHr.tsx`, `PayRunHero.tsx` (ready Card), `board/Board.tsx` (tile face Card), `LeaveForm.tsx`, `IbanForm.tsx`.

## Tests changed (with reason)

- `apps/web/tests/unit/ui-conformance.baseline.json`: `home/HomeHr.tsx:93` moved to `:95` because the same Suspense site moved down two lines (added import, Card wrapper). No other baseline entries changed.

## Strings added

None.

## Outside the folder

- Nothing edited outside `apps/web/src/home` except the one baseline row above.
- Pre-existing, not from this change: `setup/migration/Fields.tsx` (a Suspense at line 69) is not in the baseline, and the baseline entry `setup/migration/Fields.tsx:31` is stale. Both ratchet tests in `ui-conformance.test.ts` fail on this alone. Those two tests fail for that reason and no other.

## Exit codes (real, foreground)

| Check | Exit |
| --- | --- |
| `pnpm -r typecheck` (after the last change) | 0 |
| `pnpm lines` (after the last change; `rm -rf apps/web/e2e-progress` run first) | 0 |
| vitest: home-board, home-inbox, home-links, home-trend-drivers, manager-home-decisions, setup-home (6 files, 47 tests) | 0 |
| vitest: ui-conformance.test.ts | 1 (only the setup/migration/Fields.tsx issue above; passes for home) |
| vitest: module-flags, ids-unique (run in the same command as ui-conformance) | both files passed; the command's exit was 1 because of the two ratchet tests |
| `node scripts/e2e-shard.mjs serve` on port 4317 | 0 (stopped afterwards, exit 0) |

Not run: the e2e specs, the golden shard and the link walk (not requested for this finisher).

## Screenshots

Taken in a local scratch folder, not committed. Checked for sideways scroll at 390 px on all five seats: none.
