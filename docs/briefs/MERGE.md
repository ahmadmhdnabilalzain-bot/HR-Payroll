# Merge integrator (design restyle batches)

You merge a named list of restyle branches into ONE new branch of your
own and report. Read docs/briefs/WORKER-RULES.md on this branch first:
every rule in it applies. No sub-agents. Do NOT use send_message. No
pull request, no deploy. Push only to your own branch.

## Base

    git fetch origin claude/join-final
    git checkout -B <your branch> origin/claude/join-final
    pnpm install --frozen-lockfile

Write the base commit in your report.

## Merging

Take the branches in the order your brief lists them. For each one:

    git fetch origin <branch>
    git merge --no-edit origin/<branch>

- Clean merge: run `pnpm -r typecheck`. If it passes, go on.
- Conflict: resolve it yourself. Keep what BOTH sides meant. For page
  look, the restyle side wins. For anything about who may open a page,
  guards, refusals, money or figures, the join-final side wins: never
  loosen a guard. Never keep conflict markers. Then typecheck.
- If typecheck fails after a merge and you cannot fix it in a few
  small edits: `git merge --abort` or `git reset --hard` back to the
  commit before that merge, note the branch as NOT MERGED with the
  first error line, and go on with the next branch.

Reports under docs/verification/ from the merged branches may conflict
with each other: keep both files; if two branches wrote the same path,
keep the incoming one under a name ending in its branch name.

Never change a test to make it pass, never skip or delete a test, never
add an allow-list or baseline entry, never edit golden files.

## Checks at the end (all in the FOREGROUND, never in the background)

1. `pnpm -r typecheck`
2. `pnpm lines` (lines are at most 80 characters)
3. From apps/web, the unit tests of the folders the merged branches
   touched, NOT the whole suite. Find them with
   `git diff --name-only origin/claude/join-final...HEAD` and run
   `pnpm vitest run tests/unit -t <word>` or name the test files, in
   batches that each finish inside 8 minutes.

Do not run browser tests. Do not wait on anything in the background.

## Report

Commit `docs/verification/merge-<ID>.md` on your branch and push.
First line: `STATUS: DONE` or `STATUS: NOT DONE: <why>`.
Then: base commit; a table with one row per branch (merged clean,
merged with conflicts and which files, or NOT MERGED and why); the real
exit code of each check; every failing test with its first error line.
Push after every three merges so partial work is kept.
