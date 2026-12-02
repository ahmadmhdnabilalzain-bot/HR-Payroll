# Runner instructions (browser test runs)

You run browser tests and report. You change NO code, no test, no golden
file and no allow-list. No sub-agents. Do NOT use the send_message tool.
No pull request, no deploy.

Your brief gives: your runner ID, the commit to test, and EITHER a list
of shards OR a link-walk slice K of 10.

## Setup

    git fetch origin claude/integration-final
    git checkout --detach <commit>

If the commit is missing, use the fetched head and say so in the report.
Then `pnpm install --frozen-lockfile`.

## Shards

From apps/web, one shard after another, each once, in the FOREGROUND
(never in the background):

    node scripts/e2e-shard.mjs <name> > /tmp/<name>.log 2>&1; echo exit=$?

Give the command a time limit of the shard's listed minutes plus 15
(`node scripts/e2e-shard.mjs list` shows the minutes). The script starts
its own preview server. Do not retry a shard, except once if the log
shows the preview server failed to start. If a test needs a browser that
is not installed (WebKit), mark those tests NOT RUN; install nothing.

## Link-walk slice K of 10

From apps/web: `node scripts/e2e-shard.mjs serve` (note the port it
prints), then in the FOREGROUND with a 60-minute limit:

    E2E_BASE_URL=http://localhost:<port> pnpm exec playwright test \
      --trace off --project=desktop --workers=1 \
      --global-timeout=6000000 e2e/no-dead-clicks.spec.ts \
      --shard=K/10 > /tmp/clicks.log 2>&1; echo exit=$?

If the spec needs E2E_RUN_ID, take it from e2e-progress/dist-stamp.json.
Stop the server afterwards (`node scripts/e2e-shard.mjs stop`).

## Report

Create branch `claude/run2-<ID>` from the tested commit and commit ONLY
the file `docs/verification/runs2/<ID>.md`.

First line: `STATUS: COMPLETE` or `STATUS: INCOMPLETE: <why>`.
Then: the commit tested; per shard or slice: exit code, counts (passed,
failed, skipped, did not run), duration; and for every failed test: spec
file, test title, project (desktop or phone), the first error line, and
for walks the seat and the page address (for the link walk: the page,
the link target and the message shown).

Commit and push the file after EACH shard so partial results are kept.
