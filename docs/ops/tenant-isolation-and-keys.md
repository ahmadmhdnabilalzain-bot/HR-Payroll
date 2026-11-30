# Tenant isolation and per-company keys (SEC-015, SEC-016)

This page says how company data is kept apart, how field encryption
keys are held and rotated, and which test proves each claim. It makes
no certification or compliance claim: it describes the design and the
checks in this repository. All data in the tests is fictional.

## 1. How isolation works

- Every table with a company id column (`company_id`; `companies` uses
  `id`) has row-level security enabled and forced. A policy on each
  keeps only rows where the id equals `app_company_id()`, which reads
  the transaction setting `app.company_id`. Writes carry a matching
  WITH CHECK, so a row cannot be inserted with, or moved to, another
  company's id.
- Application code reaches tenant data only through `withTenant`
  (`packages/api/src/db/tenant.ts`): one transaction, `SET LOCAL ROLE
  payroll_app`, and the settings set for that transaction only. An
  empty setting matches no row: no context means no rows (fail
  closed).
- Roles (`deploy/init-roles.sql`):
  - `payroll_owner` owns the schema and tables, runs migrations. Not a
    superuser.
  - `payroll_runtime` is the API login. No superuser, no BYPASSRLS,
    owns nothing; it may only `SET ROLE payroll_app`.
  - `payroll_app` is NOLOGIN, NOBYPASSRLS and holds the table grants.
    RLS applies to it.
  - `payroll_backup` is a read-only login with BYPASSRLS for `pg_dump`
    and the file sweep and key rotation jobs. Keep it off the serving
    API.
- At start, `assertRuntimeRole` (`src/db/role-check.ts`) refuses a
  runtime login that is a superuser, has BYPASSRLS or owns tables.
- Tables without a company id (logins, sessions, SSO handshakes,
  throttle counters, migration bookkeeping) are an explicit list with
  reasons in `tests/rls-coverage.test.ts`.

## 2. Evidence (test names, run on embedded PostgreSQL)

- Every company table has RLS enabled and forced:
  `packages/api/tests/rls-coverage.test.ts`: "every company-scoped table has
  RLS enabled and forced"
- Every such table has a policy on the tenant setting, writes checked: same
  file: "has a policy on the tenant setting"
- A new table that forgets RLS fails the build: same file: "every other table
  is on the allow-list, with a reason"
- The gate can fail: same file: "flags a table that lost FORCE or its policy
  (mutation)"
- B reads zero of A's rows: `tests/tenant-isolation-proof.test.ts`: "B reads
  zero rows of A in every representative table"
- B cannot update or delete A's rows: same: "B cannot update or delete A's
  rows (zero rows affected)"
- B cannot insert with A's id: same: "B cannot insert a row carrying A's
  company id"
- No context reads nothing: same: "with no tenant context every tenant table
  reads empty (fail closed)"
- An opened policy is detected: same: "MUTATION: a policy opened with USING
  (true) is caught here"
- All tables, all verbs: `tests/tenant-isolation.test.ts`,
  `tests/rls-catalog.test.ts`
- Runtime role safety: `tests/rls-catalog.test.ts`,
  `tests/tenant-guard-hardening.test.ts`

The representative set in the proof test covers tasks, hiring, exits,
goals, notifications, channels, ledger journals, bills and suppliers,
tenant configuration and files. The fail-closed test covers all of
them. Some append-only tables grant no DELETE or UPDATE to
`payroll_app`; the proof reads them as A instead of rewriting them.

## 3. Per-company keys

Each company has its own AES-256-GCM data key. It is stored wrapped
(`companies.dek_wrapped`) under a key derived from the master key
(`PAYROLL_MASTER_KEY`). Field values are sealed with the company key
and bound by AAD to `<companyId>:<table>:<column>:<rowId>`, so a value
cannot be moved to another row, column or company.

- Distinct key per company: `tests/company-keys.test.ts`: "each company gets a
  distinct data key"
- A's key cannot open B's data, clean error: same: "A's key cannot open B's
  data: a clean error, no plaintext"
- A wrong master opens nothing: same: "a stranger master key opens nothing and
  says so cleanly"
- Rotation re-wraps all keys, plaintext intact, old master stops: same:
  "re-wraps every company key, plaintext unchanged, ..."
- Resumable and idempotent: same: "is idempotent and resumable: a half-done
  run finishes"
- Repeated rotations: same: "two rotations in a row ..."
- Unreadable key counted, never overwritten: same: "a key no listed master
  opens is counted, never overwritten"
- Key format, AAD and tag checks: `tests/keyring.test.ts`,
  `tests/keyring-bytes.test.ts`, `tests/master-key-rotation.test.ts`
- Missing, short or repeated-byte master refuses start:
  `tests/config-production.test.ts`

## 4. Rotating the master key

1. Generate a new 32-byte random key, base64 encoded. Hold it only in
   your secret store.
2. Set `PAYROLL_MASTER_KEY` to the new key and
   `PAYROLL_MASTER_KEY_PREVIOUS` to the old one (comma separated,
   newest first if several). Restart the API: it now seals with the new
   key and still opens what the old one sealed.
3. Run the job with the same environment plus
   `JOBS_LIST_DATABASE_URL` (the `payroll_backup` login):
   `docker compose run --rm api rotate-master-key` (the entrypoint
   command in `deploy/entrypoint.sh`; the code is `main.ts
   rotate-master-key`). It prints one JSON line with `companies`,
   `users`, `pending` and `failed`.
4. Run it again until `pending` is 0 and `failed` is 0. It is safe to
   repeat and to run while the API serves.
5. Only then remove the old key from `PAYROLL_MASTER_KEY_PREVIOUS` and
   restart. If `failed` is above 0, a value is sealed by a key not
   listed: find that key before retiring anything.

Derived values (phone hashes, message action links) stay on the oldest
listed key by design, so retiring it needs a separate plan; the tests
in `master-key-rotation.test.ts` show this.

## 5. Deployment only (not decided or proven by this repository)

- Where the master key lives (secret store, hardware module or
  key-management service) and who may read it.
- Whether the master key is itself wrapped by an external key service,
  and which one; this repository only reads it from the environment.
- Rotation schedule and the owner of each rotation run.
- Who holds the break-glass copy, and how loss of the key is handled
  (loss means encrypted fields cannot be recovered).
- Setting the real role passwords and running `deploy/init-roles.sql`
  on the live database; confirming the runtime login is the
  `payroll_runtime` role.
- Running these tests against a real PostgreSQL (the integration
  tests) as well as the embedded one, before first use.
- Backup storage of `payroll_backup` dumps: they are readable data.
