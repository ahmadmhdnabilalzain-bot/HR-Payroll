# Monitoring runbook: live error reports and uptime

State on 2026-11-29. Read the status table first: it says which parts
are code that was tested, which are code that was not run end to end,
and which are only described. Nothing here has had an outside review.

## 1. What is built and what is only described

| Part | Status |
| --- | --- |
| Settings, off by default (`packages/monitor/src/config.ts`) | Built, tested |
| Scrubbing of text and events (`text.ts`, `event.ts`) | Built, tested |
| Server reporting (`node.ts`), real Sentry SDK | Built, fake transport |
| Browser reporting (`browser.ts`), real SDK | Built, jsdom, fake transport |
| API: unhandled error reported once with the request id | Built, tested |
| API: `GET /healthz`, `GET /readyz` | Built, tested |
| Web start call (`apps/web/src/monitor/init.ts`) | Built, tested, SDK mocked |
| Sending to a real GlitchTip or Sentry server | NOT run. No server, no DSN |
| Source maps / debug ids upload to the backend | Described only |
| GlitchTip install, retention, alerts, uptime | Described only (4 to 8) |
| Alert to fix session to email chain | Described only (section 9), not tested |
| Automatic deploy | Does not exist. Policy pending the owner (section 10) |

No DSN, key, token or account was requested or used. A DSN never goes
in git.

## 2. What leaves the system, and what never does

Reports go to whichever server the DSN names: GlitchTip (preferred,
self-hosted) or Sentry cloud (fallback). The server may be a third
party and some clients are banks, so a report carries no pay data and
no personal data.

**Kept:** error type; the message with every value replaced; stack
frames (file, function, line, column); the route as a pattern
(`/v1/pay-runs/:id`, never a URL with ids); release (git sha);
environment; the `tenant` tag (set by configuration); the request id;
the route id; an opaque hash of the user id (16 hex digits of SHA-256,
not reversible without guessing the id); SDK and runtime versions;
trace ids and debug ids.

**Never sent:** request bodies, cookies, headers, query strings, URLs;
user email, name or address; form values; local variables; source
lines around a frame; breadcrumbs (none are recorded: the maximum is
0 and every one is dropped); extra data; other contexts; server name;
module list; attachments; session replay; console, click, fetch and
navigation breadcrumbs.

How it is enforced, in layers:

1. The SDK is started with `defaultIntegrations: false` and only the
   error handlers, de-duplication and linked errors. No HTTP, console,
   replay, tracing or context integrations are loaded.
2. The SDK's data collection block is closed: user info, cookies,
   headers, bodies, query strings, local variables and context lines
   are all off. (Sentry SDK 11 replaced the old `sendDefaultPii` flag
   with this block; the flag no longer exists in 11.20.0.)
3. `beforeBreadcrumb` returns nothing, always.
4. `beforeSend` does not remove bad fields from the event. It builds a
   new event and copies only the fields on the list above, so a field
   nobody thought of is dropped, not sent.
5. Messages pass through the text scrubber: amounts (also in Arabic
   digits), IBANs, Emirates IDs, phone numbers, emails, URLs, tokens
   and keys, UUIDs, long hex or mixed strings, quoted strings, Arabic
   script text, and runs of capitalised words that read as a name. In
   the web app the app's own `maskMoney` runs first.
6. Fail closed: if the scrubber throws for any reason, the event is
   dropped (tested, including a hostile getter that throws).

**Known limit, stated plainly.** A name in a message that has no
quotes, is not capitalised and is not Arabic (for example a bare
lower-case first name) cannot be recognised in running text. The
event builder never copies free-form fields, so this limit only
touches the message line. Two more: an object key that is a single
identifier-shaped word inside "reading 'x'" is kept (it is a property
name in code, not a value); and short whole numbers of one or two
digits in a message survive ("row 42"). Keep error messages in our own
code free of person data; use codes and ids. This was checked by
tests with fictional values, not by an outside review, and it is not a
compliance claim.

## 3. Settings

Off unless a DSN is set. With no DSN the SDK is not started, no
handler is installed, nothing is built and nothing is sent.

| Server (API) | Web (build time) | Default |
| --- | --- | --- |
| `MONITOR_DSN` | `VITE_MONITOR_DSN` | empty: off |
| `MONITOR_ENVIRONMENT` | `VITE_MONITOR_ENVIRONMENT` | `production` |
| `MONITOR_RELEASE` | `VITE_MONITOR_RELEASE` | git sha (below), or `unknown` |
| `MONITOR_TENANT` | `VITE_MONITOR_TENANT` | `unset` |
| `MONITOR_ERROR_SAMPLE_RATE` | `VITE_MONITOR_ERROR_SAMPLE_RATE` | 1 |
| `MONITOR_TRACES_SAMPLE_RATE` | `VITE_MONITOR_TRACES_SAMPLE_RATE` | 0 |

The release is read from `BUILD_SHA`, `GIT_SHA`, `RENDER_GIT_COMMIT` or
`SOURCE_COMMIT`, in that order.

One DSN switches the backend: change it and nothing else changes.
Pinned SDK versions: `@sentry/node` and `@sentry/browser` 11.20.0
(npm latest on 2026-11-29).

To deploy: add the `MONITOR_*` names to that client's API environment
(the compose file in `deploy/` was not edited here; its environment
list must pass them through) and the `VITE_MONITOR_*` names to the web
build. A browser DSN is visible to anyone who loads the page; that is
how the SDKs work. Keep it out of git anyway and treat it as
abusable: GlitchTip can rate limit per project.

If the web app is served with a Content Security Policy, its
`connect-src` must allow the GlitchTip host. The current API headers
do not apply to the web pages; check the web host's policy when
turning this on.

## 4. Setting up GlitchTip (described, not run)

Source: https://glitchtip.com/documentation/install, read 2026-11-29.

- Needs PostgreSQL 14 or newer and one service (or a web service and a
  worker). Valkey or Redis 7+ is optional.
- Recommended 512 MB RAM; minimum 256 MB for the all-in-one setup.
- Disk: "as a rough guide, a 1 million event per month instance may
  require 30GB". Plan 30 GB per million events a month, then watch it.
- Run it with Docker Compose: copy the project's `compose.sample.yml`
  (linked from the install page) to the server as `compose.yml`, edit
  its environment section, put nginx with TLS in front (the page gives
  an nginx example with `client_max_body_size 40M`). Upgrade with
  `docker compose pull`, then `docker compose stop` and
  `docker compose up -d`; migrations run by themselves.
- Required environment: `SECRET_KEY` (random), `EMAIL_URL` (SMTP),
  `DEFAULT_FROM_EMAIL`, `GLITCHTIP_DOMAIN` (with https).
- Set `ENABLE_USER_REGISTRATION=false` once the first user exists, and
  `ALLOWED_HOSTS` to the real host name.
- Set `max_locks_per_transaction = 512` in PostgreSQL (the page says
  GlitchTip's partitioned tables need it; without it ingestion can
  fail with "out of shared memory").
- Region: the owner chose a UAE cloud region. The two options named
  are AWS `me-central-1` and Azure UAE North. These names come from the
  owner's brief; they were not checked against the providers here.
- The server holds scrubbed reports only, but treat it as a system of
  record: private network or allow-listed access, SSO or strong
  passwords with MFA for people, backups of PostgreSQL and the cold
  storage bucket.
- Sentry cloud is the fallback: create a project there, copy its DSN,
  set `MONITOR_DSN`. No code change.

## 5. Keeping the data (owner ruling, LEDGER 24ak)

The owner's ruling is that data is never deleted. GlitchTip's own
defaults do the opposite: per its install page, events are kept 90
days (`GLITCHTIP_RETENTION_DAYS` default 90), moved to cold storage
after 30 days (`GLITCHTIP_EVENT_HOT_DAYS`), and expired cold files are
deleted (`GLITCHTIP_COLD_STORAGE_CLEANUP_ENABLED` default True). So:

1. Turn on cold storage: `GLITCHTIP_ENABLE_DUCKDB=true` and a bucket
   (`GLITCHTIP_COLD_STORAGE_BUCKET`, S3 compatible) in the same
   region. Old events are archived to Parquet files and stay readable.
2. Set `GLITCHTIP_COLD_STORAGE_CLEANUP_ENABLED=false`.
3. Set the retention variables (`GLITCHTIP_RETENTION_DAYS` and the
   event, transaction, log, uptime, file and release ones) as high as
   the software accepts. The largest value it accepts was not checked.
   Before relying on this, install a test instance with a very high
   value and confirm in its settings and logs that nothing expires.
   If the software has a ceiling, record it in LEDGER and tell the
   owner: the ruling cannot then be met by this software alone and the
   fallback is to export to the bucket before expiry.
4. Never enable object lifecycle rules that delete on the bucket.
5. Back up PostgreSQL and the bucket like any other system of record.

Not tested: none of this was run.

## 6. One project and one release tag per client

- One GlitchTip organisation, one project per client repository, plus
  one for the web app of that client. A client's DSN goes only into
  that client's deployment.
- `MONITOR_TENANT` is the client's short name and appears as the
  `tenant` tag on every event. It comes from configuration, never from
  the event, so a bug cannot change it.
- `MONITOR_RELEASE` is the git sha of the deployed build. The API
  health route shows the same sha, so "which build is live" is one
  request. For the web build, set `VITE_MONITOR_RELEASE` in CI to the
  sha. Create a release in the project with that sha so an alert can
  say "first seen in build abc1234".
- Source maps: the web build is minified. Uploading source maps to
  GlitchTip (per its docs, with the release as key) is described, not
  built. Without them web stack frames show minified names; the sha
  still points a fix session at the right commit.

## 7. Uptime monitors

The API has two routes for them. They are outside the contract table
on purpose (the conformance test requires that table to list exactly
the product API), and `withHealth` in `packages/api/src/monitor/` answers
them before the app. No sign-in, no company data.

| Route | Answers | Use |
| --- | --- | --- |
| `GET /healthz` | `{"status":"ok","build":"<sha>"}` | Is the process up |
| `GET /readyz` | `ok`, or `fail` with status 503 | Does the database answer |

Rate rule: `/healthz` does no work. `/readyz` asks the database at
most once every 5 seconds whatever the call rate (the answer is
cached), with a 2 second limit, and reports only `ok` or `fail`; no
error text. Both carry the usual API security headers.

Set up in GlitchTip (its uptime feature is on by default,
`GLITCHTIP_ENABLE_UPTIME`) or any external checker: one monitor on
`/healthz` every minute, one on `/readyz` every minute with two
failures in a row before alerting. Monitor from outside the client's
network as well as inside. Tested: both routes, the cache, the failure
body. Not tested: a real monitor calling them.

## 8. Alert channels

Described, not set up. Per project: email to the support mailbox
(GlitchTip needs `EMAIL_URL` for this) and one webhook for the fix
automation in section 9. Alert on a new issue, on an issue that
returns after it was resolved, and on a spike. Keep a short quiet
period per issue so one fault is one alert. The owner gets email only
through the scheduled task in section 9, never raw alerts.

## 9. Alert to fix flow

Nothing in this section was run. The chain alert, session, email is
described, not tested. It can be tested end to end with a simulated
alert before it is relied on (see the list at the end).

The owner does not review pull requests and is not asked to approve
one. The fix session is the checker.

1. **Alert starts a session.** A GlitchTip alert (webhook or email)
   reaches a scheduled task that creates a fresh session on each fire,
   in that client's repository. Its prompt is complete and standalone:
   the client, the repo, the issue id, the release sha, and the rules
   below. A scheduled task can be fired on a schedule or on demand;
   how an alert reaches it is not built. Two ways, both described
   only: (a) the task runs every few minutes and reads new unresolved
   issues through the monitor's API with a read-only token (the owner
   would have to create that token; none was requested), or (b) a
   small relay turns the alert webhook into a fire request.
2. **The session reproduces, fixes, tests, checks.** It reads only
   scrubbed reports (the issue's type, message, frames, route,
   release) and the repository. It never reads client production data
   and never asks for it. It reproduces the error with a failing test,
   fixes it on a branch, runs that client's tests, then has an
   independent reviewer agent and the advisor check the diff. The
   session itself is the checker, not the owner.
3. **If tests and both checks pass,** it merges the fix to that
   client repository's fix branch and reports what it did. It opens no
   request for the owner to approve.
4. **Nothing goes live by itself.** Deployment to a live client
   system is not automatic until the owner has authorised a written
   policy (section 10).
5. **If it cannot fix it** (cannot reproduce; tests fail; the change
   touches pay maths; it needs client data) it stops and changes
   nothing: no branch kept, no merge. The scheduled task then emails
   the owner a plain-language summary: what failed, since when, which
   client, what was tried, what is needed. No code in the email. The
   owner then opens a session and says "fix it".

The email uses the scheduled task's notification option: tasks that
start a new session on each fire can send a completion email, and it is
turned on only because the owner asked for emails about this task. It
needs a push or email setting on the task itself; the task must be
created with `create_new_session_on_fire` for the option to exist.
The scheduled-task tooling describes the email as the same summary the
run produces (not verified here), so the session prompt must say: end
with a summary written for a non-technical reader, in
plain words, with these five headings (what failed, since when, which
client, what was tried, what is needed).

Rules the session prompt carries: read only scrubbed reports and the
repository; no client production data; never touch pay computation or
file generation logic without stopping (step 5); never weaken or delete
a test; never bypass a hook; push and deploy nothing beyond the fix
branch merge in step 3.

To test the chain with a simulated alert: send a fabricated event with
fictional values to a throw-away test project, fire the task once with
that issue id, and check four things: a fresh session starts in the
right repo; it ends in a merge or in a stop; a stop sends the email;
and the email has the five headings and no code.

## 10. Deploy policy: pending owner authorisation

No policy is in force. Until the owner authorises one in writing,
no fix is deployed to a live client system by automation; a person
deploys. The conditions proposed for the owner to consider:

1. The client's full test suite passes on the fix.
2. The independent check passes (a reviewer agent and the advisor).
3. An automatic rollback exists and was tested on that client's
   system, so a bad deploy returns to the previous build by itself if
   `/readyz` or the error rate worsens.
4. Never automatic for any change to pay computation or to file
   generation (the salary file, payslips, exports to banks). Those
   always stop and wait for a person.

Owner decision needed: accept, change or refuse these. Until then
step 4 of section 9 stands.

## 11. Verification commands

```
pnpm --filter @payroll/monitor test
pnpm --filter @payroll/api exec vitest run --maxWorkers=1 \
  tests/monitor-api.test.ts
pnpm --filter @payroll/web exec vitest run --maxWorkers=1 \
  tests/monitor-init.test.ts tests/monitor-browser.test.ts
```

## 12. Residuals

- No test against a real GlitchTip or Sentry server. Envelope format
  accepted by GlitchTip (it states Sentry API compatibility) is
  assumed, not shown here.
- Tracing is off (rate 0). If a rate above 0 is set, transactions are
  reduced to route and timing with no spans; this path has a unit test
  but was not run against the SDK's tracing.
- Unhandled errors in jobs and CLI commands (`jobs`, `purge-wfh`) are
  not reported: the init call is in the serve path only. The process
  `uncaughtException` handler is installed for the server process.
- The web demo currently makes no network calls; turning the DSN on
  makes it call the monitor host. Decide that per client.
- Names in free text: see the known limit in section 2.

## 13. Runnable scripts (added 2026-11-30)

Sections 4 to 8 are now scripts under `scripts/ops/` and a compose file
under `deploy/ops/`: install, per-client projects, uptime checks, key
rotation and preflight. All are dry-run by default and were checked
for syntax and dry-run output only; none was run against a server. The
project API paths are left for you to copy from the installed version.
Source maps: the web build emits none today. See `docs/ops/ops-scripts.md`.
