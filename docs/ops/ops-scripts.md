# Ops scripts: GlitchTip and routine operations

State on 2026-11-30 (LEDGER 24al). The steps in the monitoring runbook
are written here as scripts. Every script is dry-run by default: it
prints what it would do, and acts only with `--apply`. Each refuses to
run when a needed value is unset or still `CHANGE_ME`. No secret is in
any file; values come from an env file you keep out of git or from your
shell. Names are fictional in examples.

## Verified here, and not run

| Verified here (static only) | NOT run anywhere |
| --- | --- |
| `bash -n` on every script | A real GlitchTip install |
| `--help`, usage errors, exit codes | Any call to a GlitchTip API |
| Dry-run output, placeholder refusal | A real uptime check, live host |
| No secret-looking text, no Render host | A real master key rotation |
| Compose file parses as YAML | `docker compose config` or `up` |

Run the tests with `node --test scripts/ops-scripts.test.mjs`.
`shellcheck` was not installed in the build environment, so it was not
run. Nothing was deployed and no network call was made to any host.

## 1. glitchtip-install.sh

Files: `deploy/ops/glitchtip-compose.yml`, `deploy/ops/.env.example`,
`scripts/ops/glitchtip-install.sh`.

```
cp deploy/ops/.env.example deploy/ops/.env   # then edit, never commit
scripts/ops/glitchtip-install.sh --env-file deploy/ops/.env
scripts/ops/glitchtip-install.sh --env-file deploy/ops/.env --apply
```

- GlitchTip plus its own PostgreSQL (`max_locks_per_transaction=512`),
  bound to 127.0.0.1; put nginx with TLS in front.
- Retention: `GLITCHTIP_RETENTION_DAYS` is set from the env file (use
  the highest value the version accepts; confirm on a test install),
  cold storage on (`GLITCHTIP_ENABLE_DUCKDB=true` and a bucket) and
  `GLITCHTIP_COLD_STORAGE_CLEANUP_ENABLED` fixed to `false`. The script
  refuses a file where cleanup is `true` or cold storage is off.
- The two image names are placeholders on purpose. The install page
  (https://glitchtip.com/documentation/install, read 2026-11-30) links
  a `compose.sample.yml` that could not be fetched here, so the image
  names, volume path and variable list in this compose file are
  checked only against the page's variable names. Compare against the
  sample for the version you pin before `--apply`.
- UAE region: choose the host or provider region yourself (the owner's
  brief names AWS `me-central-1` or Azure UAE North; not checked here).
  The bucket must be in the same region.
- After install: create the first user, set
  `ENABLE_USER_REGISTRATION=false`, re-run with `--apply`.

## 2. glitchtip-projects.sh

```
export GLITCHTIP_API_TOKEN=...   # from the GlitchTip profile page
scripts/ops/glitchtip-projects.sh --env-file deploy/ops/.env \
  --clients clients.txt --apply
```

`clients.txt` has one slug per client. Existing projects are skipped
(the list answer is searched for the slug), so re-running is safe.

**Endpoints are not guessed.** The GlitchTip API page
(https://glitchtip.com/documentation/api and the install's own
`/api/docs`) could not be read in enough detail on 2026-11-30 to
confirm the project paths, the body fields or the token header. So
`GLITCHTIP_PROJECT_LIST_PATH` and `GLITCHTIP_PROJECT_CREATE_PATH` must
be copied by you from the API page of the installed version (its
`/api/docs` on your own server), and the script refuses to run
without them. The script sends `{"name":"<slug>"}` with a bearer
token; if your version needs more fields (a team or platform), edit
the `body=` line. Manual fallback: create each project in the web
interface (Projects, Create project), one per client, and copy its
DSN into that client's deployment only. Do a dry run, then one client,
before the rest.

## 3. uptime-checks.sh and source maps

```
scripts/ops/uptime-checks.sh --urls urls.txt            # plan
scripts/ops/uptime-checks.sh --urls urls.txt --apply    # cron
```

`urls.txt`: `name url` per line, for example
`api-health https://api.fictional.test/healthz`. Use `/healthz` and
`/readyz` (monitoring runbook section 7). It prints one line per check
and exits 1 if any check is not HTTP 2xx within the timeout. For cron
with mail on failure, set `MAILTO` in the crontab. Run it from outside
the client's network as well as inside. GlitchTip's own uptime monitors
(runbook 7) are set in its web interface; that is a manual step.

**Source maps.** `apps/web/vite.config.ts` does not set
`build.sourcemap`, so the web build emits no maps and there is nothing
to upload; no upload script was written. To enable it: set
`build.sourcemap: "hidden"`, build with `VITE_MONITOR_RELEASE` set to
the git sha, create that release in the project, and upload the maps
with the method on the GlitchTip installed version's documentation
(not verified here). Never serve the `.map` files publicly.

## 4. rotate-master-key.sh

Wraps `node --import tsx packages/api/src/main.ts rotate-master-key`
(runbook section 5, key management).

```
scripts/ops/rotate-master-key.sh --env-file deploy/.env           # plan
scripts/ops/rotate-master-key.sh --env-file deploy/.env --apply
```

Before: the file holds the NEW `PAYROLL_MASTER_KEY`, the OLD key in
`PAYROLL_MASTER_KEY_PREVIOUS`, and `JOBS_LIST_DATABASE_URL`; the API
has been restarted with them; a database backup was taken and tested.
Pre-checks: keys differ, each decodes to 32 bytes. With `--apply` it
runs the job up to three times until the last JSON line shows
`"pending":0` and `"failed":0`, else it exits 1 and says to keep the old
key. Then the manual step: after pending 0 and a few minutes, remove the
old key from `PAYROLL_MASTER_KEY_PREVIOUS`, except the oldest key,
which stays while phone fingerprints and action links exist. Keys are
never printed.

## 5. ops-preflight.sh

```
scripts/ops/ops-preflight.sh --env-file deploy/.env --target compose \
  --apply
```

Runs `deploy/check-env.mjs` for the target (`compose`, `api`,
`migrate`, `serve`, `verify`); prints names only; exit 0 pass, 1 fail.

## 6. Alert to session to email chain (owner-run steps)

Not run, not tested; no relay and no read token exist. Steps for the
owner, from monitoring runbook section 9:

1. In each project, add the support mailbox and one webhook as alert
   channels (new issue, regression, spike).
2. Create a scheduled task that starts a fresh session on each fire in
   that client's repository, with the standalone prompt of section 9 and
   email notification on (only because you asked for it).
3. Choose how an alert reaches the task: (a) the task runs every few
   minutes and reads new unresolved issues with a read-only token you
   create (none was requested here), or (b) a small relay you approve
   turns the webhook into a fire request. Neither is built.
4. Test with a fabricated event with fictional values in a throw-away
   project: a session starts in the right repo; it ends in a merge or a
   stop; a stop sends the email with the five headings and no code.
5. Deploy policy stays pending your written authorisation (section 10).

This is an operational aid, not a compliance or certification claim.
