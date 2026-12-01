# B1 security sign-in: closer report (1 December 2026)

Branch: `claude/b1-security-signin`. Last pushed commit: `6036682c`.
Integration merge (controller request): `bd88714b` (merges
`origin/claude/integration-s2` at `ae5bbb8b`).

Status: NOT READY. Two gates are open and one hard gate fails (see
"Gates"). Nothing below is claimed beyond what was run.

## What is built, and each switch

All four features are OFF by default. Each has one Setup feature switch on
the Feature switches page (Setup > Access and sign-off; HR and the General
manager only). The switch is the single source for navigation, All pages,
search, URL refusal and the sign-in screen.

| Feature | Switch id | Page (Setup) | Default | Built |
|---|---|---|---|---|
| IP address allow-list | `ip-allow-list` | `#/setup/security/ip` | OFF | Server enforcement on tenant and API-key requests (`ipRefusalFor`, `context.ts`). Save refuses a list that locks out the saving admin. The list keeps its own saved enable setting. |
| Sign-in with a mobile code | `sign-in-code` | `#/setup/security/sign-in-code` | OFF | Send, verify, settings and phone routes. Demo SMS connector; no text is sent. |
| Support access (bank-granted seats) | `support-access` | `#/setup/security/support` | OFF | Grant, revoke, access-check and access log routes. Route guard refuses pay by URL; deny by default. Seats refused while the switch is off. |
| UAE Pass sign-in (Demo connector) | `uae-pass` | `#/setup/security/uae-pass` | OFF | Browser-side demo identity provider; no network calls. Button reads "Sign in with UAE Pass (Demo connector)". No claim that any authority accepts it. |

Audit: every change and every refusal on the security routes writes one
audit line, except (deliberately) the sign-in send for a person with no
account, the membership case, and unknown or malformed sign-in handles on
the public verify route (an unauthenticated audit write there would let
anyone flood the company's log). Those are bounded by the IP gate and the
route rate limit instead. Commits: `9a14755`, `0bfd259`.

Words: British spelling; no "approved" or "approval" in new user-visible
text. Arabic for the new strings is marked NEEDS NATIVE REVIEW.

## Route counts

- Contract `ROUTES`: 538 (was 532 before the integration merge, which
  adds six routes). Security routes: 13 (2 public, 11 tenant).
- `packages/contract` suite: 32 files, 297 tests, 0 failed (at `6036682c`).

## Gates

| Gate | Command | Result |
|---|---|---|
| Typecheck | `pnpm -r typecheck` | exit 0, zero errors (at `bd88714b`) |
| Line length | `pnpm lines` | exit 0, "line length ok (max 80)" (at `bd88714b`) |
| API unit | `packages/api`: `npx vitest run tests` | 302 files, 2711 passed, 50 skipped, 0 failed, run before the integration merge. Not re-run on the merged tip. |
| Contract unit | `packages/contract`: `npx vitest run` | exit 0, 32 files, 297 passed (at `6036682c`) |
| Web unit (full) | `apps/web`: `npx vitest run tests/unit` | NOT GREEN. Before the merge: 9 failed, 7533 passed. Eight fixed (`7442490`, `e450f37`). Still failing: `tests/unit/helpdesk-server.test.ts` "client copy removes" (see Open items). Full run after the merge not completed. |
| Named unit files (merged tip) | feature-switch, leak-routes, module-state, crm-removal, security switch tests | exit 0, 7 files, 58 tests |
| E2E security specs | `security-ip-list`, `security-sign-in-code`, `security-support-access`, `security-uae-pass`, `security-feature-switches` | 5 of 5 pass on desktop and phone (run before the merge, at `deeb848`) |
| E2E setup shard | `pnpm e2e:shard setup` (port 4530) | exit 0, 12 passed, 0 failed (at `e450f37`) |
| E2E golden hr | `pnpm e2e:shard golden` | FAILED: "the demo bank's text is unchanged: hr". See golden lines. |
| E2E golden gm | same | NOT RUN (stopped after hr failed) |
| leak-bank-hidden | `pnpm e2e:shard leak-bank-hidden` | NOT RUN |
| blank shards | blank-bank, blank-najma, blank-mirsal, blank-elnilein, blank-ratchet | NOT RUN |
| security-controls shard | `security-controls` | NOT RUN on the merged tip |

### Golden lines (hr, merged tip `e450f37` build; golden files unchanged)

Golden files are byte-identical to `origin/claude/integration-s2`
(`d2fe5f36`). The walk output differs from the golden. Lines reported by
Playwright:

- Added (shown by the runner, 20 of 30): `## #/forecast`, `Go to Home`,
  `HR switches modules on in Setup. Nothing here has been deleted.`,
  `Revenue forecast is not on for your company`, `## #/projects/pj-credit`,
  `Project management is not on for your company`, `Feature switches`,
  `. Runs so far: 0`, `Bank account charges accrual`, `Depreciation on
  computer equipment`, `Each run:`, `End`, `How this is worked out: Next
  recurring journal`, `Monthly. Last day of the period. From 2027-01`,
  `Next due: 2027-01, dated 31 January 2027`, `Next due: 2027-01, dated 31
  March 2027`, `Quarterly. Last day of the period. From 2027-01 to
  2027-12`, `10188 kWh Why this figure`.
- Removed (must be empty; it is not): `No recurring journal yet.`,
  `10188 Why this figure`, `A2 Open floor 29.9 Why this figure 53 Why this
  figure 4556 Why this figure 8.0 Why this figure`, `B3 Project floor 8.1 Why
  this figure 23 Why this figure 2968 Why this figure 19.3 Why this figure`,
  `C1 Meeting rooms 7.6 Why this figure 15 Why this figure 1430 Why this
  figure 9.9 Why this figure`, `L0 Lobby and reception 7.5 Why this figure
  13 Why this figure 1234 Why this figure 8.7 Why this figure`.

Cause not established. The removed strings still exist in source on both
branches (for example `apps/web/src/books/recurring/words.ts`,
`apps/web/src/desk/building/seed.ts`), so the walk renders different state.
A controlled run of the same golden at `origin/claude/integration-s2` would
settle whether the difference comes from this branch or the integration
branch. Not done.

The added "Feature switches" and "not on for your company" lines come from
the new switch rows and from routes the walk now visits. Per the worker
rules these must be reported, not written into the golden files.

## Open items

1. **Helpdesk word (blocks the full unit gate).** `helpdesk-server.test.ts`
   requires that five security files do not name the helpdesk module. A fix
   was started (scope `helpdesk-read` renamed to `tickets-read`; ticket route
   ids injected from `app.ts`). It was not committed: an edit to
   `packages/api/tests/security-support-routes.test.ts` was refused by the
   auto-mode permission classifier, which left typecheck at 17 errors. The
   partial work is kept outside the repo. The branch is at `6036682c`.
   Decision needed: a rewrite of the pay-mapping test that mutates
   `SUPPORT_ROUTE_MAP`, or another route for that case.
2. **Golden hr failure** (above). Golden gm not run.
3. **Full web unit suite** and **API unit suite** not re-run on the merged tip.
4. **leak-bank-hidden, blank shards, security-controls shard** not run.
5. The e2e runner's background driver and golden processes were left running
   after its stop was denied by the permission system. Not killed by this
   session.

## Changed from the brief

- The IP page has no separate page switch: its switch is the feature switch,
  and the list keeps its own saved enable setting.
- A switched-off security URL shows the general "outside your view" screen,
  not "... is not on for your company" (the route guard's screen).
- Sign-in code verify does not audit unknown or malformed handles (see
  Audit above).
