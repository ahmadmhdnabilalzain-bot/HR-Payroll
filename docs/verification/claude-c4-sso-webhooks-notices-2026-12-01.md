# C4 verification: single sign-on, webhooks, notices (2026-12-01)

Branch: `claude/c4-sso-webhooks-notices`

## What was built

### Row 1: Single sign-on (demo)
- Setup page: `#/setup/access/sso` (roles HR and General manager).
  Sign-in settings row on `#/setup/access/sign-in` now shows the real state
  and links to the page.
- Setup switches, both OFF by default: "Single sign-on on" and "Require
  single sign-on" (needs a break-glass account).
- Demo identity provider page (labelled "Demo identity provider"): full
  redirect, return and decision flow with a state nonce.
- Sign-in screen option "Sign in with your company account (Demo identity
  provider)", shown only when the switch is on.
- Sign-in log: each attempt, outcome and reason.
- Refused: unmapped person, disabled person, wrong state, domain not allowed.
- Module: `apps/web/src/sso/`. i18n: `sso` (en, ar; ar marked for native review).
- Demo sample values: `apps/web/src/demo/data/sso-demo.ts`.

### Row 2: Webhooks (demo)
- Event types page: `#/setup/connections/events` (server event types only).
- Add endpoint: `#/setup/connections/hooks/new`. Secret shown once, then masked.
  Endpoint limit 10. URL must be https and public.
- Hook record: "Signed delivery" tab with headers, body, verification
  steps, a browser HMAC check with the demo secret, and a "Demo receiver"
  panel. Replay on any delivery. Retry schedule shown on failed deliveries.
- No Setup switch: new routes only. Seeded hook data and text unchanged.
- i18n: `webhookDemo` (en, ar; ar marked for native review).

### Row 3: Notices by e-mail and chat (demo)
- Preferences: channel matrix (in-app, e-mail, chat). Chat shows as not
  connected.
- Essential notices (decision request, expiring papers) cannot be switched off
  and are never held.
- Digest: immediate or daily (daily runs at 17:00 UAE, inside settle).
- Demo mailbox: subject, body, reference, open-in-app link, unsubscribe button
  for non-essential notices.
- Chat connector hook: `apps/web/src/notify/chat-hook.ts` (no connector built).
- Company switch: existing `notify-email` switch, default OFF.
- i18n: `noticesDemo` (en, ar; ar marked for native review).

## Routes and switches
| Route | Switch | Default |
|---|---|---|
| `#/setup/access/sso` | Single sign-on on; Require single sign-on | OFF |
| `#/setup/connections/events` | none | new route |
| `#/setup/connections/hooks/new` | none | new route |
| notify-email (existing) | company switch | OFF |

## Tests
- Unit, new: `sso-flow`, `sso-security`, `webhook-demo`, `notices-demo`.
- Unit, targeted and passing: `kernel-registry`, `arabic-parity`, `setup-home`,
  `module-wiring-doc`, `tenant-inline`, `boundaries`, `leak-routes`,
  `notify-email-state`, `notify-email-channel`, `setup-access`, `sign-in-access`.
- Typecheck (`apps/web`): passes.
- Line length (`pnpm lines`): passes.
- Full unit suite: see the run log note below.

## Not done (remaining)
- E2E specs and golden shard not run. Visible changes on existing pages
  (Connections hook record, notices pages, mailbox footer, sign-in screen
  rows) may need golden lines listed for the controller.
- No e2e spec added or registered in `apps/web/scripts/e2e-shards.mjs`.
- The IT seat is not given the SSO page (brief asked for HR and IT).
- "Document signed" is not a server webhook event and is not shown.
- Server pay-run and leave event identifiers contain the word "approved" and
  are shown as identifiers. The demo payloads omit the outcome field.
- The demo maps "payrun.signed-off" to the server's "pay-run.approved".
- Setup home summary lines are English only (existing convention).
- Arabic strings marked for native review.
