# Run 7 — golden text refresh (design line)

STATUS: COMPLETE

Branch: `claude/run7-gold`, based on `e5ba8cd242a595a43a702972860078480233468f`
(fetched from `origin/claude/design-joined-c`).
Files changed: `apps/web/e2e/golden/gm.golden.txt`, `apps/web/e2e/golden/hr.golden.txt`
and this report only. No other code, test, `settled()` helper or allow-list was touched.

## Step results

| Step | Command (from `apps/web` unless noted) | Exit code | Result |
|---|---|---|---|
| Setup | `pnpm install --frozen-lockfile` (repo root) | 0 | Done in 4.6s |
| 2 | `node scripts/e2e-shard.mjs golden` (before write) | **1** | Expected failure: `hr` and `gm` both failed with a deep-equality diff (+44 lines received) |
| 3 | `GOLDEN_WRITE=1 node scripts/e2e-shard.mjs golden` | 0 | Both roles passed; golden files written |
| 4a | `node scripts/e2e-shard.mjs golden` (verify 1) | 0 | `hr` and `gm` passed; no file change (md5 checked) |
| 4b | `node scripts/e2e-shard.mjs golden` (verify 2) | 0 | `hr` and `gm` passed; no file change (md5 checked) |

## Step 1 and 5 — figure counts (lines containing each string, summed over `apps/web/e2e/golden/*.txt`)

| Figure | BEFORE (committed) | AFTER (written) | Expected from released line | Same? |
|---|---:|---:|---:|---|
| 933,730.94 | 62 | 62 | 62 | yes |
| 938,680.94 | 68 | 68 | 68 | yes |
| 908,430.94 | 58 | 58 | 58 | yes |
| 25,300.00 | 69 | 69 | 69 | yes |
| 19,669.06 | 28 | 28 | 28 | yes |
| 191,702.27 | 26 | 26 | 26 | yes |
| 1,395,284.67 | 4 | 4 | 4 | yes |
| 340,659.67 | 4 | 4 | 4 | yes |
| 759,600.00 | 4 | 4 | 4 | yes |
| 295,025.00 | 4 | 4 | 4 | yes |

Every count is unchanged, so no per-figure line listing is needed for step 5.

## Size of the golden change

`git diff --stat`: 2 files changed, 10567 insertions(+), 12551 deletions(-).

| File | Lines before | Lines after | Lines only in old | Lines only in new |
|---|---:|---:|---:|---:|
| `gm.golden.txt` | 77393 | 75415 | 6701 | 4723 |
| `hr.golden.txt` | 77048 | 77042 | 5829 | 5823 |

These are content changes (wording and ordering of page text), not only reordering. All money-like figures keep the same count. The `gm` golden file is about 2000 lines shorter; the controller may want to check that this is intended.

## Step 6 — removed golden lines containing a money-like figure

Pattern: digits, a comma, digits, a point, two digits (`[0-9],[0-9]+\.[0-9]{2}`), applied to lines starting with a single `-` in `git diff -U0` of the golden files.

Result: **0 lines**. No removed golden line contains a money-like figure.

## Notes

- The earlier `pnpm install` log was written under `/tmp` during setup; it is not part of the repo.
- The golden shard runs in this report used `--trace off --workers=1`, desktop project, as the shard script sets them.
