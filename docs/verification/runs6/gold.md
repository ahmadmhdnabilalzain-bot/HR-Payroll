STATUS: COMPLETE

# Run 6 — golden text (claude/run6-gold)

Base commit: 8df67a34d8cfc90c24da842eec13678a770452f4 (branch claude/design-joined-c)
Scope: apps/web/e2e/golden/gm.golden.txt, apps/web/e2e/golden/hr.golden.txt only.

## Step results

| Step | Command | Exit code |
|---|---|---|
| 2 | `node scripts/e2e-shard.mjs golden` (before write) | 1 (expected: both roles differ) |
| 3 | `GOLDEN_WRITE=1 node scripts/e2e-shard.mjs golden` | 0 (2 passed, 663s) |
| 4a | `node scripts/e2e-shard.mjs golden` | 0 (2 passed) |
| 4b | `node scripts/e2e-shard.mjs golden` | 0 (2 passed) |

Between 4a and 4b, and after 4b, the two golden files were byte-identical to the copies taken right after step 3.

## Before / after counts (lines containing the figure, summed over apps/web/e2e/golden/*.txt)

| Figure | BEFORE | AFTER | Equal |
|---|---|---|---|
| 933,730.94 | 62 | 62 | yes |
| 938,680.94 | 68 | 68 | yes |
| 908,430.94 | 58 | 58 | yes |
| 25,300.00 | 69 | 69 | yes |
| 19,669.06 | 28 | 28 | yes |
| 191,702.27 | 26 | 26 | yes |
| 1,395,284.67 | 4 | 4 | yes |
| 340,659.67 | 4 | 4 | yes |
| 759,600.00 | 4 | 4 | yes |
| 295,025.00 | 4 | 4 | yes |

All ten counts are unchanged, so no figure was lost or added.

## Removed golden lines containing a money-like figure (git diff -U0, lines starting with a single "-")

These are lines removed from the golden files. Some are reordered or re-worded rather than dropped; the ten tracked figures above are unchanged.

- Jose Reyes 2.5 days 1.5 days 0 days 1 day
- Khalid Al Nuaimi 0.5 days 0 days 0 days 0.5 days
- A2 Open floor 29.9 Why this figure 53 Why this figure 4556 Why this figure 8.0 Why this figure
- B3 Project floor 8.1 Why this figure 23 Why this figure 2968 Why this figure 19.3 Why this figure
- C1 Meeting rooms 7.6 Why this figure 15 Why this figure 1430 Why this figure 9.9 Why this figure
- L0 Lobby and reception 7.5 Why this figure 13 Why this figure 1234 Why this figure 8.7 Why this figure
- 26.5Why this figure
- 1,180.00
- AED 1,180.00
- +2.7 points +3.0 pointsWorth a look −0.2 points
- +3.7 points +2.8 pointsWorth a look +0.8 points
- −4.3 points −4.6 pointsWorth a look +0.3 points
- Build a skilled team with more Emiratis in it Emirati share of staff Khalid Al Nuaimi 46.7% 50% 67%
- Run a sound and efficient bank Saved by moving manual work to the system Khalid Al Nuaimi AED 960,000 AED 1,200,000 80%
- Serve every customer faster and better New customer deposits this year Khalid Al Nuaimi AED 215,000,000 AED 250,000,000 86%
- 12 October 2026 08:00 Monday pay summary Payroll summary Queued Khalid Al Nuaimi, Fatima Al Ketbi PDF 6 rows, 2.1 KB Queued to the in-app inbox
- 19 October 2026 08:00 Monday pay summary Payroll summary Queued Khalid Al Nuaimi, Fatima Al Ketbi PDF 6 rows, 2.1 KB Queued to the in-app inbox
- 26 October 2026 07:00 Documents about to expire Document expiry Queued HR (role) CSV 127 rows, 7.3 KB Queued to the in-app inbox
- 26 October 2026 08:00 Monday pay summary Payroll summary Queued Khalid Al Nuaimi, Fatima Al Ketbi PDF 6 rows, 2.1 KB Queued to the in-app inbox
- 27 October 2026 07:00 Documents about to expire Document expiry Queued HR (role) CSV 127 rows, 7.3 KB Queued to the in-app inbox
- Jose Reyes 2.5 days 1.5 days 0 days 1 day
- Khalid Al Nuaimi 0.5 days 0 days 0 days 0.5 days
- A2 Open floor 29.9 Why this figure 53 Why this figure 4556 Why this figure 8.0 Why this figure
- B3 Project floor 8.1 Why this figure 23 Why this figure 2968 Why this figure 19.3 Why this figure
- C1 Meeting rooms 7.6 Why this figure 15 Why this figure 1430 Why this figure 9.9 Why this figure
- L0 Lobby and reception 7.5 Why this figure 13 Why this figure 1234 Why this figure 8.7 Why this figure
- 26.5Why this figure
- 1,180.00
- AED 1,180.00
- +2.7 points +3.0 pointsWorth a look −0.2 points
- +3.7 points +2.8 pointsWorth a look +0.8 points
- −4.3 points −4.6 pointsWorth a look +0.3 points
- Build a skilled team with more Emiratis in it Emirati share of staff Khalid Al Nuaimi 46.7% 50% 67%
- Run a sound and efficient bank Saved by moving manual work to the system Khalid Al Nuaimi AED 960,000 AED 1,200,000 80%
- Serve every customer faster and better New customer deposits this year Khalid Al Nuaimi AED 215,000,000 AED 250,000,000 86%
- 12 October 2026 08:00 Monday pay summary Payroll summary Queued Khalid Al Nuaimi, Fatima Al Ketbi PDF 6 rows, 2.1 KB Queued to the in-app inbox
- 19 October 2026 08:00 Monday pay summary Payroll summary Queued Khalid Al Nuaimi, Fatima Al Ketbi PDF 6 rows, 2.1 KB Queued to the in-app inbox
- 26 October 2026 07:00 Documents about to expire Document expiry Queued HR (role) CSV 127 rows, 7.3 KB Queued to the in-app inbox
- 26 October 2026 08:00 Monday pay summary Payroll summary Queued Khalid Al Nuaimi, Fatima Al Ketbi PDF 6 rows, 2.1 KB Queued to the in-app inbox
- 27 October 2026 07:00 Documents about to expire Document expiry Queued HR (role) CSV 127 rows, 7.3 KB Queued to the in-app inbox

(The list above is the combined diff for both files; the same line can appear once per file.)

## Note on the stop hook

The commit was made only after steps 3 and 4 passed, so the golden files were not committed while verification was still in progress.
