STATUS: DONE

# SEC-3c: whole-API walk fails on sign-in codes

## Exact cause

Both failing files walk every route through
`packages/api/tests/helpers/security-sign-in-code-flow.ts`
(`securitySignInCodeFlow`). Two things in that walk no longer matched
the hardened behaviour:

1. **Resend wait held the sign-in send (the verify failure).**
   Confirming the phone (`sendPhoneCode`, `purpose: "confirm"`,
   `security-sign-in-code.ts:396-412`) stores a challenge for the same
   person. `sendSmsCode` refuses any send while the person's latest
   challenge is inside the 30-second resend wait
   (`sms-signin-service.ts:128-132`, `SMS_CODE_RESEND_SOON`). The walk
   asked for the sign-in code at the same injected clock time, so the
   send was held. `sendIn` answered with a decoy handle and texted
   nothing. The walk then verified that decoy, which reaches the
   "unknown handle" path (`security-sign-in-code.ts:279`) and returns
   `SMS_CODE_WRONG` with `attemptsLeft: 0`. Introduced by commit
   763569c8 (confirm path); the walk was not updated for it.

2. **`clearSignInPhone` was never called (head commit 5fddbfe6).**
   The route (`contract/src/routes-security.ts:66`, registered at
   `security-sign-in-code.ts:491`) is new, so the walk had no
   happy-path call for it. The confirmation calls
   (`sendSignInPhoneCode`, `confirmSignInPhone`) also went through a
   helper that bypassed the recorder, so the walk did not record them.

Both commits are on the branch; 048dcadc was the last good state for
the walk's sign-in helper before the confirm path.

## What changed (test helper only; no product code)

File: `packages/api/tests/helpers/security-sign-in-code-flow.ts`

- After the account holder confirms the phone, the walk advances the
  injected clock by `RESEND_WAIT_MS + 1_000`, as a person would wait
  before asking for a sign-in code. Other tests already do this
  (`clock.advance(31_000)`).
- The confirmation is made through the recorder (new private helper
  `confirmOwnPhone`), so `sendSignInPhoneCode` and `confirmSignInPhone`
  count as happy-path calls. The shared `confirmSignInPhone` export used
  by other tests is unchanged.
- After the sign-in check, IT calls `clearSignInPhone`, so the route is
  walked and its audited clear is exercised.

Nothing was skipped, removed or weakened. No route was excluded, no
allow-list changed, no assertion loosened, no product behaviour altered:
the confirm-before-factor rule, the switch-off neutral answer, the
unaudited refusals, the per-person wrong-code cap and the no-text demo
connector are all as the hardening left them.

Observation, not changed: the confirmation text shares the sign-in
resend window with a sign-in send. That is the current product rule. A
person in practice waits longer than 30 seconds, so the walk now does
the same.

## Commits

- `e770a548` Whole-API walk: sign-in code flow follows the hardened path
  (pushed to `claude/sec-3b-login-gate`)
- This report is committed after it.

## Results

- Reproduction before the fix: 2 failed (conformance and pg.integration,
  both at `verifySignInCode` / `clearSignInPhone` / `sendSignInPhoneCode`).
- Two files after the fix: 33 passed (33).
- Full `packages/api` suite (`pnpm vitest run`, exit=0):
  - Test Files 313 passed (313)
  - Tests 2812 passed | 50 skipped (2862), 0 failed
- `packages/contract` tests (`npx vitest run`, exit=0):
  - Test Files 32 passed (32); Tests 297 passed (297)
- `pnpm -r typecheck` (exit=0)
- `pnpm lines` (exit=0): line length ok (max 80)

Lines are at most 80 characters in the changed file.
