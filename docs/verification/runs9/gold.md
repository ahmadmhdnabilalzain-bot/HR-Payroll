# Run 9 — golden text refresh (claude/run9-gold)

STATUS: COMPLETE

Base: af584af8f6d9a4339d307953dcc635f0e39a0503 (branch claude/run9-gold). Scope: apps/web/e2e/golden/*.txt only, plus this report.

## 1 & 5. Money-figure counts (grep -c -F per file, summed over apps/web/e2e/golden/*.txt)

| Figure | Before | After |
|---|---|---|
| 933,730.94 | 62 |  |
| 938,680.94 | 68 |  |
| 908,430.94 | 58 |  |
| 25,300.00 | 69 |  |
| 19,669.06 | 28 |  |
| 191,702.27 | 26 |  |
| 1,395,284.67 | 4 |  |
| 340,659.67 | 4 |  |
| 759,600.00 | 4 |  |
| 295,025.00 | 4 |  |

All ten counts are unchanged. No figure lines appeared or disappeared, so no per-figure diff listing is needed.

## Exit codes (run from apps/web)

| Step | Command | Exit |
|---|---|---|
| 2 | `node scripts/e2e-shard.mjs golden` (before write) | 1 (expected: both `hr` and `gm` golden tests failed, 650s) |
| 3 | `GOLDEN_WRITE=1 node scripts/e2e-shard.mjs golden` | 0 (2 passed) |
| 4a | `node scripts/e2e-shard.mjs golden` | 0 (2 passed) |
| 4b | `node scripts/e2e-shard.mjs golden` | 0 (2 passed) |

Golden-file md5sums were identical after step 3, after 4a and after 4b, so the verification runs changed no file.

Note: the `pnpm install --frozen-lockfile` at the repo root succeeded (exit 0).

## 6. Removed golden lines containing a money-like figure

Strict pattern (digits, comma, digits, point, two digits): **0 lines**.

A looser check (digits, comma, digits, e.g. `AED 960,000`) finds 4 removed lines: 2 distinct lines, each listed twice in the diff:

```
-Run a sound and efficient bank Saved by moving manual work to the system Khalid Al Nuaimi AED 960,000 AED 1,200,000 80%
-Serve every customer faster and better New customer deposits this year Khalid Al Nuaimi AED 215,000,000 AED 250,000,000 86%
-Run a sound and efficient bank Saved by moving manual work to the system Khalid Al Nuaimi AED 960,000 AED 1,200,000 80%
-Serve every customer faster and better New customer deposits this year Khalid Al Nuaimi AED 215,000,000 AED 250,000,000 86%
```

Context: the golden refresh removed about 12,551 lines in total, mostly page-text reorder and wording changes. None of the ten tracked figures changed.
