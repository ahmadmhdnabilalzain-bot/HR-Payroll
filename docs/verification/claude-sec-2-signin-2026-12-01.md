# Sign-in path security fixes (claude/sec-2-signin), 1 Dec 2026

Scope: apps/web/src/shell and apps/web/src/sso, plus the demo state
that they read. Every new switch is the existing one; nothing new is on
by default, and with every feature switch off the sign-in page shows no
new text.

## Findings

| Id | Status | Where it was | Fix | Tests |
| -- | ------ | ------------ | --- | ----- |
| A | Real (identity): person picker, last-digit check, leavers | shell/UaePassSignIn.tsx (person select), shell/uaepass-state.ts (`maskedEmiratesId`) | No picker. The demo identity provider's one fictional ID is hashed (SHA-256, whole ID) and matched to a seeded link; a leaver or an unlinked ID gets one plain refusal. | uaepass-state.test.ts |
| B | Real: lock and SMS skipped by UAE Pass, DemoIdp, and the in-page role switch | shell/SignIn.tsx, sso/DemoIdp.tsx, shell/RoleMenu.tsx, demo/actions.ts | One gate: shell/sign-in-policy.ts (pure) and shell/sign-in-gate.ts (the only caller of the store's sign-in). Order: lock, code step, sign-in. The in-page switch is refused while either is on. | sign-in-gate.test.ts (incl. grep test) |
| C | Real: the state check compared a value with itself; a counter nonce | sso/DemoIdp.tsx, sso/flow.ts (`nonceFor`) | 16 random bytes (crypto.getRandomValues) stored at start; cleared when the result is recorded. | sso-flow.test.ts |
| D | Real: no issuer, audience or claim check | sso/flow.ts `decide` | Issuer, audience (this app's client id) and the configured claim are checked, in that order, before the domain and directory. | sso-flow.test.ts |
| E | Real: code in sessionStorage and on screen | demo/persist.ts OMIT; shell/SmsCodeStep.tsx | `signInCode` in OMIT; the sso test value is not kept; the on-screen panel shows in the demo build only (`isDemoBuild`, VITE_API_MODE mock). | sign-in-secrets.test.ts |
| F | Real wording issue; no enforcement added | setup/security/IpAllowList.tsx copy (secIp) | The page says the server enforces the list; demo checks are labelled "Demo check only". No browser enforcement. | ip-wording.test.ts |

A (part) is not real: the UAE Pass control was not shown while the switch
was off. UaePassSignIn.tsx returned `null` when `featureOn["uae-pass"]` was
off (old lines 46-47). That check is kept, and the control is now also
hidden under the SSO lock.

## Refused link and audit

The old link refused on a masked-ID clash without writing an audit line:
UaePassSignIn returned before dispatch, and the reducer returns the same
slice on refusal, so demo/state.tsx writes nothing (`next === s`). The
link is no longer reachable from sign-in. uaepass-state.test.ts checks
the reducer returns the same slice on refusal.

## Switches and routes

- uae-pass, sso (with the setting's require lock), sign-in-code: unchanged
  switches. Nothing new is added.
- Routes: unchanged.

## Tests

Unit files touched or added (all pass):
sso-flow, c4-sso-flow, uaepass-state, sign-in-gate, sign-in-secrets,
sign-in-demo-build, ip-wording, persist, persist-provider,
persist-company, feature-switch-security-render, sso-security,
sms-state, feature-switch-security.

Reverts (each made in turn, then restored byte-for-byte):
- sso/flow.ts issuer check removed: "refuses a token from an issuer ..." fails.
- shell/sign-in-policy.ts lock removed: "refuses face sign-in", "refuses UAE Pass" fail.
- demo/persist.ts `signInCode` removed from OMIT: "leaves the code ... out" fails.
- sso/state.ts nonce clear removed: "stored state value is cleared" and "replayed value is refused" fail.

## Not done, and open for the controller

- The in-page "Demo: switch to ..." shortcuts (pay/, payrun/, CommandPalette)
  now do nothing while the SSO lock or the code step is on (the guard is in
  demo/actions.ts useSwitchRole). Those call sites are outside this scope.
- The UAE Pass link has no UI now. The demo link is seeded to the employee
  persona (demo/state.tsx). `uaepass-link` remains in the reducer for a
  future HR link.
- Face sign-in still lists leavers in the "Leaving" section (owner ruling 24ck,
  by design). The leaver refusal applies to UAE Pass only, as specified.
- Live (non-demo) builds: the code step has no code to show and no live SMS
  connector; a live build cannot pass the step until one exists.
- e2e: security-ip-list.spec.ts expectations updated to the new wording.
  Not run here (no e2e shards in this session). security-uae-pass.spec.ts reads
  the unchanged button and note text.

## Review follow-up: in-page switch shortcuts

The pay-screen shortcuts ("Demo: switch to ...") and the command palette's
person switches are not shown while the single sign-on lock or the code
step is on. One rule decides: `canSwitchSeatInPage` (shell/sign-in-policy.ts),
used by ApproveStep.tsx, Expenses.tsx, parts.tsx, shell/commands.ts and
demo/actions.ts (`useSwitchRole`). With the switches off they render as before.
Tests: seat-switch-in-page.test.ts (rule, palette list with the lock and the
code step on and off, source guard on the four sites). The four sites are
guarded by a source check, not a rendered-DOM test: rendering them needs a
specific pay-approval state.
