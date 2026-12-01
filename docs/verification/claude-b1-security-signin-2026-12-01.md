# Verification: claude/b1-security-signin (1 December 2026)

Scope: four build-list rows (security and sign-in). All four are OFF by
default. Status is partial: pure logic, contract schemas and demo pages are
in place; server wiring, endpoints and e2e are not done.

## Gates run on this branch

- `pnpm lines`: line length ok (max 80).
- `pnpm -r --if-present typecheck`: exit 0, no errors.
- `packages/api`: security-ip, security-otp, security-support and
  security-uaepass tests: 115 of 115 pass.
- `packages/contract`: vitest, 288 of 288 pass.
- `apps/web`: sms-state, uaepass-state, support-state and support-render
  tests: 60 of 60 pass.
- Not run: e2e (none added), golden shard, leak-bank-hidden, full web unit
  suite. The Arabic parity and i18n tests were not run on the new string
  files.

## What is built

1. IP address allow-list (P1). Pure CIDR (IPv4, IPv6, mapped, zone ids,
   host bits refused) and allow-list check and lock-out rule, with 27 tests.
   Setup page `#/setup/security/ip` with a Demo toggle and a simulated
   outside-the-list screen. Not built: server enforcement in the Hono app,
   save-time lock-out check on the server, server audit entries.
2. Sign in with a mobile code. Pure OTP module (six digits, HMAC-SHA256
   digest, 5-minute expiry, 5 attempts, 30-second resend wait, single use;
   default randomness is the OS CSPRNG), demo SMS connector with an outbox,
   a sign-in step (shown only when the switch is on), and a Setup page
   `#/setup/security/sms-code` (switch default OFF). Not built: HTTP
   endpoints, company-level storage (switch is local state), demo audit.
3. Support access granted by the bank. Scoped, time-boxed seats (no pay
   scope), automatic expiry, revocation, and a deny-by-default route guard
   with a route map. Pay is matched by whole words in a route id. Setup page
   `#/setup/security/support`. Not built: HTTP grant and revoke endpoints,
   server audit writes, persistence, and wiring into the shell's route guard
   (`apps/web/src/nav/registry.ts` does not call the support guard yet).
4. UAE Pass sign-in (demo connector). Self-contained demo identity provider
   with no network calls (tested by reading its source). Emirates ID held
   only as HMAC-SHA256 under a server-held secret; masked display (last
   digit only). Setup switch `#/setup/security/uae-pass`, default OFF; sign-in
   button reads "Sign in with UAE Pass (Demo connector)". Not built: server
   endpoints, server-side link storage, demo state (switch is local state).
   The browser demo uses its own demo salt and keeps links in local storage.
   That is demo-only and must not be treated as the server design.

## Security findings handled during this session

- OTP randomness (medium): the default source is now `crypto.randomBytes`;
  injected sources are for tests only.
- Support route guard (high): substring pay test replaced with whole-word
  matching; routes open only from an explicit map; unlisted routes refused
  (ROUTE_NOT_OPEN). Tests updated, with new refusal tests.
- Emirates ID hash (worker finding): salted SHA-256 replaced by HMAC-SHA256.

## Shared wiring still to do (controller)

- Nav entries for the four Setup pages (`apps/web/src/nav/areas`).
- i18n: the new string files (`sms-strings.ts`, `uaepass-strings.ts`,
  `support-strings.ts`, `ip-strings.ts`) are not yet in the en/ar catalogues.
  Arabic is unreviewed and marked as such.
- Shard entries for new e2e specs (none written yet).
- `packages/api` HTTP routes and the contract route-count test
  (`packages/contract/tests/routes.test.ts`) if core routes are added.
- The web support page imports API modules by relative path; these should
  move to the contract package before release.
- Golden shard: not run. The new Setup routes are off the default demo story
  and add no default-visible text, but this has not been proven by the gate.

## Not done

- Server-side IP enforcement and lock-out guard.
- Any HTTP endpoints for the four features.
- Real company-level switches (stored per company, not in browser state).
- Demo audit entries for the browser pages.
- Native Arabic review.
- E2E specs and the full golden / leak gates.
