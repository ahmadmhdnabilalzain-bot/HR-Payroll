# App pre-launch checklist (50 items) mapped to MubinFlow

30 Nov 2026. Branch claude/build-hardening. Two columns: the static
**browser demo deploy** (Render static site, no server) and a **real pilot
deployment** (packages/api with PostgreSQL, not deployed: owner rule 24dp,
nothing here deploys). Status words: DONE (artefact found AND run in CI or by
a documented command), PARTLY, NOT DONE, N/A (does not apply to that
deployment). Nothing here is a compliance or certification claim: DONE means
'checked by the named test or command', not 'reviewed by an outside party'.

How it was built: five readers checked each item against the repository
(paths, tests, commands verified to exist); an independent reviewer then
re-checked about 35 items (see Review notes). No test in this list was newly
proven beyond what the evidence line says.

## Cheap automated checks added with this document

- `pnpm headers:check` (scripts/headers-check.mjs): reads the headers
  render.yaml and render.live.yaml set, requires them identical and requires
  CSP, HSTS, nosniff, Referrer-Policy, Permissions-Policy and frame-ancestors
  (item 47). The browser half stays in apps/web/scripts/csp-check.mjs.
- `pnpm secrets:bundle` (scripts/bundle-secret-scan.mjs): scans the built
  web bundle for secret-looking strings (item 19). A real run on a fresh
  build found no hit. Both run in the CI job 'web build'.
- Item 24 is the existing CI `audit` job; item 44 is the existing CI jobs
  (see ci-hardening.md). There is no ESLint: lint means line length only.

## Summary

| # | Item | Browser demo deploy | Real pilot deployment |
|---|---|---|---|
| | **Design and UX** | | |
| 1 | Fix mobile, tablet and desktop layouts | PARTLY | NOT DONE |
| 2 | Standardise fonts, spacing, colours, components | PARTLY | PARTLY |
| 3 | Loading, empty, error and success states | PARTLY | PARTLY |
| 4 | Fix every button and link | PARTLY | NOT DONE |
| 5 | Keep form inputs after failed submissions | NOT DONE | NOT DONE |
| 6 | Contrast, keyboard access, labels, focus | PARTLY | NOT DONE |
| | **Backend and database** | | |
| 7 | Validate incoming data on the server | N/A | PARTLY |
| 8 | Audit database policies, views, privileged functions | N/A | PARTLY |
| 9 | Pagination and indexes for common queries | N/A | PARTLY |
| 10 | Prevent duplicates and conflicting simultaneous updates | N/A | PARTLY |
| 11 | Connection pooling and limits | N/A | PARTLY |
| 12 | Test migrations on a populated staging database | N/A | PARTLY |
| | **Auth** | | |
| 13 | Sign-up with a fresh external email | N/A | NOT DONE |
| 14 | Password resets and expired or reused links | N/A | PARTLY |
| 15 | Session expiry, logout, revoked access | N/A | PARTLY |
| 16 | Enforce permissions in every protected endpoint | N/A | PARTLY |
| 17 | Block access to other users' records and files | N/A | PARTLY |
| 18 | Block self-assigned roles and ownership changes | N/A | PARTLY |
| | **Security** | | |
| 19 | Remove exposed private keys and rotate compromised secrets | PARTLY | PARTLY |
| 20 | Parameterised SQL | N/A | PARTLY |
| 21 | Sanitise HTML and validate rendered AI output | PARTLY | PARTLY |
| 22 | Restrict upload types, sizes, processing | N/A | PARTLY |
| 23 | Block URL imports from internal services | N/A | PARTLY |
| 24 | Review and patch vulnerable dependencies | PARTLY | PARTLY |
| 25 | Keep AI tools within the user's permissions | PARTLY | PARTLY |
| | **API and billing** | | |
| 26 | Request limits and quotas | N/A | PARTLY |
| 27 | Spending alerts and cutoffs | N/A | NOT DONE |
| 28 | API timeouts and bounded retries | N/A | PARTLY |
| 29 | Validate prices, discounts and paid access server-side | N/A | N/A |
| 30 | Verify payment webhook signatures | N/A | N/A |
| 31 | Duplicate, delayed, out-of-order payment events | N/A | N/A |
| 32 | Failed renewals, cancellations, refunds, access changes | N/A | N/A |
| | **Data and privacy** | | |
| 33 | Audit public buckets, file permissions, downloads | PARTLY | PARTLY |
| 34 | Keep personalised responses out of shared caches | PARTLY | PARTLY |
| 35 | Redact secrets and sensitive data from logs | PARTLY | PARTLY |
| 36 | Retention and deletion for records, files, indexes | N/A | PARTLY |
| 37 | Back up database and uploaded files separately | N/A | PARTLY |
| 38 | Restore both in isolation and verify | N/A | PARTLY |
| | **Testing** | | |
| 39 | Full journeys with fresh accounts | PARTLY | NOT DONE |
| 40 | Missing, malformed, oversized, unexpected inputs | PARTLY | NOT DONE |
| 41 | Repeat clicks, simultaneous requests, interruptions | N/A | PARTLY |
| 42 | Simulate API outages, timeouts, rate limits | PARTLY | PARTLY |
| 43 | Load-test realistic volumes | NOT DONE | NOT DONE |
| 44 | Tests, type checks, lint, production builds | PARTLY | PARTLY |
| | **Deployment** | | |
| 45 | Separate dev, staging, production credentials | N/A | PARTLY |
| 46 | Verify production domains, callbacks, environment settings | PARTLY | NOT DONE |
| 47 | HTTPS, cookies, security headers | PARTLY | PARTLY |
| 48 | Protect scheduled jobs, recover failed background work | N/A | PARTLY |
| 49 | Error tracking, uptime checks, alerts | NOT DONE | PARTLY |
| 50 | Rehearse rollback with database and config compatibility | NOT DONE | PARTLY |

## Detail by item

## Design and UX

### 1. Fix mobile, tablet and desktop layouts
- Browser demo deploy: PARTLY. Device e2e (`pnpm e2e:devices`, apps/web/e2e/devices/run.mjs, matrix.mjs, css-scan.mjs) and apps/web/e2e/devices.spec.ts exist, but not run in CI (only smoke spec on desktop).
- Real pilot deployment: NOT DONE. No pilot-device run recorded; LEDGER names owner devices (iPhone 13 Pro Max, Vivobook) only as a target.
- Evidence: apps/web/e2e/devices/, apps/web/e2e/devices.spec.ts, scripts/devices.test.mjs (runs in lint job via `pnpm lines:test`).
- Next step: run `pnpm e2e:devices`, fix findings, add to CI; area: web/ui + CI.

### 2. Standardise fonts, spacing, colours, components
- Browser demo deploy: PARTLY. Shared components exist (apps/web/src/ui: Button, Row, Skeleton, Toast) and a ratchet checks screens, but ui-conformance currently has 3 failures after wave8.
- Real pilot deployment: PARTLY. Same web build serves the pilot; no separate pilot check.
- Evidence: apps/web/tests/unit/ui-conformance.test.ts, ui-conformance.baseline.json, scripts/ui-conformance*.mjs, `pnpm ui:conformance`, e2e/ui-conformance.spec.ts.
- Next step: fix the 3 ratchet failures or justify baseline entries; area: web/ui.

### 3. Loading, empty, error and success states
- Browser demo deploy: PARTLY. Skeleton/Toast components and an "empty" check in the conformance probe exist; ratchet failures (3) and failopen e2e not confirmed green.
- Real pilot deployment: PARTLY. API errors carry stable codes (docs/engineering-standards.md); UI coverage unverified against the real API.
- Evidence: apps/web/src/ui/Skeleton.tsx, Toast.tsx, scripts/ui-conformance-probe.mjs (check "empty"), apps/web/e2e/failopen.spec.ts.
- Next step: clear web unit failures; run failopen e2e against real API; area: web/ui + api.

### 4. Fix every button and link
- Browser demo deploy: PARTLY. Dead-click e2e specs exist (no-dead-clicks, no-dead-bell, no-dead-home, no-dead-dashboards, no-blank-page) but are not in CI; only smoke runs.
- Real pilot deployment: NOT DONE. Not run against the pilot build.
- Evidence: apps/web/e2e/no-dead-*.spec.ts; `pnpm e2e` / `pnpm e2e:shard`; apps/web/scripts/e2e-shards.mjs.
- Next step: put waiting-count.spec.ts in a shard (scripts `e2e-shards` test fails), run shards; area: web/e2e + CI.

### 5. Keep form inputs after failed submissions
- Browser demo deploy: NOT DONE. No dedicated test found for this behaviour (only persist-company.test.tsx, which is about company data).
- Real pilot deployment: NOT DONE. No evidence of tests against real API errors.
- Evidence: none found by search of apps/web/tests/unit and apps/web/e2e.
- Next step: add a form-retention test per form family (failed submit keeps values); area: web/forms.

### 6. Contrast, keyboard access, labels, focus
- Browser demo deploy: PARTLY. Contrast is checked: `pnpm contrast` (scripts/contrast-check.mjs), apps/web/tests/unit/contrast.test.ts, scripts/contrast-themes.test.mjs; Arabic parity and other web unit tests fail now. Keyboard/label coverage only desk-focus specs.
- Real pilot deployment: NOT DONE. No keyboard or screen-reader pass recorded.
- Evidence: scripts/contrast-check.mjs, apps/web/scripts/contrast.ts, apps/web/e2e/desk-focus.spec.ts, apps/web/tests/unit/arabic-parity.test.ts.
- Next step: fix Arabic parity failures; add a keyboard/label e2e; area: web/a11y.

## Backend and database

### 7. Validate incoming data on the server
- Browser demo deploy: N/A, no server.
- Real pilot deployment: PARTLY. Routes parse input through shared contract schemas; the pilot has not run.
- Evidence: packages/api/src/http/validate.ts (`schema.safeParse`), schemas in packages/contract/src/*.ts, tests/ledger-pages.test.ts ("malformed cursor or limit is refused"), tests/file-name.test.ts, tests/receipts-sniff.test.ts.
- Next step (API/contract): a test asserting every route def has a body/query schema.

### 8. Audit database policies, views, privileged functions
- Browser demo deploy: N/A.
- Real pilot deployment: PARTLY. Automated catalogue checks exist; no external review.
- Evidence: tests/rls-coverage.test.ts (RLS enabled+forced, policy per tenant table, no view reads around policies, runtime role has no BYPASSRLS), tests/rls-catalog.test.ts, tests/definer-functions.test.ts (SECURITY DEFINER), docs/ops/security-review-2026-11-30.md. Tests need a real PG.
- Next step (security): external penetration test (security-checklist "Not done").

### 9. Pagination and indexes for common queries
- Browser demo deploy: N/A.
- Real pilot deployment: PARTLY. Ledger journals/exceptions are paged; 49 of 121 migration files create indexes; no query-plan evidence.
- Evidence: tests/ledger-pages.test.ts (cursor, limit, full page not truncated), `grep -l "CREATE INDEX" packages/api/migrations/*.sql`.
- Next step (API/DB): find unbounded list routes; EXPLAIN top queries on seeded data.

### 10. Prevent duplicates and conflicting simultaneous updates
- Browser demo deploy: N/A.
- Real pilot deployment: PARTLY. Idempotency keys, unique indexes and race tests exist; whole-API PG flow currently fails.
- Evidence: tests/pay-run-idempotency.test.ts ("one key sent twice at once makes one run"), tests/month-end-race-pg.integration.test.ts, migrations/013_one_user_per_employee.sql, tests/helpers/pg-concurrency*.ts.
- Next step (API): repair pg.integration; add race tests for other writes.

### 11. Connection pooling and limits
- Browser demo deploy: N/A.
- Real pilot deployment: PARTLY. Pool configured, never load-tested.
- Evidence: src/db/pg.ts (`pg.Pool`, max default 10, statement timeout, idle-in-transaction 15 s, idle-client error handler), tests/pg-pool-leak.integration.test.ts, docs/ops/security-checklist.md (30 s / 15 s limits); src/http/rate-limit.ts, request-limits.ts.
- Next step (ops): size `max` against DB limit; load test.

### 12. Test migrations on a populated staging database
- Browser demo deploy: N/A.
- Real pilot deployment: PARTLY. A populated-upgrade test exists, but no staging DB.
- Evidence: tests/migrate-upgrade.integration.test.ts inserts companies/employees/leave/attendance rows, then applies 901-908 and checks backfill (only that range); tests/migrate-runner.integration.test.ts; docs/ops/runbook.md section 3 (forward-only, restore from backup).
- Next step (ops): rehearse all migrations on a restored copy of pilot data.

## Auth

### 13. Sign-up with a fresh external email
- Browser demo deploy: N/A.
- Real pilot deployment: NOT DONE. Sign-up works and is switchable; nothing verifies the address or was run with a real external mailbox.
- Evidence: tests/signup-switch.test.ts; src/auth/accounts.ts; docs/ops/security-checklist.md ("Email verification" open).
- Next step (API + ops): email verification, then one real-inbox run.

### 14. Password resets and expired or reused links
- Browser demo deploy: N/A.
- Real pilot deployment: PARTLY. Logic tested; no real mail delivery shown.
- Evidence: src/auth/recovery.ts; tests/account-recovery.test.ts ("token hashed at rest, single use", "link ends after 30 minutes", rate limits); tests/revocation.test.ts and tests/company-users.test.ts for invites.
- Next step (ops): test with a real mail provider.

### 15. Session expiry, logout, revoked access
- Browser demo deploy: N/A.
- Real pilot deployment: PARTLY. Tested in code; no deployed run.
- Evidence: src/auth/session.ts (expires_at); tests/account-recovery.test.ts ("sign out everywhere"); tests/revocation.test.ts ("revoked_session_gets_403_immediately"); tests/c1-idle.integration.test.ts.
- Next step (QA): run these on a real deployment.

### 16. Enforce permissions in every protected endpoint
- Browser demo deploy: N/A.
- Real pilot deployment: PARTLY. Central guard plus matrix tests; whole-API PG flow fails.
- Evidence: src/http/context.ts, src/auth/guard.ts; tests/helpers/matrix-cases.ts (via ledger-control tests); tests/hook-preauth.test.ts, tests/crm-access.test.ts, tests/second-step-routes.test.ts.
- Next step (API): fix pg.integration; one matrix test over all routes.

### 17. Block access to other users' records and files
- Browser demo deploy: N/A.
- Real pilot deployment: PARTLY. Tenant isolation proven in tests; individual-level file access less so.
- Evidence: tests/leak.test.ts ("every GET tenant route has a fixture"), tests/tenant-isolation-proof.test.ts, tests/tenancy.test.ts with helpers/tenancy-cases.ts, tests/leak-documents.test.ts, tests/letters-access.test.ts, docs/ops/tenant-isolation-and-keys.md.
- Next step (security): run leak suites against a deployed pilot.

### 18. Block self-assigned roles and ownership changes
- Browser demo deploy: N/A.
- Real pilot deployment: PARTLY. Role changes need the owner, recent MFA, and keep the last owner.
- Evidence: tests/company-users.test.ts ("the owner changes a role with MFA; the last owner stays"), tests/owner-step-up.test.ts, tests/account-recovery.test.ts (refuses oneself), src/db/role-check.ts, migrations/2007_tenant_role_grants.sql, 2017_tenant_guard_hardening.sql.
- Next step (API): add a test that a non-owner cannot raise their own role.

## Security

### 19. Remove exposed private keys and rotate compromised secrets
- Browser demo deploy: PARTLY, no key material is tracked (only .env.example files; one PEM-header string is a test fixture in apps/web/tests/unit/intel-people-rules.test.ts) but CI job 'web build' runs `pnpm secrets:bundle`, which scans only the built bundle; no repo or history secret scan runs.
- Real pilot deployment: PARTLY, master key rotation tool exists, but there is no secret scan, history scan or incident drill.
- Evidence: `git ls-files` shows only .env.example files; .gitignore excludes env files; packages/api/src/crypto/rotate.ts, scripts/ops/rotate-master-key.sh, packages/api/tests/master-key-rotation.test.ts; docs/ops/master-key-kms.md.
- Next step: add a full-history secret scan (gitleaks or similar) to CI; the bundle scan is already wired (lead/CI, security).

### 20. Parameterised SQL
- Browser demo deploy: N/A, the demo has no database.
- Real pilot deployment: PARTLY, queries use $n placeholders; a grep found no value interpolated into SQL.
- Evidence: grep of `query(` with `${` in packages/api/src (non-test) found only constant table names (payroll/account-corrections.ts TABLE), built `SET` lists with $n args (time/settings.ts, channels/dispatch-record.ts, ledger/reports/scope.ts Where) and a constant lock key (db/migrate.ts). No SQL-injection test or lint rule enforces this.
- Next step: add a lint or test banning interpolated values in query strings (API owner).

### 21. Sanitise HTML and validate rendered AI output
- Browser demo deploy: PARTLY, the only model is the offline 'Demo model'; no raw-HTML sinks in apps/web/src (no dangerouslySetInnerHTML or innerHTML hits).
- Real pilot deployment: PARTLY, letters are escaped server side; no real model exists, so output validation is untested against one.
- Evidence: packages/api/src/pdf/letter-html.ts (escapeHtml, tested in packages/api/tests/letter-html.test.ts); packages/ai/src/guard.ts, redact.ts (packages/ai/tests/guard.test.ts, redact.test.ts); CSP via render.yaml and csp-check.mjs.
- Next step: schema-validate any real provider output before rendering (AI owner).

### 22. Restrict upload types, sizes, processing
- Browser demo deploy: N/A, demo uploads are not sent to a server.
- Real pilot deployment: PARTLY, type sniffing, a 10 MiB cap, metadata stripping and a scan hook exist; no real malware scanner is plugged in.
- Evidence: packages/api/src/files/files.ts (FILE_TYPE_NOT_ALLOWED), receipts/sniff.ts, files/strip-metadata.ts, files/scan.ts (TEST ONLY scanner, no product), contract/src/files.ts MAX_UPLOAD_BYTES; tests r6-uploads, receipts-sniff, strip-metadata, upload-scan; docs/ops/upload-scanning.md.
- Next step: pick and integrate a real scanner (ops/API owner).

### 23. Block URL imports from internal services
- Browser demo deploy: N/A, no URL import feature found.
- Real pilot deployment: PARTLY, no user-supplied URL import exists; the one user-supplied URL path (webhook endpoints) is guarded.
- Evidence: packages/api/src/webhooks/url-guard.ts (https only, no IP literals, private suffixes, V4 blocks incl. 169.254.0.0/16), tested in packages/api/tests/url-guard.test.ts, used by webhooks/endpoints.ts and deliver.ts. Other fetch use: channels/http-node.ts, monitor/health.ts (operator-configured).
- Next step: reuse url-guard for any future import feature (API owner).

### 24. Review and patch vulnerable dependencies
- Browser demo deploy: PARTLY, CI audit job exists; pinned lockfile; not run here.
- Real pilot deployment: PARTLY, CI runs `pnpm audit --prod` (fails on high); no SBOM, image scan or review rota.
- Evidence: .github/workflows/ci.yml `audit` job (pnpm audit --prod --audit-level=high) and `sast` job (CodeQL); pnpm-lock.yaml; scripts/hygiene.test.mjs (SHA pins). docs/ops/security-checklist.md still lists supply chain as open (text predates the audit job).
- Next step: add SBOM and image scan; set a patch cadence (ops).

### 25. Keep AI tools within the user's permissions
- Browser demo deploy: PARTLY, the MCP server is read-only and demo-backed; the guard blocks by seat and masks pay.
- Real pilot deployment: PARTLY, seat is fixed at process start and policy is central, but only demo personas back it; no real-identity binding.
- Evidence: packages/mcp/src/policy.ts (mayCall, TOOL_POLICY), packages/mcp/tests/seats.test.ts, masking.test.ts, protocol.test.ts; packages/ai/src/guard.ts runGuarded (seat, switch, payBlocked).
- Next step: bind seat to the authenticated user and test cross-tenant denial (MCP owner).

## API and billing

### 26. Request limits and quotas
- Browser demo deploy: N/A, the demo is static (render.yaml) and has no server to limit.
- Real pilot deployment: PARTLY, DB-backed per-user/per-company limits, 1 MiB body cap and upload quota exist; numbers are unreviewed product defaults.
- Evidence: packages/api/src/http/request-limits.ts (read 600/write 120/heavy 20 per user-min), rate-limit.ts, body-limit.ts, auth-throttle.ts (src/http/), files/quota.ts (50/user, 1000/company per day); tests rate-survives-failure.test.ts, auth-throttle*.test.ts, throttle-pg.integration.test.ts (not re-run here).
- Next step + owner area: owner/ops sets real numbers (request-limits.ts comment says "nobody has set these"); run the tests in CI.

### 27. Spending alerts and cutoffs
- Browser demo deploy: N/A, no paid metered services in the demo.
- Real pilot deployment: NOT DONE, no spend alert or cutoff found in code, deploy/ or docs/ops (grep budget/spend found only plan docs).
- Evidence: none in repo; only file quota and rate limits cap usage, not cost.
- Next step + owner area: ops: set hosting, email/WhatsApp provider and object-store budget alerts at the providers; record in runbook.

### 28. API timeouts and bounded retries
- Browser demo deploy: N/A, no outbound API calls.
- Real pilot deployment: PARTLY, outbound HTTP has 10s timeouts and bounded retry schedules; not every call checked.
- Evidence: webhooks/deliver.ts (timeoutMs 10_000), webhooks/sign.ts (7 waits, pause after 5 failures), channels/postmark-email.ts, meta-whatsapp.ts, sso/oidc-http.ts (10s), files/scan.ts timeout; tests/retry.test.ts, webhooks.test.ts.
- Next step + owner area: backend: audit every http.send caller for a timeout; add a test per caller.

### 29. Validate prices, discounts and paid access server-side
- Browser demo deploy: N/A, no billing; owner rule "no prices", nothing is charged.
- Real pilot deployment: N/A (no billing feature exists). If one is built, this item starts NOT DONE.
- Evidence: grep for stripe/checkout/subscription/billing in packages/api/src finds only salary payments (payments/, payroll/sif*.ts), CRM quotes and PRO fees, not a payment processor.
- Next step + owner area: owner decision first; no work now.

### 30. Verify payment webhook signatures
- Browser demo deploy: N/A, no payment provider.
- Real pilot deployment: N/A (no inbound payment webhooks). Do not confuse: webhooks/sign.ts signs OUTBOUND deliveries (HMAC-SHA256, 300s tolerance documented); inbound email uses Basic auth (inbound/postmark-inbound.ts); payments/ is the WPS/SIF salary file.
- Evidence: webhooks/sign.ts; tests/webhooks.test.ts.
- Next step + owner area: needed only if a billing feature is built.

### 31. Duplicate, delayed, out-of-order payment events
- Browser demo deploy: N/A, no payment events.
- Real pilot deployment: N/A (no billing feature exists). If one is built, this item starts NOT DONE.
- Evidence: no payment-event consumer in packages/api/src. Outbound webhooks carry a stable event id (evt_...) for consumer de-duplication (webhooks/deliver.ts); that is not payment handling.
- Next step + owner area: design idempotency keys when billing is scoped.

### 32. Failed renewals, cancellations, refunds, access changes
- Browser demo deploy: N/A, no subscriptions or renewals.
- Real pilot deployment: N/A (no billing feature exists). If one is built, this item starts NOT DONE.
- Evidence: no subscription or refund code found (grep subscription/refund). Access changes for staff (roles, API keys) are separate: apikeys/keys.ts, tests/apikeys.test.ts.
- Next step + owner area: owner: confirm pilot contracts are invoiced off-product.

## Data and privacy

### 33. Audit public buckets, file permissions, downloads
- Browser demo deploy: PARTLY, static assets only; render.yaml sets Cache-Control and security headers; no buckets.
- Real pilot deployment: PARTLY, files are stored encrypted on a local volume (no bucket), downloads carry sandbox and no-store headers; no recorded permission audit of the volume or host.
- Evidence: storage/blob.ts, storage/fs-blob.ts, http/security-headers.ts; tests/fs-blob.test.ts, security-headers.test.ts, files.test.ts; docs/ops/upload-scanning.md.
- Next step + owner area: ops: record a volume-permission and download-route review before pilot.

### 34. Keep personalised responses out of shared caches
- Browser demo deploy: PARTLY, demo has no personalised server responses; index.html is no-cache, /assets immutable (render.yaml).
- Real pilot deployment: PARTLY, API sends Cache-Control: no-store by default; calendar feed uses private max-age=900 (token URL); channels-developer is public max-age=300 (static docs, not personal).
- Evidence: http/security-headers.ts, http/context.ts:183,192, calendar/feeds.ts:128; tests/security-headers.test.ts.
- Next step + owner area: backend: add a test that every JSON route is no-store; confirm CDN config at pilot host.

### 35. Redact secrets and sensitive data from logs
- Browser demo deploy: PARTLY, browser error monitor scrubs text with a money mask.
- Real pilot deployment: PARTLY, request log lines carry only ids/status/ms, never bodies or headers; no generic redactor for other log or error paths.
- Evidence: packages/api/src/http/log.ts, deps.ts:28; apps/web/src/monitor/init.ts, tests/unit/monitor-web.test.ts; packages/api/tests/monitor-errors.test.ts. tests/redact.test.ts covers field redaction in API responses by role, not logs.
- Next step + owner area: backend: test that error and monitor payloads exclude secrets; review GlitchTip settings.

### 36. Retention and deletion for records, files, indexes
- Browser demo deploy: N/A, demo data is browser-local.
- Real pilot deployment: PARTLY, archive-not-delete: WFH data past retention and unclaimed uploads move to archive; document retention dates exist; no scheduler or legal retention schedule set; no search indexes found.
- Evidence: migrations/2034_archive_not_delete.sql, db/files-sweep.ts, main.ts (purge-wfh), jobs/jobs.ts, documents/retention.ts; tests/retention.test.ts, files-sweep.integration.test.ts, wfh-retention.test.ts; engine privacy/anonymise.ts. security-checklist.md says retention schedule is not provided.
- Next step + owner area: owner/legal sets schedule; ops schedules the jobs.

### 37. Back up database and uploaded files separately
- Browser demo deploy: N/A, no database or uploads.
- Real pilot deployment: PARTLY, DB backup script exists (pg_dump as payroll_backup, sha256, --keep); receipts volume backup is a documented manual command marked untested; no scheduler, no encryption or off-site automation.
- Evidence: deploy/backup.sh, deploy/backup-scripts.test.mjs, docs/ops/runbook.md section 4 (4.2, 4.3, 4.4).
- Next step + owner area: ops: script and test the files-volume backup; schedule both.

### 38. Restore both in isolation and verify
- Browser demo deploy: N/A, nothing to restore.
- Real pilot deployment: PARTLY, DB restore into a scratch database with row counts and audit-chain check is scripted and logged once (166 tables PASS); files restore not covered.
- Evidence: deploy/restore-test.sh, deploy/verify-audit-chain.ts, tests/backup-restore.test.ts, backup-scripts.test.mjs; runbook.md section 4.1 sample output.
- Next step + owner area: ops: add a files-volume restore and a DB-to-files consistency check; run monthly.

## Testing

### 39. Full journeys with fresh accounts
- Browser demo deploy: PARTLY, cross-role journeys run on seeded demo roles, not fresh sign-ups.
- Real pilot deployment: NOT DONE, no pilot exists.
- Evidence: apps/web/e2e/scenario-journeys.spec.ts (J1 leave etc.); packages/api/tests/signup-switch.test.ts; deploy/smoke-test.sh does one signup + write + audit check (compose only).
- Next step: add a fresh-signup-to-first-payrun e2e against the compose stack (QA/e2e).

### 40. Missing, malformed, oversized, unexpected inputs
- Browser demo deploy: PARTLY, UI blank-page/dead-click walks exist; no malformed-input fuzzing.
- Real pilot deployment: NOT DONE, nothing deployed.
- Evidence: packages/api/tests/files.test.ts (413 FILE_TOO_LARGE), r6-uploads.test.ts, upload-scan.test.ts, hardening-controls.test.ts; apps/web/e2e/no-blank-page.spec.ts.
- Next step: table-driven bad-body tests across all routes (API tests).

### 41. Repeat clicks, simultaneous requests, interruptions
- Browser demo deploy: N/A, demo has no server writes.
- Real pilot deployment: PARTLY, tested in code, not in a deployment.
- Evidence: packages/api/tests/pay-run-idempotency.test.ts, pay-run-retry-after-approval.test.ts, month-end-race-pg.integration.test.ts, pg-pool-leak.integration.test.ts.
- Next step: more concurrent-write cases beyond pay run (API tests).

### 42. Simulate API outages, timeouts, rate limits
- Browser demo deploy: PARTLY, fail-open walks stub browser APIs only.
- Real pilot deployment: PARTLY, provider outage and throttle tests exist; no live-dependency drill.
- Evidence: apps/web/e2e/failopen.spec.ts; packages/api/tests/rate-survives-failure.test.ts, auth-throttle*.test.ts, throttle-pg.integration.test.ts, retry.test.ts, channels-network-scan.test.ts.
- Next step: timeout/5xx injection per channel (API/ops).

### 43. Load-test realistic volumes
- Browser demo deploy: NOT DONE, no k6/autocannon/artillery config found in repo.
- Real pilot deployment: NOT DONE, runbook notes a production-sized dump is untested.
- Evidence: grep of repo found none; docs/ops/runbook.md "Not tested here".
- Next step: write a load script and run against a compose stack (ops/QA).

### 44. Tests, type checks, lint, production builds
- Browser demo deploy: PARTLY. CI runs lint (line length), typecheck, unit matrix incl. web, web-build, browser-smoke, plus docker, audit, sast; currently red on web unit, scripts `e2e-shards` and engine payroll-contrib-proration.
- Real pilot deployment: PARTLY. postgres and docker jobs exist; red tests block a clean pilot build.
- Evidence: .github/workflows/ci.yml; `pnpm lines`, `pnpm typecheck`, `pnpm test`, `pnpm web:build`, `pnpm check`. No ESLint script (lint = line length only).
- Next step: fix the three red suites, then rerun `pnpm check`; area: web, engine, scripts.

## Deployment

### 45. Separate dev, staging, production credentials
- Browser demo deploy: N/A, static site with no secrets.
- Real pilot deployment: PARTLY, check-env enforces strong non-placeholder secrets; no staging environment defined.
- Evidence: deploy/check-env.mjs (targets api, compose, serve), deploy/check-env.test.mjs; scripts/deploy-env.test.mjs.
- Next step: define staging env and per-env secret ownership (ops, owner).

### 46. Verify production domains, callbacks, environment settings
- Browser demo deploy: PARTLY, Render config is checked in; no custom domain recorded and nothing deployed by this job.
- Real pilot deployment: NOT DONE, no pilot domain.
- Evidence: render.yaml, render.live.yaml (site hr-payroll-demo-site); deploy/check-env.mjs; deploy/smoke-test.sh (needs a running stack).
- Next step: pilot domain and callback checklist, then post-deploy smoke run (ops, after owner approval).

### 47. HTTPS, cookies, security headers
- Browser demo deploy: PARTLY, headers (HSTS, CSP, Referrer-Policy, nosniff, Permissions-Policy) are in config and CSP-checked; live HTTPS unverified.
- Real pilot deployment: PARTLY, API sets headers; auth looks bearer-token based, no Set-Cookie found.
- Evidence: apps/web/scripts/csp-check.mjs; scripts/headers-check.mjs and .test.mjs (run in CI job 'web build' as `pnpm headers:check`; render.yaml and render.live.yaml headers identical); packages/api/src/http/security-headers.ts and tests/security-headers.test.ts; docs/ops/server-hardening.md.
- Next step: run csp-check and header scan against live URL once one exists (ops).

### 48. Protect scheduled jobs, recover failed background work
- Browser demo deploy: N/A.
- Real pilot deployment: PARTLY, in-process scheduler logs a failed job and continues; only idempotent purges flagged; no retry queue. Backups have no scheduler (client cron).
- Evidence: packages/api/src/jobs/scheduler.ts, jobs.ts; tests/recent-mfa-and-jobs.test.ts, throttle-purge-job-pg.integration.test.ts; docs/ops/runbook.md section 4.2.
- Next step: failed-job alert and retry policy (API/ops).

### 49. Error tracking, uptime checks, alerts
- Browser demo deploy: NOT DONE, nothing installed or running.
- Real pilot deployment: PARTLY, scripts and runbook exist, dry-run by default, nothing installed.
- Evidence: scripts/ops/glitchtip-install.sh, glitchtip-projects.sh, uptime-checks.sh, ops-preflight.sh; deploy/ops/glitchtip-compose.yml; docs/ops/monitoring-runbook.md; scripts/ops-scripts.test.mjs; packages/api/src/monitor/.
- Next step: owner approves hosting, then install and test alert delivery.

### 50. Rehearse rollback with database and config compatibility
- Browser demo deploy: NOT DONE, Render redeploy rollback not rehearsed.
- Real pilot deployment: PARTLY, upgrade path tested; auto-rollback policy only proposed.
- Evidence: packages/api/tests/migrate-upgrade.integration.test.ts, migrate-runner.integration.test.ts; deploy/restore-test.sh, backup.sh; docs/ops/runbook.md section 9; monitoring-runbook.md section 10 (policy pending owner).
- Next step: scripted deploy-N then N-1 rehearsal on compose with a restored dump (ops).


## Review notes

An independent reviewer (no access to the author's conclusions) opened the
evidence paths of about 35 items across all eight sections and ran the two
new check tests (8 pass). Corrections made: the dangling reference, one
wrong path (auth-throttle is under src/http/), a wrong migration count (49
of 121 files create indexes), item 19's contradiction with the bundle scan
now being in CI, and the wording of N/A for items 29 to 32. Not re-checked
by the reviewer: the claims about current failing web, engine and script
suites (see docs/verification/hardening-2026-11-30.md for those, which were
run here). Also noted: item 20 rests on a negative search only (no code or
CI rule bans interpolated SQL); item 5 (inputs kept after a failed submit)
has no dedicated test that was found, so it stays NOT DONE; no item is
marked DONE because none has both an artefact and a recorded CI run: item
24 (the CI audit job) becomes DONE once a CI run is cited, and item 47
needs live HTTPS verification on a real deployment.
