# Security review of the merged build

- Reviewed commit: `8a0461b439269fac0fcf60b0d3e054048a4bb1b9` (branch `claude/affectionate-carson-0qoxdu`, merge "tenant configuration kernel"; the merge changes 266 files, +66,164 / -2,871 against its first parent).
- Date: 2026-11-29. Read-only review: no tracked file was changed. This report is the only commit.
- Method: reading code paths, then executing proofs against the real Hono app and in-process PostgreSQL (pglite) through the repo's own test harness (`packages/api/tests/helpers/test-app.ts`). The proofs were untracked scratch tests, deleted after running; reproduction steps are at the end. `pnpm install --frozen-lockfile --ignore-scripts` was run to execute them; `node_modules/` is git-ignored and untracked.
- Evidence labels: **Confirmed (executed)** = a test ran and produced the stated output. **Confirmed (code path)** = the code was read end to end, not run. **Plausible** = needs a condition I could not check.

## Tools and limits, stated plainly

- Skills: `differential-review` and `owasp-security` were loaded and applied. For differential-review I classified the merge by risk (migrations 2001 to 2010, `packages/tenant`, the finance kernel 1800 to 1802, auth and route changes) and read git history for the removed or rewritten security code; I did not run its adversarial-modeler agent. For owasp-security I walked the Top 10:2025 categories against the entry points (see the baseline table). The `claude-security` skill was not run. No SAST tool (semgrep, CodeQL) was run.
- A shell hook (CC Safety Net) blocked one command because it named an npm config file. I did not retry or work around it; dependency pinning was checked from the `package.json` files instead.
- Not reviewed: `packages/tenant` beyond `pack.ts` and `tenants.ts` (`merge.ts`, `registry.ts`, `dry-run.ts`, the hand-written `sha256.ts` were not read); `packages/time-client`, `engine`, `wps`; `apps/web/e2e`; `apps/web/src/docs/DocPage.tsx` and `docs/images.ts` (only grepped for `innerHTML`, iframe and `href` sinks: none found); most of `apps/web/src` beyond exports, docread, PRO and sign-in; `channels/notify|render|prefs`; goals, tasks and hiring handlers beyond sampling; `deploy/check-env.mjs`. The Postmark header-trust assumption was not checked against Postmark's documentation. The IDOR work is a sample, not every route.

## Ranked findings

### 1. HIGH, confirmed (executed): `inviteUser` skips MFA step-up, so a password-only owner session can plant a second owner

- Location: `packages/contract/src/routes-account.ts:46` (`inviteUser` is `ten(OWNER, ...)` with no `mfa: true`); `packages/contract/src/user.ts:43` (`InviteRequest.role` is the full `Role` enum, including `owner`); handlers `packages/api/src/routes/users.ts` (`inviteUser`, `acceptInvite`). The sibling `changeUserRole` (`routes-account.ts:43`) is `mfa: true`.
- Path: stolen owner password -> `POST /v1/auth/login` with no `totp` field returns a session with `mfa=false` (`auth/login.ts`) -> `POST /v1/users/invite {role:"owner"}` -> `POST /v1/auth/accept-invite` -> attacker enrols their own authenticator and logs in with a code -> every MFA-gated route is open: `approvePayRun`, salary and bank writes, SIF download, API keys, webhooks, SSO settings, `changeUserRole`. `approvePayRun`'s separation-of-duties rule (`payroll/pay-runs.ts:200`, creator may not approve) is met because the attacker is a different user, so the control meant to stop one-person payroll fraud supplies the attacker's second identity.
- Executed: the control `PATCH /v1/users/{id}` with the non-MFA session returned `403 MFA_REQUIRED`; `inviteUser {role:"owner"}` with the same session returned `201`; accept returned `200`; the new owner (MFA enrolled by the attacker) demoted the real owner to employee with `200`.
- Fix: add `mfa: true` to `inviteUser`. Do the same for the other owner-only writes that lack it (found by listing routes with `roles == [owner]`, non-GET, no `mfa`): `updateCompany` (WPS employer id and bank routing code), `documentSettingsPut`, `letterTemplateNativeReview`, `emiratisationSettingsPut`, `testWebhookEndpoint`, `redeliverWebhook`. Add a contract test that fails when such a route lacks `mfa` and is not on an explicit allow-list. Write an audit alert and notify existing owners when an owner invite is issued. Consider a recent-MFA window (see finding 11).

### 2. MEDIUM, confirmed (executed): no throttling on the public, expensive endpoints (OWASP A06, A07; ASVS 6.3.1)

- Location: `packages/api/src/http/rate-limit.ts` (in-memory fixed window; its only caller is `letters/letters.ts:65`); scrypt N=2^16, 64 MiB per hash (`deps.ts:49`) in `routes/auth.ts:60` (`signup`, hashes before the email-exists check at `routes/auth.ts:40`), `auth/login.ts` (`login`), `routes/users.ts:126` (`acceptInvite`). The public hook branch buffers the whole body before any authentication (`http/context.ts:227`); the email hook allows 36,000,000 bytes (`contract/src/routes-channels.ts:149`) and checks its Basic header only in the handler (`inbound/intake.ts`).
- Exploit: an unauthenticated client sends concurrent logins or signups to exhaust CPU and memory (scrypt shares Node's thread pool with file and DNS work, so the API slows for everyone; plausible, not load-tested); signup also creates unlimited companies with wrapped data keys and seeded templates.
- Executed: 40 rapid wrong-password logins returned zero `429`.
- Breaks the owner baseline "rate-limit logins, OTPs, invites and every AI or paid call".
- Fix: per-IP and per-email token buckets in a shared store (`rate_counters` and `channels/rate.ts` already exist); a global semaphore around scrypt; check email existence before hashing; CAPTCHA or email verification on signup; check the hook credential before buffering large bodies.

### 3. MEDIUM, confirmed (executed): anyone can lock any account, and responses enumerate accounts

- Location: `auth/login.ts:12-13` (5 failures lock 15 minutes), `:65` (an SSO-only user has no hash, so no scrypt call and a timing difference; code path), `:120` (`credentialError` returns `ACCOUNT_LOCKED` versus `INVALID_CREDENTIALS`); `routes/auth.ts:40,65` (`EMAIL_TAKEN`); `sso/service.ts:91-95` (a locked user gets `SSO_NOT_LINKED`, so the lock also blocks SSO; code path).
- Exploit: five wrong passwords for a known email lock the real user for 15 minutes, repeatable, with no per-IP cost; lock the owner on pay day. Executed: six wrong attempts returned `401` x5 then `423`; the correct password then also returned `423`. Enumeration: an unknown email returns `401 INVALID_CREDENTIALS`, a locked known email `423 ACCOUNT_LOCKED`, signup of a known email `409 EMAIL_TAKEN` (all executed).
- No account-level security event is recorded for a failed login or a lockout: the per-request log carries only route and status (`http/log.ts`), and only MFA enrolment writes a security line. Nothing can alert on a credential-stuffing run (ASVS 16.3.1 is L2).
- Fix: throttle on (IP, email) with growing delay rather than a hard per-email lock; one response for unknown, wrong and locked; email verification on signup; write a failed-login and a lock event.

### 4. LOW to MEDIUM, confirmed (code path): the SSO invite path lacks the "invite spent by exit" guard

- Location: `routes/users.ts:170` (password path calls `assertInviteNotSpentByExit`); `sso/accounts.ts:94-124` (`inviteAccept` does not, and does not call `assertEmployeeFree`). `inviteAccept` throws `EMAIL_TAKEN` for any existing user, so it only ever creates a new user: it grants first access, it does not restore a revoked membership.
- Mitigation that exists: revoking a leaver's access marks their open invites used (`exits/revoke.ts:26-30`). The gap is an employee-linked invite issued after that revoke but before the exit closes, accepted through SSO by a matching verified Google or listed Entra identity. Narrow, and it needs HR to issue the invite.
- Fix: move the exit and employee-free checks into `openInvite` so every path shares them, and add an SSO test beside the password one. A second user for the same employee is blocked only by the unique index (`013_one_user_per_employee.sql`), likely a 500 rather than a 409 (plausible).

### 5. LOW, confirmed (code path): the browser CSV writer is weaker than the server writer (OWASP A05)

- Location: `apps/web/src/lib/csv.ts:23` (`guard` regex `^[=+\-@\t\r]`) and `:27` (`quote` quotes only `"`, comma, CR, LF) against the server `packages/api/src/http/csv.ts:9-10` (also guards leading spaces and full-width signs, and quotes `;`).
- Exploit: free text such as `x;=cmd` is written unquoted; in a semicolon-delimited spreadsheet locale it splits into two cells and the second starts with `=` (plausible; needs that locale). A leading space or full-width sign passes the guard (plausible in Excel).
- Not affected: the XLSX writer (`lib/xlsx.ts:140`, inline strings, XML-escaped) and the interim SpreadsheetML writer (`people/appraisal/exportRows.ts:40`, `ss:Type="String"`); PDF text goes through `literal()` and `info()` which escape `( ) \` (`pdf/engine/encode.ts`, `writer.ts:27`).
- Fix: move the server writer into a shared package and use it in the browser.

### 6. LOW, confirmed (code path): fail-open demo default and missing site headers

- Location: `apps/web/src/config.ts:13` (`VITE_API_MODE` defaults to `"mock"`); `apps/web/src/demo/sign-in.ts` (role chosen by a `localStorage` word, "No password"); `apps/web/src/api/mock/handlers-auth.ts:15` (constant TOTP secret in the bundle); `render.yaml` and `render.live.yaml` (currently identical).
- `git log -- render.yaml` shows `aa59497f chore(deploy): switch Blueprint to the real demo build for hr-payroll-demo-site`, so the deployed static site is the real `apps/web` demo build in mock mode, with fictional data only. Safe for that purpose; unsafe if the same build is ever pointed at real people. Fix: default to `http`, make `mock` opt-in, and fail the production build when `mock` is set for a non-demo target.
- Headers: only `X-Content-Type-Options`, `Referrer-Policy`, `X-Robots-Tag` and cache rules; no CSP, `frame-ancestors` or HSTS, and no CSP meta in `index.html`. The API sets `nosniff`, a sandbox CSP and `no-store` on downloads only; ordinary JSON carries no `Cache-Control: no-store`.

### 7. LOW, confirmed (code path): the PRO share portal is client-side demo code with a guessable token

- Location: `packages/demo-data/src/wpf-pro.ts:237` (`proToken`: `c<seq>-<6 base-36 chars of a non-cryptographic hash of rowId#seq>`); `apps/web/src/pro/ProPortal.tsx:22` ("the link is the access"); `pro/ShareWithPro.tsx` (the package includes passport number and contact). The contract has no PRO route; state is in memory.
- Ship condition for a server version: 32 random bytes, stored hashed, expiring, revocable, scoped to one case, rate-limited public route, audit entry, no personal fields beyond what the PRO needs.

### 8. LOW, confirmed: supply chain and repository hygiene (OWASP A03, A08; owner baseline)

- Actions are pinned to major tags, not commit SHAs: `.github/workflows/ci.yml:25,36,55,86,105` (`actions/checkout@v5`), `.github/actions/setup/action.yml:10,13` (`pnpm/action-setup@v4`, `actions/setup-node@v5`). `ci.yml` admits it in its header. Positive: `permissions: contents: read`, no `pull_request_target`.
- Root `.gitignore` has no `.env` rule (only `deploy/.gitignore` and `apps/web/.gitignore` do).
- Docker base image `node:22-bookworm-slim` is by tag, not digest; the runtime runs through `tsx`.
- Positive: every dependency in every `package.json` is exact-pinned; `pnpm audit --prod` returned "No known vulnerabilities found" (2026-11-29; dev dependencies not audited); history scan: `git log --all -p -G` for private-key, AWS, Stripe, GitHub and Slack token patterns, and added file names matching `.env`, `.pem`, `id_rsa`, `credentials`, found only fake keys in test fixtures (`apps/web/tests/unit/intel-people-rules.test.ts`, `packages/tenant/tests/tenant.test.ts`) and the two `.env.example` files. The first scan I ran used `-S` and was too narrow; I did not re-run it with every pattern across all objects, so treat this as a good-faith scan, not proof.

### 9. LOW, confirmed (grep): EXIF is not stripped from uploads

- Location: `packages/api/src/files/files.ts` (`storeFile`) and `receipts/receipts.ts` store the original JPEG bytes; a grep for "exif" in `packages/api/src` and `apps/web/src` found nothing. The owner baseline says "validate uploads (real type, size, strip EXIF)". GPS and device data in a receipt photo or document image remain in the encrypted blob and are served back as uploaded.
- Fix: re-encode JPEGs server-side (or reject EXIF) before sealing; keep the sha256 of the stored bytes.

### 10. LOW (latent, no reachable path today): tenant-configuration guards are partial

- Location: `packages/api/migrations/2002_tenant_config.sql:18,25` (`reviewed_by` nullable, no FK to users or memberships); `2004_tenant_pack_reviews.sql` (no FK to a version, `author` and `reviewer` are free uuids); `2009_tenant_guards.sql` (`tenant_profile_guard` proves only that some version row was written in the same transaction by `xmin` match, not that it was reviewed; `tenant_sandbox_no_outbound` treats a missing profile as "not a sandbox"); `routes/auth.ts:34` (`createAll` creates no `tenant_profile`, `tenant_config_current` or `tenant_role_grants`; the `2010` backfill ran once for the companies that existed then); `packages/tenant/src/pack.ts:42` (`signature` is optional in the schema, and the digest is an unkeyed hash of the pack's own content, so integrity depends on a server that does not exist yet; the file says "signature not checked in the demo").
- Nothing in `packages/api/src` reads or writes these tables (grep), and the pack code is demo-only, so no exploit exists today. When the registry is wired: require a non-null reviewer who holds a live owner or reviewer membership in the same company, require the ed25519 signature on apply, create the profile rows in `signup`, and test that a sector change fails without a new reviewed version.
- Migration `2007` replaced the fixed role CHECK with a regex, while the contract `Role` enum stays at four values. A role outside the enum fails closed (`checkRole` uses `def.roles.includes`) and I found no `role !== "employee"` fall-through, so this is safe now.

### 11. LOW, design notes

- `session.mfa` is set at login and stays valid for the whole 8-hour session (`auth/session.ts:6`), so there is no recent-MFA requirement before `approvePayRun` and similar actions.
- `users`, `sessions`, `sso_states` and `sso_identities` have no RLS and `payroll_app` can read and update every row (`db/tenant.ts:10`, deliberate). A future handler bug would expose every `password_hash` and `mfa_secret_enc` (the latter is encrypted under the master key). The SQL sweep below found no such bug today.
- One master key wraps every company key with no rotation (`deploy/.env.example`).
- Finance kernel: `ledger_ext_map.ext_code` (`1801_ledger_kernel.sql:93`) is free text up to 40 characters that will go into client GL files; once an export exists it needs the formula guard. No ledger route exists yet.
- Inbound email authentication relies on the Postmark `Authentication-Results` header position, marked "UNVERIFIED" in `postmark-inbound.ts`; with no `INBOUND_EMAIL_AUTHSERV_ID` every sender is flagged unverified, which fails safe. Plausible only.

## Baseline check against the owner's security rules

| Rule | Status |
|---|---|
| Server-side authorization on every request | Met on everything sampled: central `authenticate`, `resolveTenant`, `checkRole`, `checkMfa` in `http/context.ts`; API keys default-deny. Exception: finding 1 (MFA flag missing on a route). |
| Row-level security, test by changing ids | Met. Executed catalog check: 115 tables; every table except `schema_migrations`, `sessions`, `sso_identities`, `sso_states`, `users` has RLS enabled and forced; 125 policies, none without `app_company_id()`; no RLS table lacks a policy; `payroll_app` holds DELETE only on three WFH tables. Executed cross-tenant probes: A's token with B's company header gave `403 TENANT_FORBIDDEN`; A's company with B's employee id gave `404` for read, salary write and bank read; positive control: A reading its own employee gave `200`. |
| Rate limits on logins, OTP, invites, AI and paid calls | Not met: findings 2 and 3 (no AI calls exist in the API; the receipt reader is a null OCR port; letter renders are limited to 20 per user per minute). Inbound email, WhatsApp and API keys have database-backed limits. |
| Input and upload caps | Met: 1 MiB default body limit, 10 MiB decoded upload cap checked before decoding, 7.5 MB receipts, per-day file quotas, zip and PDF reader budgets in the browser. |
| Strip EXIF, validate real type | Type: met (magic bytes, name forced to the sniffed type). EXIF: not met (finding 9). |
| Errors never leak internals | Met: one mapper (`http/errors.ts`) returns a code, fixed message and request id; unknown errors become `INTERNAL`; request log has no body or header. Minor: account-state codes in finding 3. |
| Secrets in env only, nothing in client code | Met: no service-role or secret key found in the repo or bundle sources; `check-env.mjs` refuses the placeholder file. |
| Pin dependencies and Actions to SHAs | Dependencies met; Actions not met (finding 8). |

## Checked and found sound

- SQL: every interpolated identifier comes from a fixed map (`goals/goals.ts:97`, `tasks/task-update.ts:66`, `time/settings.ts:72`, `wfh/consent.ts:44`); values are parameterised; array literals are built from regex-validated role names. No injection found.
- Intra-tenant access (sample, executed): an employee and an unrelated manager got `404` on another employee's record, leave balances, terms, time profile and documents, `403` on bank, and list calls returned only their own row; an employee got `403` on the audit log. Read, not run: leave approve (`leave/requests.ts:148`, manager only for direct reports), application visibility (`hiring/applications.ts:41`), payslip read (`payroll/payslips.ts`, owner or hr, or own approved run), approval decisions (`approvals/decide.ts`: excluded submitter, claimant users and earlier approvers, step role and grant checked at decision time), receipts, expenses. The earlier salary probe was dropped: there is no `GET .../salary` route, so its `404` proved nothing.
- Uploads and downloads: strict base64, size cap before decoding, magic-byte sniff (PDF, PNG, JPEG only), name sanitised and extension forced, AES-GCM with company AAD, sha256 verified on read, key regex blocks traversal (`storage/fs-blob.ts`), downloads always attachments with `nosniff` and a sandbox CSP. Brand assets are limited by a CHECK to PNG or JPEG of at most 1 MB (`2006`).
- Letter PDFs: every value HTML-escaped, CSP `default-src 'none'`, JavaScript off, non-`data:` requests aborted, a dead proxy as a second layer, a fresh browser context per render (`pdf/letter-html.ts`, `chrome-renderer.ts`). `CHROME_NO_SANDBOX=1` is opt-in.
- Webhooks: https only, no IP literals, no redirects, every resolved address checked against private ranges (IPv4 and IPv6 forms) and then pinned for the connection (`webhooks/url-guard.ts`, `deliver.ts`, `http-node.ts`); HMAC-SHA256 signatures.
- API keys: 256-bit secret stored as SHA-256, constant-time compare, default-deny scope map, never MFA, service users cannot log in, salary and bank hidden from keys without `payroll:read` (`people/redact.ts:54`).
- SSO: PKCE S256, state binding and nonce, RS256 only, audience, issuer and time checks, identity keyed on `sub` or `tid:oid`, never on email; JIT creates only the `employee` role (`sso/identity.ts`, `id-token.ts`).
- Hooks: the WhatsApp hook uses HMAC-SHA256 over the raw body with constant-time compare; the email hook uses a constant-time Basic credential plus a per-company mailbox secret, daily limits and replay marks; calendar feed tokens are 256-bit, stored hashed, one `404` for every failure.
- Pay-run approval: owner with MFA session, not the creator, draft only, inputs re-hashed (`payroll/pay-runs.ts:194-213`).
- Server CSV writer (`http/csv.ts`) guards `= + - @`, tab, CR, leading spaces, full-width forms and quotes `;`.
- Web: no `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `document.write`, iframe or embed in `apps/web/src`; the http-mode token lives in memory only (`api/auth-memory.ts`); the docread zip and PDF readers cap entries (40), sizes, inflated bytes (2 MB), streams and pages and verify CRCs; zip entry names that climb out of the folder are refused.
- Deployment: compose binds the API to 127.0.0.1, read-only root, dropped capabilities, separate owner, runtime and backup roles; `assertRuntimeRole` refuses a superuser, BYPASSRLS or table-owning runtime role; all `SECURITY DEFINER` functions pin `search_path` and revoke `PUBLIC`; migrations run in a transaction, so the `NO FORCE` window in `2010` is not visible to other sessions and the executed catalog check shows FORCE restored.

## Reproducing the executed proofs

Scratch tests (deleted, not committed) used `signup`, `enrolOnly`, `login`, `call`, `makeApp` from `packages/api/tests/helpers/test-app.ts`; run with `pnpm --filter @payroll/api exec vitest run <file>`.

1. Finding 1: signup, enrol MFA, `login` without `totp`, `PATCH /v1/users/{id}` expects `403 MFA_REQUIRED`, `POST /v1/users/invite {role:"owner"}` expects `201`, accept, enrol MFA as the new user, `login` with a code, `PATCH /v1/users/{victim} {role:"employee"}` returned `200`.
2. Findings 2 and 3: six wrong logins then the correct password; an unknown email; signup of an existing email; 40 rapid logins counted for `429`.
3. Baseline table: `pg_class`, `pg_policies` and `information_schema.role_table_grants` queried through `ctx.deps.db`; two owners in two companies with the cross-header and cross-id requests listed above.

## Suggested order of fixes

1. Finding 1 (one line plus a contract test), with finding 3's event logging.
2. Finding 2 before the API is exposed publicly.
3. Findings 3 (lock policy), 4 and 9.
4. Findings 5 to 8, then 10 and 11 as the tenant registry, PRO portal and finance export are built.

## Fix status (findings 1 to 5) and what stays open

Fixed on branch `worktree-agent-ae38eb8fed5ef1a7b` (not pushed):

1. `mfa: true` on `inviteUser`, `updateCompany`, `documentSettingsPut`,
   `letterTemplateNativeReview`, `emiratisationSettingsPut`,
   `testWebhookEndpoint`, `redeliverWebhook`; a contract test fails when
   an owner-only write lacks it and is not on a named list.
2. Sign-in, signup, accept-invite and the SSO callback are limited per
   address before any hash (`http/auth-throttle.ts`); a gate bounds
   concurrent scrypt hashes; the email hook checks its credential before
   the body is read.
3. Sign-in answers 401 for unknown, wrong, delayed and SSO-only (one
   hash each); wrong passwords are delayed per (account, address), not
   locked; wrong codes are delayed per account in the database
   (migration 2014), counted only after the password was right; signup
   no longer answers 409; failures are logged by user id.
4. The invite-spent-by-exit guard sits in `openInvite`; the SSO path also
   checks the employee is free.
5. The browser CSV writer matches the server writer.

Open, stated plainly:

- **The throttle counters are per process.** The address limits and the
  (account, address) delays live in memory (`http/auth-throttle.ts`):
  a restart clears them and a second API instance has its own. They
  must move to a shared store with TTLs before the API runs as more
  than one instance. Only the wrong-code delay is in the database.
- **No limit on wrong passwords across addresses.** A distributed
  guesser is slowed by the per-address limits and the scrypt cost, and
  an alert is logged (`auth.account-under-attack`), but the account is
  not delayed for everyone: that would let a stranger delay the real
  user.
- **Signup still tells new from taken by its success.** A new signup
  returns a session and a taken email returns 400; closing that needs
  email verification before the session.
- **`TRUST_PROXY_HOPS`** must equal the number of proxies in front of
  the API. At 0 behind a proxy every caller shares one address key, and
  that key can become a "trusted network" for the code delay.
- **A full table falls back to an overflow bucket per network prefix**
  (an IPv4 /24 or IPv6 /64, 50 times one key's limit). Only entries at
  or near their limit, or in a delay, are never evicted; the rest can
  be. A flood from one prefix uses up its own prefix's share and is
  refused (429 for addresses, 401 for sign-in pairs); other prefixes
  are not affected.
- **The in-memory limiter is per process and best effort.** It is not
  shared across instances and a restart clears it. A shared database
  or Redis store with TTLs is required before the API runs as more
  than one instance.
