# Server hardening: what exists, where it is tested

State on 2026-11-30, for the API in `packages/api`. "Built and tested"
means it exists in code and a test named below covers it. It is not a
certification, an audit result or an outside review. Nothing here has
had an external penetration test.

Statuses: **A** built and tested; **B** built, the deployment sets the
value; **C** deployment-only (the code does not do it).

## Controls

Paths starting `src/` and `tests/` are under `packages/api/`.

- Security headers on every answer (no-store, nosniff, CSP `default-src
  'none'`, no-referrer, HSTS, permissions policy)
  Status: A. Evidence: `src/http/security-headers.ts`, wired first in
    `src/app.ts`; `tests/security-headers.test.ts` (a 200, 401, 404 and 429
    all carry them; a handler's own value wins)
- HSTS only takes effect over HTTPS
  Status: B. Evidence: The TLS proxy in front decides; the API sends the
    header always
- Request body limit, 1 MiB, own limit per route
  Status: A. Evidence: `src/http/body-limit.ts`, wired in `src/app.ts`;
    `tests/hardening-controls.test.ts` ("a body over 1 MiB is a 413"),
    `tests/receipts.test.ts`
- Signed-in limits per user and per company (read, write, heavy)
  Status: A. Evidence: `src/http/rate-limit.ts`, `request-limits.ts`, gate in
    `src/http/context.ts`; `tests/hardening-controls.test.ts` (window, 429,
    Retry-After, reset); `tests/throttle-shared.test.ts`
- Sign-in, signup and reset throttles with delays
  Status: A. Evidence: `src/http/auth-throttle.ts`; `tests/auth-
    throttle*.test.ts`
- Limits shared across instances and restarts
  Status: A. Evidence: Counters are rows in the database (`rate_counters`,
    `throttle_counters`), not memory; `tests/throttle-shared.test.ts` (two
    instances, one database; a restart). Limits are per database, so one
    database behind many instances is covered
- Edge or network rate limiting (volume floods, before the API)
  Status: C. Evidence: Set at the reverse proxy or edge; the API does not do
    it
- Caller address for throttling
  Status: B. Evidence: `src/http/client-ip.ts`; `TRUST_PROXY_HOPS` must be set
    in production (0 to 3); `tests/config-production.test.ts`
- Refusal of unsafe settings at start
  Status: A. Evidence: One function path: `loadStartConfig` in `src/config.ts`
    (`productionProblems`, `jobsListProblems`), called by `src/main.ts` and
    `deploy/serve.ts`; `tests/config-production.test.ts`, `tests/main.test.ts`
- Same checks before deploy, on the env file
  Status: A. Evidence: `deploy/check-env.mjs`; `deploy/check-env.test.mjs`
- Weak or missing master key, key of repeated bytes
  Status: A. Evidence: `parseMasterKey`, `productionProblems`; "production
    refuses a key of repeated bytes"
- Weak, short or placeholder database passwords
  Status: A. Evidence: `deploy/check-env.mjs` (`passwordProblem`); `check-
    env.test.mjs`
- Superuser-style runtime login; runtime and owner login the same
  Status: A. Evidence: `productionRoleProblems` in `src/config.ts`;
    `tests/config-production.test.ts` ("production refuses unsafe database and
    path settings"); runtime role also checked on connect (`src/db/role-
    check.ts`)
- Relative receipts directory in production
  Status: A. Evidence: `productionProblems`; same test file
- Rotation-only database login kept out of the serving process
  Status: A. Evidence: `jobsListProblems`; `tests/config-production.test.ts`
- Signup closed on a deployed API
  Status: A. Evidence: `signupEnabledFrom` in `src/config.ts`; `tests/config-
    production.test.ts` ("signupEnabled")
- Public base URLs must be https
  Status: A. Evidence: `httpsUrl` in `src/config-channels.ts`;
    `tests/main.test.ts`
- Debug mode, wildcard CORS, insecure cookies
  Status: n/a. Evidence: The API has no debug switch, sets no CORS headers (no
    cross-origin browser access is offered) and sets no cookies (bearer
    tokens), so there is nothing to refuse
- Demo seed in production
  Status: n/a. Evidence: The browser demo store is in `apps/web` only; the API
    has no seed
- TLS termination, certificates, firewall, private network
  Status: C. Evidence: Deployment
- Secrets storage and rotation of the env file
  Status: C. Evidence: Deployment; master key rotation tool exists (`main.ts
    rotate-master-key`)
- Backups and restore drills
  Status: C. Evidence: Deployment; see `docs/ops/runbook.md`

## What this page does not say

It does not say the service is certified, compliant with any law or
standard, or accepted by any authority. It says which controls are in
the code, which tests cover them, and which are left to the deployment.
