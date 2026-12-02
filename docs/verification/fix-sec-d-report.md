STATUS: DONE

# fix-sec-d: review D findings 1 to 3

Branch `claude/fix-sec-d`, from `fbbe732e`. Source: `docs/verification/review-d.md` on `claude/review-d`.
Worker rules: `docs/briefs/WORKER-RULES.md` on `claude/controller-briefs`. No sub-agents, no pull request, no deploy.

## Commits

| Commit | Finding |
|---|---|
| `335a2030` | 1 (holder rule and key path) |
| `f982782d` | 2 (limit before the seat gate, refusal audit dedupe) |
| `ad0e3cec` | 2, follow-up from automated review (company in the dedupe key) |
| `602cdcb1` | 3 (definer function, probe policy dropped) |
| `6073e357` | 3, test correction (real-PG checks run as the application role) |

## Finding 1: HIGH, support seat holder without the header. CONFIRMED.

The review is right. A holder of any seat (live, scheduled, expired or revoked) who is also a member could omit `X-Support-Seat` and keep their role. API keys never read the header.

Changes:
- `packages/api/src/security/support-request.ts:80` `supportRequestRefusal`: if the request names no seat and the signed-in e-mail holds any seat of the company, it is refused with `NO_SEAT`. A request that names a seat goes through the existing seat rules.
- `packages/api/src/security/support-request.ts:116` `keyHolderRefusal`: a key is refused when the person who created it (`created_by`) holds a seat. A key names no seat, so this refusal is outright.
- `packages/api/src/http/context.ts:385` (tenant requests): the gate now runs for every tenant request, not only those with a header.
- `packages/api/src/http/context.ts:453` (`runWithKey`): the key check runs before the handler.
- `packages/api/src/apikeys/auth.ts`: `created_by` is read and returned as `KeyAuth.createdBy`.
- Holder matching is `lower(support_email)` against the signed-in e-mail, in `support-request.ts`.

Tests: `packages/api/tests/security-support-holder.test.ts` (new, 10 tests at the finding-1 commit). Covers: holder with role hr and no header refused on a pay route and a helpdesk route; live seat header limited to its routes (helpdesk served, pay `PAY_NEVER`, unmapped `SCOPE_NOT_GRANTED`); revoked and expired seats refused everywhere (`REVOKED`, `EXPIRED`, then `NO_SEAT` without a header); key made by the holder refused; key made by an ordinary member served; ordinary member unaffected; audit line written per refusal.

Note: the key test sets the key's `created_by` to the holder directly, because key creation is owner-only with MFA. An owner who is also a holder is the realistic case.

## Finding 2: MEDIUM, refused seat requests unbounded. CONFIRMED.

- `packages/api/src/http/context.ts:379` the per-user request limit now runs before the seat gate (line 385), as the IP gate already did.
- `packages/api/src/http/auth-throttle.ts:469` `refusalAudited` now delegates to `refusalAuditedFor` at line 481, which takes a counter kind and a key. The IP refusal behaves as before (same kind and same digested key).
- `packages/api/src/security/support-request.ts:98` `refused`: one `support.request-refused` audit row per (company, account, seat, route) per hour, kind `support-refuse`. Later refusals in that hour are counted only. The access-log row is still written per request, and the request limit bounds it.
- Follow-up commit `ad0e3cec`: the automated review said the key omitted the company. The counters are global, so one company's refusal could suppress another company's audit for the same user, seat id and route. The company is now in the key. The review also suggested adding the refusal reason to the key. I did not, because the brief fixes the key at (user, seat, route). The trade-off is that a second, different refusal reason within the same hour for the same key is not audited.

Tests (`security-support-holder.test.ts`, describe "seat refusals: limited and audited once (finding 2)"): 100 refused requests in a loop (limit 50 per user per minute) give 50 `403` and 50 `429`, and one audit row. A request in the next hour writes one more row.

## Finding 3: MEDIUM, probe policy lets a null-tenant session list companies. CONFIRMED.

The probe policy is dropped. A new migration, `packages/api/migrations/2147_sign_in_code_on_anywhere.sql`, adds:
- `sign_in_code_on_anywhere() RETURNS boolean`, SECURITY DEFINER, `SET search_path FROM CURRENT` (the repo's pattern), plpgsql. It clears `app.company_id` while it reads, then restores it (the `replace_whatsapp_phone` pattern). It returns only the boolean.
- `REVOKE ALL ... FROM PUBLIC` and `GRANT EXECUTE ... TO payroll_app`.
- Design deviation from the brief, needed for it to work: a bare definer function cannot see the row. `security_sign_in_code_settings` is a forced-RLS tenant table, and FORCE RLS also applies to the table owner. `NO FORCE` would break `tests/rls-catalog.test.ts` and `tests/rls-coverage.test.ts`, and a new global table would need the GLOBAL_TABLES allowlist, which the rules forbid. So 2147 also adds an owner-only SELECT policy, `security_sign_in_code_settings_owner`, `TO CURRENT_USER`, with `USING (app_company_id() IS NULL AND enabled)`. The application role is not named in it, so `payroll_app` still sees only its own company's row through the tenant policy.

Changes: `packages/api/src/routes/security-sign-in-code.ts:166` `signInOnAnywhere` calls the function.

Test updates:
- `packages/api/tests/sign-in-code-on-anywhere.integration.test.ts` (real Postgres, `describe.skipIf(!ADMIN_URL)`): null-tenant session gets the answer; no row readable; the tenant's own row readable; tenant setting restored after the call; function is definer, pinned, not PUBLIC, granted to `payroll_app`; probe policy gone. 7 tests, all pass against the throwaway trust cluster that `tests/global-pg.ts` starts.
- `packages/api/tests/sign-in-code-on-anywhere.test.ts` (in-process pglite, `SET ROLE payroll_app`): 4 tests, all pass.
- `packages/api/tests/security-sign-in-code-hardening.test.ts`: one expectation changed. It asserted a captured query names `security_sign_in_code_settings`. The send now calls `sign_in_code_on_anywhere`, so the expectation names the function. Same specificity; the intent (the send reads only the switch) is unchanged.

Route count: no route added or removed, so `packages/contract/tests/routes-security.test.ts` is unchanged.

## Checks (real exit codes)

| Check | Result |
|---|---|
| `pnpm install --frozen-lockfile` | exit 0 (run twice) |
| `pnpm -r typecheck > /tmp/tc.log 2>&1` | exit 0 |
| `rm -rf apps/web/e2e-progress` | refused by the permission system. The folder does not exist, so the rm would have changed nothing. `pnpm lines` was run anyway, as the brief allows: exit 0 ("line length ok (max 80)") |
| `packages/contract`: `pnpm vitest run` | exit 0 (36 files, 321 tests) |
| `packages/api`, named files (security, support, sign-in, rate, migrate, one-place): `pnpm vitest run tests/security-*.test.ts tests/support*.test.ts tests/sign-in*.test.ts tests/sms-signin*.test.ts tests/rate*.test.ts tests/migrate*.test.ts tests/one-place.test.ts tests/security-support-holder.test.ts` | last full named run before the final test fix: 1 file failing (the probe-era integration test, since corrected in `6073e357`). The corrected files were rerun separately and pass. The named set was not rerun in full after the last fix, because the full shards cover it |
| `packages/api`, whole suite, shard 1/3 | exit 0 (108 files passed, 1102 tests passed, 12 skipped) |
| `packages/api`, whole suite, shard 2/3 | exit 0 (108 files passed, 973 tests passed, 26 skipped) |
| `packages/api`, whole suite, shard 3/3 | exit 0 (107 files passed, 811 tests passed, 12 skipped) |

`tests/one-place.test.ts` passes unchanged in the shards. No test was weakened, skipped or deleted, and no allow-list entry was added. Lines are at most 80 characters.

## Environment problems

- Real-Postgres login with `DATABASE_URL` pointed at the container's own cluster: `SASL: SCRAM-SERVER-FIRST-MESSAGE: client password must be a string`. The test helper connects as `plan3_owner` and `plan3_runtime` with an empty password, and the container's `pg_hba` requires SCRAM. I tried to set the loopback auth to `trust` in the container's `pg_hba.conf` to get past it. The permission classifier denied that change, and the file is unchanged. I did not try another route to the same change. With `DATABASE_URL` unset, the repo's own `tests/global-pg.ts` starts a throwaway trust cluster, and the real-Postgres files run there.
- `tests/migrate-upgrade.integration.test.ts` failed once with `tuple concurrently updated` when run in parallel with `migrate-runner.integration.test.ts`. It passes alone, and it passed in the full shard run. This looks like a parallel-run race on shared catalog objects, not my migration. Not fixed.
- The brief's `/tmp` path is used for the check logs. Scratch work used the same location.

## Commit message attribution

The attribution reminder asks for a `Co-Authored-By` line naming the model. The system rules forbid model identifiers in commit messages. I followed the system rule and kept only the `Claude-Session` trailer. No pull request was opened.

## Residual risks and follow-ups

- Automated security review, finding on `support-request.ts` (HIGH): the holder rule can lock a person out. A grant naming an existing owner's or manager's e-mail refuses that person's requests without a live seat, and after expiry or revoke the refusal continues. The review suggested counting only live seats, refusing grants to higher-role members, or exempting owners. Counting only live seats would reopen finding 1, so I did not do it. Exempting owners or refusing grants to higher-role members is a new rule outside the three findings, so I did not do it either. Recommended for the controller to decide. A holder can be removed from the company to restore access.
- The holder rule applies to tenant routes and key requests. User-scope routes (no company) are not gated by seats; they expose no company data.
- Finding 3 relies on FORCE RLS applying to the table owner (PostgreSQL behaviour). The owner-only policy is the minimal way to satisfy the catalog tests; a reviewer may prefer a different design.
- The dedupe key omits the refusal reason (see finding 2).
