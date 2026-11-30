# Security checklist: payroll API deployment

State on 2026-11-26, for the API in `packages/api` deployed with
`deploy/`. "Done" means it exists in code or configuration and was
checked as noted; it does not mean an outside party has reviewed it.
Nothing here has had an external penetration test.

## Done

### Data isolation

- [x] Row-level security on every tenant table, `FORCE`d, so even the
  table owner is filtered. Global tables without RLS: only
  `schema_migrations`, `users`, `sessions` (checked on the compose
  database, runbook section 7.1).
- [x] The API's login (`payroll_runtime`) is not a superuser, has no
  BYPASSRLS, owns no table and has no schema usage of its own; it only
  reaches data through `SET LOCAL ROLE payroll_app` per transaction.
  The API refuses to start otherwise (`UNSAFE_DB_ROLE`).
- [x] Migrations run as a separate owner role (`payroll_owner`, no
  superuser, no CREATEROLE). In compose the API container never holds
  the owner password (`deploy/serve.ts`; checked with `env` in the
  running container).
- [x] Real-PostgreSQL test suite (tenancy, role checks, whole-API flow,
  concurrency) runs as the non-superuser role, in CI, and fails if it
  is skipped.
- [x] Smoke test checks that a foreign `X-Company-Id` is refused (403).

### Secrets and encryption

- [x] Field encryption: AES-256-GCM, one data key per company wrapped by
  a key derived from the master key (HKDF-SHA256), with associated data
  binding each value to its company, table, column and row. Sealed:
  salaries, IBANs, Emirates IDs, labour person ids, payslip bodies, SIF
  files, TOTP secrets.
- [x] `deploy/check-env.mjs` runs before every container command and
  refuses missing, short, low-variety, placeholder or reused passwords,
  superuser-style account names, a shared runtime and owner role, and
  a master key that is not 32 random-looking bytes. It never prints a
  value. The shipped `.env.example` is refused (tested in CI).
- [x] `deploy/.env` is git-ignored; the image build context excludes
  `.env` files.
- [x] Passwords are hashed with scrypt (N = 2^16, 64 MiB); only the
  SHA-256 of a session token is stored; sessions last 8 hours.
- [x] PostgreSQL uses scram-sha-256 for network logins and data
  checksums (compose `POSTGRES_INITDB_ARGS`).

### Accounts

- [x] TOTP multi-factor sign-in; each code is accepted once. Routes
  marked `mfa` in the contract need an MFA session.
- [x] Five wrong passwords lock an account for 15 minutes.

### Audit

- [x] Hash-chained, append-only audit log per company; `UPDATE`,
  `DELETE` and `TRUNCATE` are refused by triggers. Audit data is
  allowlisted so secrets are not written into it.
- [x] Chain verification over HTTP and as an operator tool
  (`docker compose ... run --rm verify`); a deliberately edited row was
  detected (runbook section 7.2).

### Runtime and container

- [x] Container runs as the `node` user (uid 1000); code and modules
  are owned by root and read-only to it. Compose adds a read-only root
  file system, `cap_drop: ALL` and `no-new-privileges`.
- [x] The database port is not published; the API is bound to
  `127.0.0.1` on the host.
- [x] Request bodies over 1 MiB are refused. Logs are one JSON line per
  request with fixed keys: no bodies, headers, tokens, paths or query
  strings (runbook section 6).
- [x] Dependencies are pinned to exact versions; installs use the
  frozen lockfile in the image and in CI.
- [x] Backups use a read-only role (`payroll_backup`); a restore into a
  scratch database was tested, including audit chain checks and an API
  sign-in against the restored data.

### Letters and uploads (Plan 7)

- [ ] **Chrome for letters runs as a non-root user with its sandbox
  on.** The API image has no Chrome, so letters answer 503 there. When
  Chrome is added (`CHROME_PATH`), run it as the image's `node` user
  and leave `CHROME_NO_SANDBOX` unset. `CHROME_NO_SANDBOX=1` turns
  Chrome's own sandbox off and is only for development as root; the
  API logs `chrome.sandbox.off` at start when it is set. The request
  lock-down (only `data:` URLs, a dead proxy, a CSP, JavaScript off)
  stays in either case, but a renderer exploit is contained only by
  the sandbox.
- [x] Letter renders are capped (3 at once, 6 waiting, then 503 with
  `Retry-After`) and rate-limited (20 a minute per user, 120 per
  company, counted in the database, so every API instance shares them);
  they run outside database transactions.
- [x] Uploads are read before a database connection is taken; the
  runtime pool cuts statements at 30 s and idle transactions at 15 s;
  uploads have a daily quota (50 per user, 1000 per company).
- [ ] **Sweep unclaimed uploads.** Run `pnpm api:sweep-files` (for
  example daily from cron) with `JOBS_LIST_DATABASE_URL` set to the
  `payroll_backup` role: it deletes uploads nobody attached within 24
  hours. No scheduler runs it for you.
- [ ] **Virus scan.** Uploads are checked by magic bytes only (PDF,
  PNG, JPEG); a PDF may carry JavaScript for the reader that opens it.

## Not done (open)

Each item is a known gap, not an oversight to discover later.

- [ ] **External penetration test.** None. Needed before real payroll
  data.
- [ ] **KMS or HSM for the master key.** The key is an environment
  variable on the host; anyone with root or Docker access there can
  read it. No envelope encryption with a cloud KMS.
- [ ] **Master key rotation.** No re-wrap tool. Changing the key breaks
  every sealed field (runbook section 5).
- [ ] **Email verification.** Sign-up does not verify the address; an
  invite is accepted by whoever holds the token.
- [ ] **WAF.** None in front of the API.
- [ ] **Rate limiting at the edge.** The app limits sign-in, signup and
  invite acceptance per address and delays wrong passwords per
  (account, address), in the database (`throttle_counters`), so the
  limits hold across instances and restarts (LEDGER 24ae). Each
  sign-in still costs a 64 MiB scrypt hash, so also put per-address
  limits on `/v1/auth/login`, `/v1/signup` and invite acceptance in the
  reverse proxy. `TRUST_PROXY_HOPS` must equal the real proxy count.
  Run `main.ts jobs` regularly (it includes `throttle-purge`, which
  also deletes sessions ended over a day ago); no scheduler runs it
  for you.
- [ ] **Backup encryption.** Dumps are written in clear on the host.
  Encryption (for example `age`), off-host copies, retention and
  scheduling are documented in the runbook but not automated.
- [ ] **TLS.** Not part of `deploy/`. The operator must put a TLS
  reverse proxy in front of port 8787. The compose network between the
  API and PostgreSQL is not encrypted (one host, private network); a
  database across a network needs `sslmode=require` or stricter.
- [ ] **Security headers and CORS policy.** The API sets no-store,
  nosniff, a deny-all CSP, HSTS (no includeSubDomains) and a permissions
  policy on every answer; the static site blueprint sets a CSP, a
  permissions policy and HSTS (render.yaml; the CSP allows only the
  site's own origin for fetches, so a site that calls an API on another
  origin needs that origin added to `connect-src`). No CORS headers are
  sent by either. The CSP was loaded in a browser for the sign-in screen
only (LEDGER 24ae).
- [ ] **Session revocation tooling.** No admin command; the runbook
  gives a manual SQL update (untested in effect).
- [ ] **Alerting.** The runbook lists signals and thresholds; no alert
  rules or log shipping are configured.
- [ ] **Supply chain.** GitHub Actions are pinned to commit SHAs and the
  base image to a digest (scripts/hygiene.test.mjs fails on a tag);
  the postgres image is pinned by digest too. CI also runs `pnpm audit`,
  CodeQL, a code gate and a scan of the built web bundle for secret-looking
  strings (docs/ops/ci-hardening.md). Still no image signing, SBOM or
  image vulnerability scan, and no history scan for committed secrets.
- [ ] **Image size and contents.** The image runs TypeScript through
  tsx and includes dev dependencies (compilers, test tools), which
  widens what an attacker inside the container could use.
- [ ] **Database role hardening beyond the basics.** No
  `statement_timeout`, connection limits or `pg_hba` restrictions per
  role; the `postgres` superuser password is in the same `.env` file
  as the application secrets.
- [ ] **Data protection law.** No PDPL (Federal Decree-Law 45 of 2021)
  assessment, retention schedule or breach-notification procedure
  beyond "involve counsel" in the runbook.
- [ ] **Managed database path.** `init-roles.sql` on RDS, Cloud SQL or
  Azure is untested; BYPASSRLS and `pg_read_all_data` may be reserved.
