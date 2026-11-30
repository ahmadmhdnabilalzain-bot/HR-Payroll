# Operations runbook: payroll API

For operators of the payroll API (`packages/api`) with PostgreSQL 16.
The reference deployment is `deploy/docker-compose.yml`; the same steps
apply on any host or platform. Commands are run from the repository
root. Command blocks were run against the compose stack on 2026-11-26
unless marked **untested**. In that test the image was prebuilt
(through a sandbox proxy), so `--build` and `$DC build` themselves
were not run as written.

Shorthand used below (set it in your shell):

```bash
DC="docker compose -f deploy/docker-compose.yml --env-file deploy/.env"
```

## 1. What runs

| Piece | Runs as | Notes |
|---|---|---|
| `db` | PostgreSQL 16 | data in the `pgdata` volume; not published |
| `migrate` | `payroll_owner` | one-shot; applies `packages/api/migrations` |
| `api` | `payroll_runtime` | serve only (`deploy/serve.ts`), port 8787 |
| `verify` | `payroll_backup` | tool profile; audit chain check, read-only |

Database roles (`deploy/init-roles.sql`):

- `payroll_owner`: owns the database, the `public` schema and every
  table. Not a superuser, no CREATEROLE, no BYPASSRLS.
- `payroll_runtime`: the API login. No superuser, no BYPASSRLS, owns
  nothing, no schema usage of its own. Granted `payroll_app WITH
  INHERIT FALSE, SET TRUE`; the API does `SET LOCAL ROLE payroll_app`
  per transaction and row-level security applies.
- `payroll_app`: NOLOGIN; holds the table grants from the migrations.
- `payroll_backup`: `pg_read_all_data` plus BYPASSRLS, for `pg_dump`
  and the audit chain check. Never give it to the API.

The API refuses to start if its login is a superuser, has BYPASSRLS,
owns a table, or cannot `SET ROLE payroll_app` (`UNSAFE_DB_ROLE`). Every
container command first runs `deploy/check-env.mjs`, which refuses weak,
default or placeholder secrets and prints variable names, never values.

## 2. First deploy

1. Host: Docker Engine with Compose v2, a TLS reverse proxy (Caddy,
   nginx or a cloud load balancer) in front of `127.0.0.1:8787`. The
   compose file binds the API to localhost only and does not publish
   the database.
2. Secrets. Copy the example and replace every `CHANGE_ME`:

   ```bash
   cp deploy/.env.example deploy/.env
   chmod 600 deploy/.env
   openssl rand -hex 24      # one per password, four in all
   openssl rand -base64 32   # PAYROLL_MASTER_KEY, once, ever
   node deploy/check-env.mjs --target compose --file deploy/.env
   ```

   `check-env` must print `ok (compose)`. Store the master key in your
   secret manager **and** in an offline copy before going further
   (section 5).
3. Build and start:

   ```bash
   $DC up -d --build      # tested as: docker build ..., then $DC up -d
   $DC ps -a
   ```

   Expect `db` healthy, `migrate` `Exited (0)` and `api` healthy. The
   first start of `db` runs `deploy/init-roles.sh`, which creates the
   roles. It runs only on an empty data volume.
4. Smoke test (creates a throwaway company, so only on a new stack you
   will wipe, or accept the extra company):

   ```bash
   sh deploy/smoke-test.sh http://127.0.0.1:8787
   $DC run --rm verify
   ```

5. Check the roles are as designed:

   ```bash
   $DC exec db psql -U postgres -d payroll -c "SELECT rolname,
     rolsuper, rolbypassrls, rolcreaterole FROM pg_roles
     WHERE rolname LIKE 'payroll%' ORDER BY 1"
   ```

   Only `payroll_backup` has `rolbypassrls = t`; nobody has `rolsuper`.

On a managed database (RDS, Cloud SQL, Azure) instead of the `db`
container: run `init-roles.sql` once as the platform's admin user with
the psql variables shown in its header (**untested**; some platforms
reserve BYPASSRLS or `pg_read_all_data` for their admin role, in which
case back up with the platform's snapshots and run the audit check as
that admin), then run the image with `migrate` and `serve` and set
`DATABASE_URL`, `MIGRATE_DATABASE_URL` (migrate job only),
`PAYROLL_MASTER_KEY`, `PORT` and `RECEIPTS_DIR` (an absolute,
persistent directory for encrypted receipt files; back it up with the
database). Add `?sslmode=require` (or stricter)
to the URLs when the database is across a network.

## 3. Migrations

- Files: `packages/api/migrations/NNN_name.sql`, applied in order, each
  in its own transaction, recorded in `schema_migrations`. They are
  forward-only: there are no down migrations. Roll back by restoring
  the backup taken before the upgrade (section 9).
- Run them with the one-shot job, as `payroll_owner`:

  ```bash
  $DC run --rm migrate
  ```

  It prints `{"event":"migrated","applied":[...]}`; an empty list means
  the schema was already current.
- See what is applied:

  ```bash
  $DC exec db psql -U postgres -d payroll \
    -c "SELECT name, applied_at FROM schema_migrations ORDER BY name"
  ```

- Without compose: `pnpm api:migrate` with `MIGRATE_DATABASE_URL` (the
  owner), `DATABASE_URL` and `RECEIPTS_DIR` set (all are read by the
  config loader).
  **Untested** with these roles.
- `pnpm api:dev` and the image's `main` command migrate and then serve,
  so they need the owner URL in the serving process. Production uses
  `serve` (no migrations, runtime role only) plus the `migrate` job.

## 4. Backups and the restore test

The tables FORCE row-level security, so `pg_dump` as the owner fails
("query would be affected by row-level security policy"). Back up as
`payroll_backup`. Two scripts do it, both from a host that has the
PostgreSQL 16 client tools and a route to the database:

- `deploy/backup.sh`: one `pg_dump` (custom format) as `payroll_backup`
  into a directory you name, `payroll-<UTC stamp>.dump` plus a
  `.sha256` file; prints the size and the sha256. It refuses a
  destination inside this repository, any role but `payroll_backup`
  and a missing `VERIFY_DATABASE_URL` (exit 2). `--keep N` removes all
  but the newest N of its own dumps afterwards.
- `deploy/restore-test.sh`: restores the newest dump (`--dir`) or a
  named one (`--dump`) into a scratch database, compares the row count
  of every public table with the source, runs
  `deploy/verify-audit-chain.ts` (the API's own `verifyChain`) on the
  copy, prints PASS or FAIL and drops the scratch database. Exit 0
  PASS, 1 FAIL, 2 setup error (nothing restored).

They read only variable names the kit already has:
`VERIFY_DATABASE_URL` (the `payroll_backup` login, as the verify tool
uses) and, for the restore test, `POSTGRES_PASSWORD` (the superuser
`postgres` on the same host and port; restoring rows into FORCE RLS
tables needs one). The database service of `docker-compose.yml` is
not published to the host. Either publish it on loopback in an
override file for the backup host (`ports: ["127.0.0.1:5432:5432"]`)
or run the scripts from a container on the `payroll_default` network;
both are **untested** here.

```bash
set -a; . deploy/.env; set +a
export VERIFY_DATABASE_URL="postgres://payroll_backup:\
$PAYROLL_BACKUP_PASSWORD@127.0.0.1:5432/payroll"
deploy/backup.sh --dest /srv/payroll-backups --keep 30
deploy/restore-test.sh --dir /srv/payroll-backups
```

### 4.1 Tested here, and not tested here

Tested on 2026-11-30, in a sandbox, against a throwaway PostgreSQL 16.15
server (no Docker daemon was available): `init-roles.sql`, all
migrations as `payroll_owner`, `deploy/serve.ts` as `payroll_runtime`
(three fictional companies created by `deploy/smoke-test.sh` and two
probe sign-ups), then:

```text
backup: wrote /tmp/plt015-bk/payroll-20261130T144448Z.dump (807099 bytes)
backup: sha256 134001cde4988c27c5cf271120bf0a7529549eb5b35f5cd0d959f6...
restore-test: sha256 matches (134001cde4988c27c5cf271120bf0a7529549eb...)
restore-test: restoring payroll-20261130T144448Z.dump into payroll_re...
restore-test: row counts match for 166 tables
{"event":"audit_chain","companyId":"56bbc711-...","ok":true,"checked":2,...}
{"event":"audit_chain_done","companies":3,"broken":0}
restore-test: PASS
restore-test: scratch database payroll_restore_test_... dropped
```

A second run after one more sign-up on the source ended `FAIL row
counts differ (writes since the dump also cause this)` with exit 1,
and the scratch database was still dropped. `--keep 2` kept the two
newest of three dumps. `deploy/backup-scripts.test.mjs` covers the
argument handling and refusals without a database (`pnpm ops:test`),
and `packages/api/tests/backup-restore.test.ts` proves, on the
embedded database, that a restored copy keeps every table count and
every audit chain, and that an edited or deleted row is caught.

Not tested here: the Docker image build and the compose stack (the CI
`docker` job is the check); the scripts against a database inside
compose; a dump of a production-sized database (time and size); a
restore into a different PostgreSQL minor version; restoring with
`payroll_runtime` running against the copy; `shellcheck` (not
installed; the scripts use `set -euo pipefail` and quote every
expansion).

### 4.2 Schedule (the client's scheduler runs it)

The product has no scheduler for backups and does not claim one. Put
`deploy/backup.sh --dest ... --keep ...` in the client's cron or
systemd timer: at least daily, and before every upgrade (section 9).
Run `deploy/restore-test.sh` monthly, after any change to the backup
setup and after a PostgreSQL upgrade, **right after a fresh backup**
so the counts compare cleanly. Alert on a non-zero exit code and on a
dump much smaller than the last one.

### 4.3 What the client's IT must do (deployment only)

- **Off-site copy.** Choose where copies go (a bucket, another site,
  tape) and copy each dump and its `.sha256` there. The scripts write
  to one local directory only. Keep the off-site location in a
  different failure domain from the database host.
- **Retention.** Decide it (a suggestion: 30 daily and 12 monthly).
  `--keep N` prunes the local directory only; pruning off-site copies
  is the client's policy and tooling.
- **Encryption at rest.** The dump holds the sealed fields as cipher
  text but names, e-mails, job titles, IBAN last four digits, SIF
  totals, password hashes and the audit log in clear. Encrypt it before
  it leaves the host (for example `age` or `gpg` to a recipient key
  held offline), and keep the dump directory at mode 0700 (the script
  sets umask 077). Not automated here.
- **Who holds the master key.** The dump cannot be read without
  `PAYROLL_MASTER_KEY` and cannot be restored usefully without it.
  Name two people who hold copies, apart from the dumps (section 5;
  `docs/ops/tenant-isolation-and-keys.md`). Do the restore test once
  with the stored key, not the key in the running environment.
- **Receipt files** live in the `receipts` volume, not in the dump:
  copy that volume with every dump (see below).
- **The dump carries no roles.** A restore onto a new server needs
  `init-roles.sql` first (the restore test checks the roles exist).

### 4.4 Older notes and the by-hand steps

- Schedule it (cron or a systemd timer) at least daily and before every
  upgrade. Keep 30 daily and 12 monthly copies off the host.
- The dump holds the sealed fields (salaries, IBANs, Emirates IDs,
  labour person ids, payslip bodies, SIF files, TOTP secrets) as cipher
  text, but names, emails, nationalities, job titles, IBAN last four
  digits, SIF totals, password hashes and the audit log in clear.
  **Encrypt the dump before it leaves the host**
  (for example `age` or `gpg` to a recipient key held offline), and
  store it apart from the master key. Not automated here: see the
  security checklist.
- The dump carries no roles. A restore needs `init-roles.sql` first.
- Receipt files are not in the dump: they live in the `receipts`
  volume (`RECEIPTS_DIR`), encrypted with the company keys. Copy the
  volume with every dump (for example `docker run --rm -v
  payroll_receipts:/r -v "$PWD":/out alpine tar -C /r -czf
  /out/receipts.tgz .`, **untested**); a database restored without it
  lists receipts whose files are gone.

#### Restore test by hand (compose)

Restores into a scratch database next to the live one, then checks row
counts and every audit chain. As the `postgres` superuser, because
restoring rows into FORCE RLS tables needs it:

```bash
set -a; . deploy/.env; set +a
DUMP=payroll-YYYYMMDDTHHMMSSZ.dump
$DC exec -T db psql -U postgres -v ON_ERROR_STOP=1 \
  -c "DROP DATABASE IF EXISTS payroll_restore" \
  -c "CREATE DATABASE payroll_restore"
$DC exec -T db psql -U postgres -d payroll_restore -v ON_ERROR_STOP=1 \
  -v owner_password="$PAYROLL_OWNER_PASSWORD" \
  -v runtime_password="$PAYROLL_RUNTIME_PASSWORD" \
  -v backup_password="$PAYROLL_BACKUP_PASSWORD" \
  -f /payroll/init-roles.sql
$DC exec -T db pg_restore -U postgres -d payroll_restore \
  --exit-on-error < "$DUMP"
for d in payroll payroll_restore; do
  $DC exec -T db psql -U postgres -d $d -At -c "SELECT '$d',
    (SELECT count(*) FROM companies),
    (SELECT count(*) FROM audit_events),
    (SELECT count(*) FROM schema_migrations)"
done
$DC run --rm -e VERIFY_DATABASE_URL="postgres://payroll_backup:\
$PAYROLL_BACKUP_PASSWORD@db:5432/payroll_restore" verify
```

Pass: the counts match the live database as of the dump, and `verify`
ends with `"broken":0`. Then prove the master key opens the restored
data (section 5, "Which key is this?") and drop the scratch database
(**untested** as written; the test dropped and recreated it instead):

```bash
$DC exec -T db psql -U postgres -c "DROP DATABASE payroll_restore"
```

A full disaster restore is the same into a new stack: start `db` on an
empty volume (init-roles runs by itself), `pg_restore` into `payroll`,
start `api` with the same `PAYROLL_MASTER_KEY`. The full sequence into
a new stack is **untested**; on 2026-11-26 an API container pointed at
the scratch restored database served a sign-in.

## 5. Key management

`PAYROLL_MASTER_KEY` (32 random bytes, base64) is the root of field
encryption. Each company has an AES-256-GCM data key wrapped by a key
derived from it (HKDF-SHA256); TOTP secrets are sealed with another
derived key. Cipher text looks like `v1.<keyId>.<data>`, where `keyId`
is the first 8 hex digits of SHA-256 of the master key.

- **Loss of the key = loss of every sealed field** (salaries, IBANs,
  Emirates IDs, labour person ids, payslips, SIF files, TOTP secrets)
  in the database and in every backup. Keep two
  copies: the secret manager the host reads from, and an offline copy
  (for example a sealed envelope or a hardware token in a safe) held by
  two named people. Never in git, chat, tickets or the database backup.
- The key lives in the API container's environment. Anyone who can run
  `docker inspect` or read `deploy/.env` on the host can read it: limit
  host access accordingly.
- **Where the key comes from.** Compose reads `PAYROLL_MASTER_KEY` from
  `deploy/.env` (`${PAYROLL_MASTER_KEY:?}`: compose stops without it),
  passes it to the `migrate` and `api` services, and every container
  command runs `deploy/check-env.mjs` first. The API itself also
  refuses to start without a 32-byte base64 key, and in production
  without a random-looking one (`packages/api/src/config.ts`). A
  `PAYROLL_MASTER_KEY_PREVIOUS` list is checked the same way (32 bytes
  each, no repeats). A secret manager that injects the variable at
  start is the better source than a file on disk; the kit does not
  provide one. Isolation of tenants and the key hierarchy are described
  in `docs/ops/tenant-isolation-and-keys.md`.
- **Which key is this?** Compare the fingerprint of a key with what the
  database was sealed with:

  ```bash
  set -a; . deploy/.env; set +a
  node -e 'const c = require("node:crypto");
    const k = Buffer.from(process.env.PAYROLL_MASTER_KEY, "base64");
    console.log(c.createHash("sha256").update(k).digest("hex")
      .slice(0, 8))'
  $DC exec -T db psql -U postgres -d payroll -At \
    -c "SELECT DISTINCT split_part(dek_wrapped, '.', 2) FROM companies"
  ```

  The two must match. A different value means the API will fail to
  open sealed fields ("cipher made with another master key").
- **Rotation.** Keys are versioned by id (the `<keyId>` in every sealed
  value). To rotate: (1) generate a new key; (2) set
  `PAYROLL_MASTER_KEY` to it and `PAYROLL_MASTER_KEY_PREVIOUS` to the
  old one (several, newest first, comma separated), and restart: new
  values are sealed with the new key and old ones still open; (3) run
  `node --import tsx packages/api/src/main.ts rotate-master-key` (needs
  `JOBS_LIST_DATABASE_URL`, as `sweep-files` does). It re-wraps every
  company data key and re-seals the account authenticator secrets, and
  prints `{"pending":0,"failed":0,...}` when every value is on the new
  key; run it again if `pending` is not 0 (it is safe to repeat);
  (4) only then remove the old key from `PAYROLL_MASTER_KEY_PREVIOUS`,
  except the oldest key (see the last point).
  A value no listed key opens is counted in `failed` and left alone.
  Field values (salary, bank) are sealed with the company data key,
  which does not change, so they are not rewritten. Keep the old key
  until `pending` is 0 and the short-lived login states have expired
  (a few minutes). **Not rotated:** values derived from the master key
  (phone fingerprints, WhatsApp action links) stay on the oldest key
  in the list, because they cannot be re-derived without the original
  phone number. **The oldest key therefore stays in the list for as
  long as those exist**: a leak of it exposes only those derived
  values (not the data keys or secrets, which are re-sealed), and
  removing it would stop STOP replies and action links from matching.
  Tested on in-memory and real PostgreSQL databases, not on a
  production-sized one.
- Database passwords can be rotated: put the new value in
  `deploy/.env`, re-run `init-roles.sql` (it resets passwords; see the
  restore test for the psql call, with `-d payroll`), then
  `$DC up -d` to recreate the containers. Re-running `init-roles.sql`
  on a live, migrated database with unchanged passwords was tested
  (the API kept working); a password change itself is **untested**.

### 5.1 Background jobs, session archive, recent code

- **Jobs.** `JOBS_INTERVAL_MINUTES` (compose default 60, 0 turns it
  off) makes each API process run the purge jobs every that many
  minutes: `throttle-purge` (clears spent sign-in counters, moves ended
  sessions to `sessions_archive`) and `channel-purge` (expired SSO
  states, old rate counters). They are plain, repeatable statements, so
  several API instances running them is harmless. Delivery jobs
  (notification dispatch, webhook delivery) are **not** run in the
  process; they stay on an external scheduler:
  `node --import tsx packages/api/src/main.ts jobs` (needs both database
  URLs, as `main` does), for example from cron every minute. Each run
  logs `{"event":"job",...}` lines; a failure logs `job.failed`.
- **Sessions are never deleted.** An ended session is moved to
  `sessions_archive` (same columns, append only). The table grows by
  one row per sign-in; plan its size with the backups.
- **Recent code.** The routes marked `x-mfa-recent` in the OpenAPI
  document (pay run approval, salary and bank writes, role changes and
  invites, company changes, API keys and webhook endpoints) need a code
  checked within `MFA_RECENT_MINUTES` (default 15, a product number the
  owner has not ruled on). The caller steps up with
  `POST /v1/auth/mfa/step-up`.

## 6. Monitoring and logs

The API writes one JSON object per line to stdout (`$DC logs api`, or
your platform's log collector):

- One line per request with exactly these keys: `requestId`, `method`,
  `routeId`, `status`, `ms`, `companyId`, `userId`.
- Server errors (5xx): `requestId`, `level: "error"`, `error` (the
  error's class name) and `code` (a stable code or null). No message,
  no stack.
- Security events: `mfa.enrolment-started`, `mfa.enrolled` with
  `requestId` and `userId`.
- Start-up: `{"event":"migrated",...}` (migrate job) and
  `{"event":"listening",...}`. Fatal start-up errors go to stderr as
  one line (for example `runtime role is a superuser`).

**Never logged** by the API: request or response bodies, headers
(including `Authorization` and session tokens), query strings and
paths, passwords, TOTP codes, salaries, bank details, IBANs, Emirates
IDs. Keep it that way: do not enable request-body logging in the
reverse proxy, and do not set PostgreSQL `log_statement = 'all'` or
`log_min_duration_statement` in production, because PostgreSQL then
logs statement parameters (emails, password hashes, cipher text).

Each response carries the same request id as the log line; ask users
for it when they report an error.

What to alert on:

| Signal | Source | Threshold (starting point) |
|---|---|---|
| Health check failing | probe on `/v1/health` | 2 checks in a row |
| 5xx lines | `level == "error"` | any |
| 401 and 403 responses per client IP | reverse proxy | spike vs baseline |
| `UNSAFE_DB_ROLE` or `check-env` refusals | stderr at start-up | any |
| Audit chain check | nightly `$DC run --rm verify` exit code | non-zero |
| Backup job | exit code and dump size | failure or size drop |
| Disk use on the `pgdata` volume | host monitoring | 80% |

The nightly audit check is cheap for an SME tenant count, but it loads
each company's whole chain into memory; watch its run time as the log
grows.

## 7. Incidents

Write down times (UTC), who did what and the request ids involved as you
go. Notify the owner. PDPL (Federal Decree-Law 45 of 2021) may require
notifying the UAE Data Office and affected people: involve counsel
early; this runbook does not decide that.

### 7.1 Suspected tenant leak (one company sees another's data)

1. **Contain.** If the leak is ongoing, stop the API: `$DC stop api`.
   A stopped payroll API is cheaper than a spreading leak.
2. **Preserve.** Save the logs before they rotate:
   `$DC logs --no-color api > incident-api-$(date -u +%s).log`, and
   take a backup (section 4) so the state is kept.
3. **Scope from the request log.** Each line has `companyId` (the
   company the request was scoped to) and `userId`. Find requests where
   a user acted on a company they are not a member of:

   ```bash
   $DC exec -T db psql -U postgres -d payroll -At \
     -c "SELECT company_id, user_id FROM memberships" > members.txt
   ```

   then compare with the `companyId`/`userId` pairs in the saved log.
4. **Check the database guards are intact** (a migration or manual
   change could have weakened them):

   ```bash
   $DC exec -T db psql -U postgres -d payroll -c "SELECT relname,
     relrowsecurity, relforcerowsecurity FROM pg_class
     WHERE relnamespace = 'public'::regnamespace AND relkind = 'r'
     ORDER BY 1"
   $DC exec -T db psql -U postgres -d payroll -c "SELECT rolname,
     rolsuper, rolbypassrls FROM pg_roles WHERE rolname LIKE 'payroll%'"
   ```

   Every table except `schema_migrations`, `users` and `sessions` must
   show `t | t`. Only `payroll_backup` may have BYPASSRLS.
5. **Revoke sessions** of affected users if credentials may be
   involved (**untested**; sessions are rows, expired by time):

   ```bash
   $DC exec -T db psql -U postgres -d payroll -c "UPDATE sessions
     SET expires_at = now() WHERE user_id = '<uuid>'"
   ```

6. Fix forward with a failing test first (engineering standards), run
   the real-PostgreSQL suite, deploy, then restart the API.

### 7.2 Audit chain break

`verify` (or `GET /v1/audit-events/verify`) returns `ok: false` with
`firstBadSeq`: the first event whose sequence, previous hash or own hash
does not match, or a head that disagrees with the last event.

1. Do not "repair" rows. The log is append-only by trigger
   (`UPDATE`, `DELETE` and `TRUNCATE` are refused), so a break means
   someone with owner or superuser rights changed it, disabled the
   trigger, or restored a partial backup.
2. Preserve: backup now (section 4), save logs.
3. Look at the event and its neighbours (as the superuser):

   ```bash
   $DC exec -T db psql -U postgres -d payroll -c "SELECT seq, at,
     action, entity_type, prev_hash, hash FROM audit_events
     WHERE company_id = '<uuid>' AND seq BETWEEN <n-2> AND <n+2>
     ORDER BY seq"
   ```

4. Restore last known good backups into a scratch database (section 4)
   and run `verify` on each, newest first, to find when the chain was
   last intact. Compare the rows of the two versions.
5. Check who had owner or superuser access in that window (host access
   logs, PostgreSQL connection logs) and whether the trigger was
   disabled: `SELECT tgname, tgenabled FROM pg_trigger WHERE tgrelid =
   'audit_events'::regclass` (`O` means enabled).
6. Record the finding; the broken chain itself stays as evidence. Do
   not delete or rewrite it.

On 2026-11-26 a deliberate edit of one row (trigger disabled, `action`
changed) in a scratch copy made `verify` report `ok: false`,
`firstBadSeq: 2` and exit 1.

## 8. The audit chain verification command

Whole database, every company (read-only, as `payroll_backup`):

```bash
$DC run --rm verify                     # all companies
$DC run --rm verify <companyId> ...     # some companies
```

Output: one JSON line per company
(`{"event":"audit_chain","companyId":...,"ok":true,"checked":N,
"firstBadSeq":null}`) and a final `audit_chain_done` line with the
count of broken chains. Exit code 0 when all are intact, 1 when any is
broken, 2 on a setup error (including a company id that does not
exist). It reuses the API's own `verifyChain`.

Without compose (`VERIFY_DATABASE_URL` is the backup role;
**untested** outside the container, where it runs the same way):

```bash
VERIFY_DATABASE_URL=postgres://payroll_backup:...@host:5432/payroll \
  node --import tsx deploy/verify-audit-chain.ts
```

For one company over HTTP, as an owner or HR user of that company:
`GET /v1/audit-events/verify` with `Authorization: Bearer <token>` and
`X-Company-Id: <uuid>` (`deploy/smoke-test.sh` does this).

## 9. Upgrade procedure

1. Read the release notes and the migration files that are new since
   the running version (`git diff <old>..<new> --
   packages/api/migrations`).
2. Back up (section 4) and keep that file until the upgrade is
   accepted.
3. Get the new code and rebuild:

   ```bash
   git fetch && git checkout <new tag or commit>
   node deploy/check-env.mjs --target compose --file deploy/.env
   $DC build                 # untested as written (image prebuilt)
   ```

4. Apply migrations, then replace the API:

   ```bash
   $DC run --rm migrate
   $DC up -d api
   $DC ps -a
   ```

   The old API keeps serving while `migrate` runs; that is only safe
   for additive migrations. If the new migrations are not additive,
   stop the API first (`$DC stop api`) and accept the downtime.
5. Check: `curl -fsS http://127.0.0.1:8787/v1/health`, sign in through
   the web app, `$DC run --rm verify`.
6. Roll back: migrations are forward-only. Stop the API, restore the
   backup from step 2 into `payroll` (section 4, full disaster
   restore), check out the old version, `$DC build`, `$DC up -d`.
   **Untested** end to end.

PostgreSQL minor versions: `$DC pull db && $DC up -d db`
(**untested**).
Major versions (16 to 17) need `pg_dump`/`pg_restore` or `pg_upgrade`
into a new volume; plan it as its own change.

## 10. Known gaps

- `packages/api/src/main.ts` always migrates before serving, using
  `MIGRATE_DATABASE_URL` or, failing that, `DATABASE_URL`. With the
  runtime role alone it fails ("no schema has been selected to create
  in"). The image's `serve` command uses `deploy/serve.ts` instead,
  which duplicates the serve half of `main.ts`. A serve-only mode in
  `main.ts` would remove the duplicate.
- The image runs TypeScript through tsx and carries dev dependencies
  (about 570 MB). A compile or bundle step would shrink it.
- No rate limiting, WAF, email verification, KMS, key rotation or
  external pen test: see `docs/ops/security-checklist.md`.

## 11. Script index

Runnable, dry-run-by-default scripts for monitoring and key rotation
are in `scripts/ops/`; see `docs/ops/ops-scripts.md`.
