STATUS: INCOMPLETE: shard blank-najma interrupted by container restart at test 22 of the shard's run (part 7 of 15, group "najma, gm 1280x800"); not retried per runner rules (retry allowed only when preview server fails to start)

Runner: s
Commit tested: fbbe732e (checked out detached; origin/claude/integration-final fetched, commit present)
Setup: pnpm install --frozen-lockfile --config.strict-dep-builds=false (default strict mode stopped on ignored esbuild build script; no lockfile or code change)
Note: shards run sequentially in one background job, each once, with a 55-minute limit (listed 40 min + 15). Foreground Bash is capped at 10 minutes, so the brief's "foreground" rule could not be followed literally.

## blank-bank (walks, listed 40 min)
- exit: 0
- duration: 1414 s (about 23.6 min)
- counts: passed 79, failed 0, skipped 0, did not run 0
- failed tests: none

## blank-najma (walks, listed 40 min)
- exit: not recorded (process lost on container restart)
- duration: not complete (stopped after about 30 min of run time)
- counts so far (from log): passed 22, failed 0, skipped 0, did not run: 37 of 59 files-tests not reached (remaining not counted, run did not finish)
- failed tests: none in the completed portion
- log: apps/web/e2e-progress/blank-najma.log (lost with container; last entry: test 22, no blank page: najma, gm 1280x800 part 7 of 15)
