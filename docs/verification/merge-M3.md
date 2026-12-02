STATUS: DONE

# Merge M3 report (design restyle batch w01 to w12)

Branch: `claude/design-merge-w1`
Base commit: `c0a0a36f` (`origin/claude/join-final`, "Report: hr and gm dead-click slices green on the final build")

## Per-branch result

| Order | Branch | Result |
|---|---|---|
| 1 | claude/restyle-w01 | merged clean |
| 2 | claude/restyle-w02 | merged clean |
| 3 | claude/restyle-w03 | merged with conflicts, 6 files: `apps/web/src/people/requests/{Access,Changes,HelpDesk,ToSign,Travel}.tsx`, `apps/web/src/people/talent/Skills.tsx`. Status chips: kept join-final's i18n lookup (`t(key)`) and used restyle's `KitStatus` component. Skills.tsx: took restyle's prop order. Typecheck passed. |
| 4 | claude/restyle-w04 | merged clean |
| 5 | claude/restyle-w05 | merged with conflicts, 3 files: `apps/web/src/intel/pay/lattice/Lattice.tsx` (took restyle's `SectionHeader` and stack markup), `apps/web/src/intel/workforce/OrgMerge.tsx` (took restyle's `pad="md"`), `apps/web/src/intel/people/Concerns.tsx` (kept join-final's `informational` flag, because it sets `data-static` and is stricter than restyle's `container`). Typecheck passed. |
| 6 | claude/restyle-w06 | merged clean |
| 7 | claude/restyle-w07 | merged clean |
| 8 | claude/restyle-w08 | merged clean |
| 9 | claude/restyle-w09 | merged clean |
| 10 | claude/restyle-w10 | merged clean |
| 11 | claude/restyle-w11 | merged clean |
| 12 | claude/restyle-w12 | merged clean |

No branch was left NOT MERGED. No guard, refusal, money or figure logic was changed by a conflict resolution. Conflicts only touched component names, i18n lookups, and card look props.

## Checks (run in the foreground, after the final merge)

| Check | Exit code | Result |
|---|---|---|
| `pnpm -r typecheck` | 0 | all packages pass |
| `pnpm lines` | 0 | `line length ok (max 80)` |
| `pnpm vitest run` on the 196 unit test files that import the touched folders (people, desk, intel, reports, setup, insights, time, okr, learning, benchmarks, leaveadv, compoff, timeoff, midmonth) | 0 (5 batches) | 196 of 196 files passed; 2,463 tests passed (588, 479, 585, 478, 341) |
| `pnpm vitest run` on `tests/unit/desk-render-midday`, `desk-render-residence`, `desk-render-safety` (touched by the merge) | 0 | 3 of 3 files passed; 19 tests passed |

Failing tests: none.

Browser tests were not run, as the brief requires. Unit tests were run only for the touched folders, not the whole suite.

## Notes

- Unit test files were chosen by import path: files under `tests/unit` that import one of the touched folders. The three `desk-render-*` files were added separately because they were touched by the merge and were not caught by the import match.
- No test, golden file, or allow-list was edited.
