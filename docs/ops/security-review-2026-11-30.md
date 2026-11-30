# In-house security review and requirement mapping

Date: 2026-11-30. Item SEC-020. Written in-house, by the build team, not
independent. It is not an audit, not a certification, and no authority or bank
has accepted or reviewed it. Independent testing and independent certification
are planned and not claimed.

## Scope and method

Who: the build team that wrote the code, reading its own work. That is a
limit: the same people built and judged it. Nobody outside the team has tested
it.

What was read: docs/ops/security-checklist.md, runbook.md,
monitoring-runbook.md and ops-kit-report.md; packages/api/src (auth, crypto,
http, db, audit, files, channels, apikeys, sso, webhooks, approvals);
packages/api/migrations (row-level security); deploy/ (compose file, env
check, role script, audit verify tool); .github/workflows/ci.yml; rows SEC-001
to SEC-020 of docs/marketing/inventory/MASTER-FEATURES.md;
docs/legal/register.md; the earlier review
docs/verification/2026-11-29-security-review.md; and the new notes
docs/ops/tenant-isolation-and-keys.md, server-hardening.md,
hosting-and-residency.md and developer-guide.md.

How: each claim was checked against the code that is supposed to do it and
against the test that names it, not against the document that states it. A
claim with no code or no test is listed as a finding. Nothing was run against
a live deployment, no traffic was sent to a running server, and no outside
tool (scanner, fuzzer) was used.

The same mapping is shown inside the product, on Setup, Security review
(apps/web/src/security-review/data.ts). A unit test
(apps/web/tests/unit/security-review-data.test.ts) checks that every file
named as evidence for a built row exists and that this note and the page never
claim assurance.

## Status words

  - **built-and-tested**: the code exists and a named test covers it.
  - **built-deployment-sets-value**: the code exists; a value or a choice (where
  a key is held, which channel is on, where it is hosted) is set by the
  deployment.
  - **deployment-only**: nothing in the product does it; the operator must
  provide it, and the runbook says how.
  - **not-built**: the product does not do it yet.
  - **planned**: intended, not done, and nothing is claimed.

Rows by status: built-and-tested 13; built-deployment-sets-value 3;
deployment-only 4; not-built 3; planned 2.

## Findings

Severity is the build team's judgement of risk if the product held real
payroll data today: high, medium, low. Status: open unless stated.

### F1. HIGH: The web app has no real sign-in

  - File: apps/web/src/demo; apps/web/src/api
  - Risk: The browser app runs on a demonstration store. Roles are switched on
  screen and nothing proves who the person is. Pages marked BUILT-DEMO in
  MASTER-FEATURES are screens, not enforced controls; the enforced controls are
  in packages/api, which the demonstration does not call. Anyone reading a
  feature list could assume the screen enforces what the server does.
  - Fix: Connect the web app to the API sign-in before any real data is entered,
  and say plainly on every SEC row which of the two is meant. Until then the
  demonstration host must not hold client data (the inventory already says so
  for SEC-019).
- Status: open

### F2. MEDIUM: Second step is optional for most accounts

  - File: packages/api/src/auth/guard.ts (secondStepPending, checkMfa)
  - Risk: A limited session exists only for people who have enrolled an
  authenticator. A person who never enrols is not stopped on routes that are not
  marked for the second step. Marked routes (about 50 in the contract) do refuse
  them.
  - Fix: Add a company setting that requires enrolment for HR, finance and owner
  roles, and refuse company routes until done.
- Status: open

### F3. MEDIUM: No idle timeout on the server

  - File: packages/api/src/auth/session.ts
  - Risk: A server session lasts 8 hours from sign-in whatever the activity. The
  10-minute idle sign-out lives in the browser demo (apps/web/src/session), so a
  stolen token is good for up to 8 hours and a tab closed without signing out
  stays open.
  - Fix: Add an idle limit to the session row (last seen time, refreshed on use)
  and a shorter absolute limit for HR and finance roles.
- Status: open

### F4. MEDIUM: Audit chain is only anchored in its own database

  - File: packages/api/src/audit/audit.ts; deploy/verify-audit-chain.ts
  - Risk: Hash chaining plus triggers that refuse UPDATE, DELETE and TRUNCATE
  catch a partial edit. Someone holding the owner role can disable the triggers
  and recompute the whole chain from the first altered row, and the verify tool
  would pass. No newest-hash value is kept anywhere else.
  - Fix: Publish the newest hash of each company chain on a schedule to a store
  the database owner cannot write (a separate account, a write-once bucket, or
  an email to the client), and have the verify tool compare it.
- Status: open

### F5. MEDIUM: Master key sits in an environment variable

  - File: docs/ops/security-checklist.md; packages/api/src/crypto/keyring.ts
  - Risk: Anyone with root or container access on the host can read the key that
  wraps every company's data key. Rotation is built (rotate.ts, tested) but no
  hardware module or cloud key service is used. Derived values (phone
  fingerprints, action links) stay on the oldest key.
  - Fix: Read the key from a secret manager at start, restrict host access, and
  plan a key service. Document who can read it.
- Status: open

### F6. MEDIUM: No vulnerability scanning in CI

  - File: (missing) .github/workflows/ci.yml
  - Risk: No dependency audit, image scan, SBOM, secret scanning or signing
  runs. The database image is pinned by tag, not digest. The image carries dev
  dependencies.
  - Fix: Add a dependency audit and a secret scan to CI, pin the postgres
  digest, and build the image from production dependencies only.
- Status: open

### F7. MEDIUM: Backups are unencrypted and unscheduled

  - File: docs/ops/runbook.md section 4
  - Risk: Dumps are written in clear on the host, with no automatic schedule,
  copy off the host or retention. The restore test was run once on a test stack.
  - Fix: Encrypt dumps (for example with age), copy off-host, schedule them, and
  repeat the restore test monthly as the runbook says.
- Status: open

### F8. MEDIUM: TLS is not shipped

  - File: deploy/docker-compose.yml
  - Risk: The operator must add a TLS proxy. The API sends a strict-transport
  header whether or not TLS is present. The link between the API and PostgreSQL
  inside compose is plain.
  - Fix: Ship a reference proxy configuration; require sslmode for any database
  that is not on the same host.
- Status: open

### F9. MEDIUM: No external penetration test

  - File: docs/ops/security-checklist.md
  - Risk: None has been done. This review is the build team reading its own
  work.
  - Fix: Commission an independent test before real payroll data. Planned, not
  claimed.
- Status: open

### F10. LOW: No virus scan on uploads

  - File: packages/api/src/files/files.ts
  - Risk: Uploads are checked by real type, size and quota and photos lose
  location data, but a PDF may carry active content for the reader that opens
  it.
  - Fix: Scan on upload or serve downloads with a sandbox policy (the API
  already sends deny-all content policy) and tell users.
- Status: open

### F11. LOW: No subprocessor list for customers

  - File: deploy/docker-compose.yml
  - Risk: Email delivery, WhatsApp, Google and Microsoft sign-in and error
  reporting are optional and off by default, but no customer-facing list names
  them, what they receive, or where they run.
  - Fix: Publish a list from the settings that are on in a given deployment.
- Status: open

### F12. LOW: No email check at sign-up; invite token is a bearer secret

  - File: docs/ops/security-checklist.md
  - Risk: Sign-up does not verify the address and an invite is accepted by
  whoever holds the token. Sign-up is off by default in a deployment
  (SIGNUP_ENABLED).
  - Fix: Verify the address before the account can sign in; bind invites to the
  invited address.
- Status: open

### F13. LOW: Letters need a browser engine that the image lacks

  - File: docs/ops/security-checklist.md
  - Risk: The API image has no Chrome, so letters answer 503 there. When added,
  it must run as a non-root user with its sandbox on.
  - Fix: Add it with the sandbox on and without the no-sandbox flag, and test
  it.
- Status: open

### F14. LOW: Webhook replay window is not enforced by us

  - File: packages/api/src/webhooks/sign.ts
  - Risk: Each delivery is signed with a timestamp, but rejecting old ones is
  left to the receiver (documented, not enforced).
  - Fix: Say so in the developer guide; offer a sample verifier.
- Status: open

### F15. LOW: No edge protection

  - File: docs/ops/security-checklist.md
  - Risk: No web application firewall and no rate limits at the edge. In-app
  limits are shared through the database; each sign-in still costs a 64 MiB
  hash.
  - Fix: Add per-address limits in the reverse proxy and keep the trusted-proxy
  count equal to the real one.
- Status: open

### F16. INFO: The security checklist is behind the code

  - File: docs/ops/security-checklist.md
  - Risk: It still lists master key rotation, security headers, statement
  timeouts and the EXIF strip as open or missing; the code has rotate.ts,
  security-headers.ts, a 30 second statement limit in db/pg.ts and
  files/strip-metadata.ts, each with tests. A reader would underrate the
  product, and a stale list erodes trust in the rest.
  - Fix: Update the checklist from server-hardening.md, which names the tests.
  Not edited here because the file belongs to another task.
- Status: open

### F17. INFO: No breach-notification or data-law procedure

  - File: docs/ops/runbook.md section 7
  - Risk: The runbook says to involve counsel. There is no written notification
  procedure, retention schedule reviewed by counsel, or answer for the open
  question on deleting a person's data (SEC-021).
  - Fix: Needs the owner's legal ruling; write the procedure after it.
- Status: open

### F18. INFO: Business continuity is one host

  - File: deploy/docker-compose.yml
  - Risk: No failover, second site, or stated recovery time or data-loss limit.
  - Fix: State the recovery targets the deployment aims at and design to them.
- Status: open

## Checked and found as claimed

  - Row-level security is enabled and forced on every table with a company
  column, with a build test that fails on a new table that forgets it
  (packages/api/tests/rls-coverage.test.ts), and the API refuses to start under
  an unsafe database role (src/db/role-check.ts).
  - Passwords: 12 characters minimum, scrypt at N 65536, common and own-detail
  refusal, constant-time compare; session tokens stored only as a hash.
  - Each recovery or sign-in code works once; five wrong passwords lock for 15
  minutes; money and access routes need a code from the last 15 minutes.
  - Field encryption is AES-256-GCM with the company, table, column and row
  bound into the associated data; master key rotation re-wraps without rewriting
  fields.
  - Security headers are set on every API answer; logs carry no bodies, headers
  or tokens.
  - Outgoing webhook addresses are limited to https, port 443, named hosts, and
  blocked private ranges (src/webhooks/url-guard.ts).

## Mapping of common requirement areas to what the product does

Each block gives the area, what the product does in plain words, the evidence
(repo paths; tests are in packages/api/tests or apps/web/tests/unit) and the
status. This is a map of evidence, not a statement that any requirement is
met.

### Identity and access

  - What the product does: People sign in with a password of at least 12
  characters, hashed with scrypt; common and own-detail passwords are refused;
  five wrong tries lock the account for 15 minutes; Google or Microsoft sign-in
  is optional and tied to the company domain.
- Evidence:
  - packages/api/src/auth/password.ts
  - packages/api/src/auth/password-policy.ts
  - packages/api/src/auth/login.ts
  - packages/api/src/sso/service.ts
  - packages/api/tests/auth.test.ts
  - packages/api/tests/sso.test.ts
  - packages/api/tests/auth-throttle.test.ts
- Status: built-and-tested

### Multi-factor sign-in

  - What the product does: A time-based code (TOTP) is the second step; each
  code works once; routes marked for it refuse a session without a code; money
  and access routes need a code from the last 15 minutes; recovery codes exist.
  Enrolment is not forced on every account (see the review findings).
- Evidence:
  - packages/api/src/auth/totp.ts
  - packages/api/src/auth/guard.ts
  - packages/api/src/auth/step-up.ts
  - packages/api/tests/totp.test.ts
  - packages/api/tests/second-step.test.ts
  - packages/api/tests/owner-step-up.test.ts
  - packages/api/tests/account-recovery.test.ts
  - apps/web/src/second-step/rules.ts
  - apps/web/tests/unit/second-step-rules.test.ts
- Status: built-and-tested

### Session management

  - What the product does: On the server a session lasts 8 hours from sign-in,
  only a hash of its token is stored, and sign-out ends it at once. The browser
  demo signs out after 10 minutes without activity. The server has no idle
  timeout of its own.
- Evidence:
  - packages/api/src/auth/session.ts
  - apps/web/src/session/machine.ts
  - apps/web/tests/unit/session-machine.test.ts
  - packages/api/tests/revocation.test.ts
- Status: built-and-tested

### Least privilege and separation of duties

  - What the product does: Every route checks the caller's role on the server;
  named seats open only their own pages; a request that needs a second person
  cannot be decided by its maker; API keys start with no access; the IT manager
  sees no pay.
- Evidence:
  - packages/api/src/auth/guard.ts
  - packages/api/src/approvals/assert-decidable.ts
  - packages/api/tests/assert-decidable.test.ts
  - packages/api/tests/apikeys.test.ts
  - apps/web/src/nav/seats.ts
  - apps/web/tests/unit/seat-matrix.test.ts
  - apps/web/tests/unit/mask-leaks.test.ts
- Status: built-and-tested

### Encryption in transit

  - What the product does: The API sends a strict-transport header and refuses
  unsafe settings, but TLS itself is not shipped: the operator puts a TLS proxy
  in front. The link to the database inside the compose network is not
  encrypted.
- Evidence:
  - packages/api/src/http/security-headers.ts
  - packages/api/tests/security-headers.test.ts
  - docs/ops/runbook.md
  - docs/ops/security-checklist.md
- Status: deployment-only

### Encryption at rest: sensitive fields and files

  - What the product does: Salaries, bank numbers, ID numbers, payslips, bank
  files, sign-in secrets and stored files are sealed with AES-256-GCM under a
  key for each company, bound to the row so a value cannot be moved.
- Evidence:
  - packages/api/src/crypto/keyring.ts
  - packages/api/tests/keyring.test.ts
  - packages/api/tests/keyring-bytes.test.ts
  - packages/api/tests/employee-crypto.test.ts
- Status: built-and-tested

### Encryption at rest: disks and backups

  - What the product does: Disk encryption and encrypted backup copies are the
  host's job. The product writes dumps in clear and does not encrypt or move
  them off the host.
- Evidence:
  - docs/ops/runbook.md
  - docs/ops/security-checklist.md
- Status: deployment-only

### Key management

  - What the product does: A master key wraps each company's data key; a
  rotation job re-wraps them and the previous keys are listed during rotation.
  Where the master key is held (a secret manager, an environment variable) is
  the deployment's choice; no hardware module or cloud key service is built in.
- Evidence:
  - packages/api/src/crypto/keyring.ts
  - packages/api/src/crypto/rotate.ts
  - packages/api/tests/master-key-rotation.test.ts
  - deploy/check-env.mjs
  - deploy/check-env.test.mjs
  - docs/ops/runbook.md
  - docs/ops/tenant-isolation-and-keys.md
- Status: built-deployment-sets-value

### Tenant isolation

  - What the product does: Row-level security is on and forced for every table
  that holds company data; the API's database login is not a superuser and the
  API refuses to start if it is; a build test fails when a new table forgets the
  rule.
- Evidence:
  - packages/api/migrations/001_tenancy.sql
  - packages/api/src/db/role-check.ts
  - packages/api/src/db/tenant.ts
  - packages/api/tests/rls-coverage.test.ts
  - packages/api/tests/rls-catalog.test.ts
  - packages/api/tests/tenant-isolation.test.ts
  - packages/api/tests/leak.test.ts
  - packages/api/tests/tenant-isolation-proof.test.ts
  - docs/ops/tenant-isolation-and-keys.md
- Status: built-and-tested

### Audit logging and tamper evidence

  - What the product does: Every company has an append-only trail where each
  line carries the hash of the one before; the database refuses edits and
  deletes; a check recomputes the chain over HTTP or as an operator tool. The
  newest hash is not kept outside the database.
- Evidence:
  - packages/api/src/audit/audit.ts
  - packages/api/src/audit/canonical.ts
  - packages/api/migrations/002_audit.sql
  - deploy/verify-audit-chain.ts
  - packages/api/tests/audit.test.ts
  - packages/api/tests/audit-routes.test.ts
  - apps/web/tests/unit/audit-coverage.test.ts
- Status: built-and-tested

### Logging and monitoring

  - What the product does: One JSON line per request with fixed keys and no
  bodies, headers or tokens; error reporting is switched on by a setting; the
  runbook lists signals and thresholds. Alert rules and log shipping are the
  deployment's to set up.
- Evidence:
  - packages/api/src/http/log.ts
  - packages/api/tests/redact.test.ts
  - packages/api/tests/monitor-api.test.ts
  - packages/monitor/src/index.ts
  - docs/ops/monitoring-runbook.md
- Status: built-deployment-sets-value

### Abuse limits and request size

  - What the product does: Sign-in, sign-up and invite attempts are limited per
  address and per account in the database, so limits survive restarts and
  several instances; signed-in routes have per-user limits; bodies over 1 MiB
  are refused. No edge firewall is included.
- Evidence:
  - packages/api/src/http/auth-throttle.ts
  - packages/api/src/http/rate-limit.ts
  - packages/api/src/http/body-limit.ts
  - packages/api/tests/auth-throttle.test.ts
  - packages/api/tests/throttle-shared.test.ts
  - packages/api/tests/hardening-controls.test.ts
  - docs/ops/server-hardening.md
- Status: built-and-tested

### Uploads and files

  - What the product does: Uploads are checked by their real type, size and
  daily quota; photos lose their location and camera data before storage. There
  is no virus scan: a PDF may carry active content for the reader that opens it.
- Evidence:
  - packages/api/src/files/files.ts
  - packages/api/src/files/strip-metadata.ts
  - packages/api/tests/strip-metadata.test.ts
  - packages/api/tests/files.test.ts
  - packages/api/tests/r6-uploads.test.ts
  - apps/web/src/photo-privacy/strip.ts
  - apps/web/tests/unit/photo-privacy-strip.test.ts
- Status: built-and-tested

### Dependency pinning

  - What the product does: Dependencies are pinned to exact versions, installs
  use the frozen lockfile, CI actions are pinned to commits and the base image
  to a digest; a test fails on a loose tag.
- Evidence:
  - scripts/hygiene.test.mjs
  - .github/workflows/ci.yml
  - deploy/Dockerfile
- Status: built-and-tested

### Vulnerability scanning

  - What the product does: No dependency audit, image scan, SBOM or secret
  scanning runs in CI, and the database image is pinned by tag, not digest.
- Evidence:
  - .github/workflows/ci.yml
  - deploy/docker-compose.yml
- Status: not-built

### Secure development

  - What the product does: Type checks, line limits and the unit, real-database
  and browser suites run in CI; a written in-house security review of the build
  exists and its fixes are tracked; secrets stay out of the repository and the
  example settings file is refused by the start check.
- Evidence:
  - .github/workflows/ci.yml
  - docs/engineering-standards.md
  - docs/verification/2026-11-29-security-review.md
  - deploy/check-env.test.mjs
  - docs/ops/developer-guide.md
- Status: built-and-tested

### Backup and recovery

  - What the product does: A read-only backup role, the dump commands and a
  restore test (including an audit chain check) are written down and were run
  once on a test stack. Scheduling, off-host copies, encryption and retention
  are the operator's.
- Evidence:
  - docs/ops/runbook.md
  - deploy/init-roles.sql
- Status: deployment-only

### Business continuity

  - What the product does: The reference deployment is one host. No failover,
  second site or stated recovery time exists.
- Evidence:
  - docs/ops/runbook.md
  - deploy/docker-compose.yml
- Status: not-built

### Incident response

  - What the product does: The runbook has steps for a suspected company-data
  leak and for a broken audit chain. There is no on-call rota, customer notice
  template or breach-notification procedure; the runbook says to involve
  counsel.
- Evidence:
  - docs/ops/runbook.md
  - docs/ops/monitoring-runbook.md
- Status: deployment-only

### Data residency and retention

  - What the product does: A page records where the company says its data should
  live, and retention periods per kind of data are settable. Where data really
  sits is decided by where the deployment is run; the setting does not move it.
- Evidence:
  - apps/web/src/setup/access/Data.tsx
  - apps/web/src/setup/privacy/state.ts
  - apps/web/tests/unit/privacy-state.test.ts
  - apps/web/src/residency/ResidencyView.tsx
  - apps/web/tests/unit/residency.test.ts
  - docs/ops/hosting-and-residency.md
- Status: built-deployment-sets-value

### Privacy and data subject requests

  - What the product does: A register of personal data kept and why, requests to
  see, correct or remove data with due dates and a recorded answer, and a
  retention run signed off by a person. Whether a removal request can always be
  honoured is still an open question for the owner's legal ruling.
- Evidence:
  - apps/web/src/setup/privacy/Register.tsx
  - apps/web/src/setup/privacy/Requests.tsx
  - apps/web/tests/unit/privacy-state.test.ts
  - apps/web/e2e/privacy.spec.ts
- Status: built-and-tested

### Third parties and subprocessors

  - What the product does: Optional outside services (email delivery, WhatsApp
  messages, Google and Microsoft sign-in, error reporting) are each switched on
  by settings and are all off by default. No published list of them for
  customers exists yet.
- Evidence:
  - deploy/docker-compose.yml
  - packages/api/src/config-channels.ts
- Status: not-built

### Change management

  - What the product does: Database changes are numbered migrations run by a
  separate owner role; the runbook has an upgrade procedure with a backup first;
  company rule changes are previewed before they apply and kept as versions.
- Evidence:
  - packages/api/src/db/migrate.ts
  - packages/api/tests/migrate.test.ts
  - docs/ops/runbook.md
  - packages/tenant/src/versions.ts
  - apps/web/src/setup/rule-change/RuleChange.tsx
  - apps/web/src/config-versions/ConfigVersionsView.tsx
  - apps/web/tests/unit/config-versions.test.ts
- Status: built-and-tested

### Penetration testing

  - What the product does: No outside penetration test has been done.
  Independent testing is planned and nothing is claimed about it.
- Evidence:
  - docs/ops/security-checklist.md
- Status: planned

### Independent assurance

  - What the product does: There is no independent certification. It is planned
  and not claimed, and this mapping is not one.
- Evidence: none; nothing is built to point at.
- Status: planned

## Work from other tasks

Checked at the end of this review. All of these exist and are cited above as
evidence: docs/ops/tenant-isolation-and-keys.md, docs/ops/server-hardening.md,
docs/ops/hosting-and-residency.md, docs/ops/developer-guide.md,
apps/web/src/second-step, apps/web/src/photo-privacy, apps/web/src/residency,
apps/web/src/config-versions. apps/web/src/notify exists (cards, email) and is
about messages, so no row points at it. The new runbook section titled
'Backups and restore test' was not present yet: runbook section 4 'Backups and
the restore test' is what exists, so it is in progress, evidence not yet
present for anything beyond section 4.

## What this review does not say

It does not say the product, a deployment of it, or a customer's use of it
satisfies any law, standard or bank questionnaire. It does not say any outside
party has tested, read or accepted it. Independent penetration testing and
independent certification are planned and not claimed.
