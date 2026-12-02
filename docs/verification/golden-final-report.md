STATUS: NOT DONE: the golden walk is not byte-stable. Across the write runs, the HR output differed once by one extra line (`setup/rule-change`), so the "two runs give identical output" premise does not hold for HR. The regenerated files pass the verify run.

# Golden text regeneration: final report

Branch: `claude/golden-final` (from `origin/claude/integration-final`, base commit `fbbe732eff689f6d58cabb01aed4a968ff1742be`).

Commits on this branch:
- `ac66cea0c30e50df6dbbd6aa23fde493b2295d05`: regenerated `apps/web/e2e/golden/hr.golden.txt` and `gm.golden.txt`. Pushed as a checkpoint, because a stop hook asked for uncommitted changes to be pushed before the verification was finished.
- This report is committed in a second commit after it. Its hash is in the final message.

Push note: git printed "This repository moved" pointing at `ahmadmhdnabilalzain-bot/MubinFlow`. The push itself succeeded to `ahmadmhdnabilalzain-bot/HR-Payroll`.

## Step exit codes

| Step | Command | Exit | Notes |
|---|---|---|---|
| 1 | `git checkout -B claude/golden-final origin/claude/integration-final` | 0 | |
| 1 | `pnpm install --frozen-lockfile` | 0 | |
| 2 | `node scripts/e2e-shard.mjs golden` (baseline, as is) | 1 | Both roles fail the comparison: HR 5.1m, GM 5.0m. Log: `/tmp/golden-before.log`. Expected, since the files predate the merged changes. |
| 3 | `GOLDEN_WRITE=1 node scripts/e2e-shard.mjs golden` | 0 | 2 passed, 608s. The spec reads `GOLDEN_WRITE=1`, and the shard passes it through. Log: `/tmp/golden-write.log`. |
| 4 | `env -u GOLDEN_WRITE node scripts/e2e-shard.mjs golden` (verify) | 0 | 2 passed, 613s. Log: `/tmp/golden-verify.log`. |
| 4 | `GOLDEN_WRITE=1 GOLDEN_DIR=/tmp/golden-stab node scripts/e2e-shard.mjs golden` (stability write) | 0 | Shard passed. Byte comparison below: **GM identical, HR not identical.** |

The walk takes about 5 minutes per role, so the shard needs about 10 minutes. The foreground tool limit is 10 minutes, so every shard run was launched in the background with its exit code written to a file.

## Stability (step 4): NOT MET for HR

Two regenerated outputs were compared with the committed files:

| File | Committed (write run) vs stability run |
|---|---|
| `gm.golden.txt` | byte-identical |
| `hr.golden.txt` | differs by one line |

The only HR difference:

```
67046a67047
> setup/rule-change
```

Context in the stability run (line 67047), immediately before `العربية`, `⌘K` and `## #/setup/rules/packs`:

```
[title] Shortcut: Alt+Shift+P
setup/rule-change
العربية
⌘K
## #/setup/rules/packs
```

The committed file has no such line. The verify run (exit 0) matched the committed file, so two of three HR runs agree without it. The line most likely comes from a page element that was still updating at the moment the read was taken, which the `settled()` check did not catch. This is an inference, not confirmed. The walk is not stable in this one line. Fixing it would mean changing the spec's settling logic, which is out of scope for this task.

## Diff stat

```
apps/web/e2e/golden/gm.golden.txt | 1475 ++++++++++++++++++++++++++++++++++-
apps/web/e2e/golden/hr.golden.txt | 1507 ++++++++++++++++++++++++++++++++++++-
2 files changed, 2936 insertions(+), 46 deletions(-)
```

Full diff (`git diff -U0 fbbe732e -- apps/web/e2e/golden`): `/tmp/golden.diff`, 3360 lines.

Line counts: HR old 75623, new 77050. GM old 75932, new 77395.

## Figure proof (step 6)

Counts are substring occurrences in the old file (`git show fbbe732e:...`) and in the new file, per file.

| Figure | HR old | HR new | GM old | GM new |
|---|---:|---:|---:|---:|
| 933,730.94 | 29 | 29 | 33 | 33 |
| 938,680.94 | 32 | 32 | 36 | 36 |
| 908,430.94 | 29 | 29 | 29 | 29 |
| 25,300.00 | 34 | 34 | 37 | 37 |
| 19,669.06 | 13 | 13 | 15 | 15 |
| 191,702.27 | 13 | 13 | 13 | 13 |
| 1,395,284.67 | 2 | 2 | 2 | 2 |
| 340,659.67 | 2 | 2 | 2 | 2 |
| 759,600.00 | 2 | 2 | 2 | 2 |
| 295,025.00 | 2 | 2 | 2 | 2 |
| "2 stop pay and 6 to check" | 0 | 0 | 0 | 0 |
| "Waiting for a decision" (substring) | 5 | 5 | 6 | 6 |

Every figure present in the old files is present in the new files with the same count. Two points do not match the brief and are reported as found:

- "2 stop pay and 6 to check" does not appear as one line in either file. The text is split across elements: the files contain "2 stop pay" and "2stop pay" lines. The count is zero in old and new, so nothing was lost.
- The brief expected the HR "Waiting for a decision" count to be 4. As exact whole-line matches, the count is 2 in both old and new. As a substring it is 5 in both. The badge line `Waiting for a decision 4` appears once in old and once in new in HR, and not in GM. The count matches between old and new. It does not match the 4 the brief stated.

The brief's rule says a changed count sets STATUS to NOT DONE. No count changed. The stability failure is the reason for NOT DONE.

## Classification (step 7)

Lines are compared as a multiset, per file.

- **Removed lines with no similar line added:** 6 per file. Each appears once, so the "30 most frequent" list is those 6.
  - `No recurring journal yet.` (page `#/books/recurring`). The new file has "Next due" text on the same page: the recurring-journal wording changed.
  - `10188 Why this figure` (page `#/desk/building`). Now `10188 kWh Why this figure`. A unit was added. Wording, not loss.
  - `A2 Open floor 29.9 Why this figure ...`, `B3 Project floor 8.1 ...`, `C1 Meeting rooms 7.6 ...`, `L0 Lobby and reception 7.5 ...` (all on `#/desk/building`). These are table rows that were reflowed into separate lines. The figures in them still appear in the new file, as the figure proof shows.
- **Lines added:** HR 1433, GM 1469. The most frequent additions are new-feature labels: `Directory sync` (21), `Signature providers` (21), `Engagement extras`, `Hiring extras`, `Performance extras` (about 20 each), `Feature switches` (16), `Accounting connectors` (16), `Chat notices` (16), `E-invoicing exchange` (16), `Reports by SFTP` (16). Pages include `#/forecast` (GM), feature-switch pages, and development-plan text.
- **Changed lines (wording):** the reflowed desk rows and the recurring-journal text above, plus role-title and count lines that move with the new routes.

## Forbidden-word search (step 7)

Searched in the new `hr.golden.txt` and `gm.golden.txt`:

- `approved` (any case): **no hits**.
- `undefined`, `NaN`, `[object`, `null`: **no hits**.

## Not done / open items

1. **HR stability.** One extra line (`setup/rule-change`) appeared in one of three runs. The spec's walk is therefore not byte-stable for HR. Recommended follow-up: run the HR walk several times and find which route or element adds the line, then tighten `settled()` in `e2e/golden-text.spec.ts`. This is a spec change, so it is for the controller to decide.
2. **Brief mismatches** noted above: the "2 stop pay and 6 to check" wording and the "Waiting for a decision" count of 4.
3. Nothing was deployed, no pull request was opened, and no source code or test was changed.
