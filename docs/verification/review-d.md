STATUS: DONE (security pass, items 1 to 5 of the brief, by reading the code. No tests were run. Not reached: see the end.)

# Review D: security pass on claude/integration-final, 5dfa9695..fbbe732e

Reviewed: `git diff 5dfa9695...fbbe732e` (424 files), with the API, contract, migrations and the web guard, masking and token code read directly. No sub-agents were used (REVIEW.md). No code was changed.

## Findings, most severe first

| # | Sev | Where | What is wrong | Failure scenario | Smallest fix |
|---|---|---|---|---|---|
| 1 | HIGH | `packages/api/src/http/context.ts:367,375-383`; `runWithKey` (context.ts ~436-460); `packages/api/src/routes/security-support.ts:46-66` | A support seat is enforced only when the request carries `X-Support-Seat`. The grant creates no membership, and revoke or expiry changes only the seat row. A holder's own account role is never limited. API-key requests never read the header at all. | A vendor engineer holds a 2-day `helpdesk-read` seat and is also a company member with role `hr`. Their normal session calls a pay read with no header: `resolveTenant` and `checkRole` pass, the seat gate is skipped, and pay is returned. After revocation, the same account still has full HR access. An API key under the same account gets role `hr` with no seat gate. | For a request whose signed-in email matches any seat's `supportEmail` (any status), refuse unless the header names that live seat. Apply the same check in `runWithKey`, or refuse key creation for holders. Add tests: holder with membership, no header, pay route and helpdesk route, both refused. |
| 2 | MEDIUM | `context.ts:375-379` (seat refusal returns) before `:385` (`rateLimit`); `packages/api/src/security/support-request.ts:35-38` | Each refused seat request writes an audit row and an access-log row, and rewrites the seat workspace. It returns before the per-user write limit, and there is no dedupe. The IP refusal is deduped (`ip-store.ts:68-73`, `refusalAudited`). | Any member, any role, loops requests with `X-Support-Seat` set to an unknown id. No write limit applies, so the audit chain and the append-only access log grow without bound. | Move `rateLimit` above the seat gate, as was done for the IP gate. Dedupe the refusal audit per (user, seat, route) per hour using the `refusalAudited` pattern. |
| 3 | MEDIUM | `packages/api/migrations/2145_sign_in_phone_confirm.sql:12-14` | `CREATE POLICY security_sign_in_code_settings_probe ... FOR SELECT USING (app_company_id() IS NULL AND enabled)` has no `TO` clause. The table is FORCE RLS (952). The comment says the policy lets "that one question" through, but it returns every column of every enabled row to any session with no tenant set. Every public handler runs that way. | Any null-tenant query on the table (`SELECT *`) lists the `company_id` of every company with sign-in codes on. The stated invariant, "only that an enabled row exists", is not what the policy enforces. | Add a `SECURITY DEFINER` function, `sign_in_code_on_anywhere() RETURNS boolean` with a pinned `search_path`, granted to `payroll_app`. Drop the probe policy. Call the function from `signInOnAnywhere` (`security-sign-in-code.ts:444-451`). |
| 4 | LOW | `routes/security-support.ts:87-101` to `security/support-service.ts:108-116` | `attemptSupportOpen` (HR/IT only) calls `supportMayOpen`, not `supportMayOpenFor`, so the holder rule is skipped. | An HR user checks a seat held by someone else. The result is `allowed: true` and an audit row `support.access-opened`. No data is read, but the audit is misleading. | Use `supportMayOpenFor` with the caller's email, or name the audit action as a check only. |
| 5 | LOW | `apps/web/src/nav/support-route-guard.ts:35-41` (map), `:79` (`supportMayOpen`) | The web map still lists `reports` and `reports.audit` as `reports-read`. The server now opens nothing under `reports-read` (`security/support-routes.ts:12-24`). The web does not apply the holder rule, so it can disagree with the server. | A reports-read seat sees the reports root in the browser, and the server refuses every report call. | Use `supportMayOpenFor` on the web, and add a parity test against the server map. |
| 6 | LOW | `packages/api/src/routes/users.ts:213-220` | `acceptIn` commits (`:215`) before `signInNetworkGate` (`:218`). An off-list address can accept the invite, which creates the membership and sets the password, though no session is issued. | Someone on an off-list network uses an invite link. The account exists and the invite is spent. The invitee then finds the link used. | Run the list check before `acceptIn`, or consume the invite only when a session is created. |
| 7 | LOW | `security-sign-in-code.ts:396-420` (`sendPhoneCode`) | The authenticated send has no hourly cap (`gateCodeSend` is not called). Only the 30-second resend wait applies, bounded by the write limit of 120 per user per window (`request-limits.ts:26`). | A holder's session can send texts to their own proposed number at up to about one per 30 seconds, up to the write limit. It needs the holder's session, so the impact is small. | Add a per-person-per-hour send cap, like `codeSendPerPairPerHour`. |
| 8 | LOW | `security-sign-in-code.ts:164-171`, `:235-239` | When no company has sign-in codes on, the public send returns before any person lookup. The reply shape is the same, but the timing reveals whether any company has the switch on. | A public caller measures response time to learn whether any company uses SMS sign-in. | Run the same reads on that path. |
| 9 | LOW | `packages/contract/src/time-reader.ts:51-52`; `packages/api/src/time/reader-store.ts:172-175` | The run cursor regex accepts any 36 characters from `[0-9a-f-]`. A non-UUID id fails the `::uuid` cast, which becomes `INTERNAL` 500 (`http/errors.ts:75-78`). | A malformed cursor returns 500, not 422. No data leaks. | Use a UUID regex in the contract. |
| 10 | LOW | `apps/web/src/nav/areas/clock.ts:29-38`; `apps/web/src/clock/GeofenceReview.tsx:11-17` | "Work sites" and "Outside clock-ins" have no Setup switch, so they show in the default demo. The worker rules require new features behind a switch that is off by default. The manager team scope (`who.visible`) is applied only in the page, and the review list has no server route. | Nothing leaks today, because the list is browser demo state. If a server route is added by copying this page, its query will not carry the team scope, and managers will see other teams' flagged clock-ins. | Put both behind a Setup switch. When the review list becomes a server route, enforce the team scope in its query and add a test for another team's row. |
| 11 | LOW | `intel/people/whistle.ts:98-101` `caseForKey` | The key digest is compared with `===`, not in constant time. | The key is 128 random bits and the digest is public to nobody, so there is no practical oracle. `DEMO_KEYS` are fixed strings in the bundle. | Keep `DEMO_KEYS` out of a production build. Compare in constant time if the store is ever server-side. |

## Notes by brief item

**1. API routes (new or changed), all checked:**
- Public: `POST /v1/auth/login` (`signInNetworkGate` after credentials, `auth/login.ts:284`), `POST /v1/auth/sign-in-code` and `/verify` (`sendSignInCode`, `verifySignInCode`: gate first, decoy ids, no unauthenticated audit rows), the SSO callback (gate after the identity proof, `sso/service.ts:130`), and `acceptInvite` (see finding 6).
- Sign-in phone, all tenant: `putSignInPhone` (IT, now proposes only), `clearSignInPhone` (IT, new, overwrites the sealed number with NULL, audit holds no number), `sendSignInPhoneCode` and `confirmSignInPhone` (any signed-in role, own row only, the confirm challenge is bound to the stored number and to `issuedAt >= updated_at`, and the public check refuses `purpose: "confirm"`). Company scope is in every query.
- Support: `listSupportSeats`, `grantSupportSeat`, `revokeSupportSeat`, `attemptSupportOpen` (finding 4), `listSupportAccessLog`. The support route map is deny by default and refuses pay words first. Grant refusals return only the field name, with no holder data.
- Time: `clockIn` (refusal audited after rollback with ids only, no site name, distance or coordinate, `attendance.ts:60-76`), `clockOut` (not geofenced, see note below), `matchDevicePunch` (`assertInEmployment`), `listReaderDevices` and `listReaderSyncRuns` (paged, company scoped, raw lines dropped, `toLogErrors`), `runReaderSync`, `retryReaderSync`, `getReaderHealth`, `putTimeSettings` (`refuseOutsideSite`, default off).
- Webhooks: endpoint read and update (rename mapping only).
- Every tenant route with an `X-Support-Seat` header passes through the seat gate, and finding 1 applies to requests without it.

Note: `clockOut` is not geofenced and not audited. That may be intended (the ruling is about clock-in), but it should be stated.

**2. Route guard and seat rules (web):**
- Support seat nav roles narrowed to `hr` and `it` (`nav/areas/security-controls.ts:27`).
- Finance features: nav hides `filedrop.*` and `einvx.*` while off (`registry.ts:208`). Both views are wrapped in `FinGate` (`FileDropView.tsx:21`, `EinvxView.tsx:45`), so a deep link shows the module's "not on" page with no data. OK.
- Bank channel refusal page (`bankchan/Refused.tsx`) shows no pay or batch. OK.
- `mayOpen` checks the page switch only for four security pages (`registry.ts:61-68`). Finance pages rely on `FinGate`, which holds.
- Connectors (`setup.connectors`) is visible by design. Its OFF state shows the base run (`RunPanel.tsx:34`). Not fully read.

**3. Money masking:**
- Every new money render in the changed set goes through `<Money>` (`connectors/Outbox.tsx`, `connectors/RunPanel.tsx`, `einvx/EinvxView.tsx`, `pension/RateTable.tsx`), and `amountsHidden` covers support seats (`ui/mask.ts:28-32`). The pension page is gated to HR and GM (`PensionPage.tsx`).
- This was a grep-based scan of added lines, not a full read of every new page. Not checked: Crews, competency and values reports, recurring journal, bonus pool, 360 requests page.

**4. Keys, tokens and links:**
- `lib/secrets.ts` uses `crypto.getRandomValues`. Candidate (`cand_`) and preboarding (`pre_`) tokens are 128-bit and only digests are stored (`candidateportal/access.ts`). Whistle keys are 128-bit, shown once, digest-stored, and never derived from the report (finding 11).
- API: sign-in handles are sealed with the keyring. Challenge store keeps digests. The sign-in SMS path never logs a phone number (`maskPhone` shows the last three digits, `lastTwo` for clear).
- Preboarding joiner link carries its token in the URL fragment (`#/preboarding/join/<token>`), so it is not sent to a server. Keep analytics away from full URLs.

**5. Migrations (954, 955, 956, 2143 to 2146):**
- No new table in the range (grep for `CREATE TABLE` in the diff: none). 954 and 955 and 956 add columns to tables that already have forced RLS (952/953/901). 2143 and 2144 are data rewrites with no RLS change. 2146 relaxes NOT NULL on `phone_enc`, with no RLS change.
- 2145 adds the probe policy (finding 3).
- Migration 956 `CHECK` values match the `DistanceBand` enum.

## Checked, clean (one line each)
- Login, SSO and invite network gates run after credentials. A wrong password gets the same answer (`auth/login.ts:280-285`).
- IP refusal audit deduped per user and address per hour (`ip-store.ts`, `auth-throttle.ts:refusalAudited`).
- Public code check: a per-person wrong-code count across challenges (`codeWrongPerPersonPerHour`) and a confirm challenge can never sign anyone in.
- Reader sync: raw lines removed from errors and logs; employment window enforced; company scope in every query.
- Support route map: deny by default, pay words refused first, `withoutPayGrant` applied for seat requests on ledger routes.
- `awk` line-length check is unreliable (Arabic counts bytes). `pnpm lines` was not run.
- "approved" appears only in rename maps and a test name, not in user text.
- Login is checked at `auth/login.ts:279-286`, which covers a wrong password giving the same answer.

## Not reached, and not run
- No tests were run. Findings 1 to 3 are from reading; a holder-with-membership test would settle finding 1.
- `pnpm lines`, `pnpm -r typecheck` and the unit tests were not run.
- Not reviewed in depth: Crews, payables undo, competency and values reports, recurring journal, 360 review requests, bank channel internals, the web sign-in gate (`shell/sign-in-policy.ts`), clock sheets, work-sites pages, and the API key path beyond the seat check.
