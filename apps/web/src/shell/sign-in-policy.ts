import type { FeatureOn } from "../feature-switch/mirror";
import type { SsoSetting } from "../sso/state";
import { ssoSignInShown } from "../sso/gate";

/**
 * The one sign-in policy (pure: no React, no store). Every way of
 * becoming a signed-in person goes through `gateSignIn`, in this order:
 *
 *   1. The "single sign-on required" lock: while it is on, only the
 *      company sign-in completes, or the break-glass account.
 *   2. The mobile-code step: while its switch is on, the person must
 *      pass it, whichever method brought them there.
 *   3. Only then does the store record the sign-in (shell/sign-in-gate.ts).
 *
 * The methods: the face buttons ("face"), UAE Pass ("uae-pass"), the
 * company sign-in ("sso") and the in-session demo switch ("switch").
 */
export type SignInMethod = "face" | "uae-pass" | "sso" | "switch";

export interface SignInRules {
  /** single sign-on is required and shown: only sso (or break-glass) */
  lock: boolean;
  breakGlassId: string | null;
  /** the mobile-code step is switched on */
  codeStep: boolean;
}

export type GateOutcome =
  | { kind: "refused"; reason: "sso-required" }
  | { kind: "code-step" }
  | { kind: "signed-in" };

/** The rules as the switches and the SSO setting set them now. */
export function signInRules(sso: SsoSetting, featureOn: FeatureOn | undefined)
  : SignInRules {
  return { lock: ssoSignInShown(sso) && sso.require,
    breakGlassId: sso.breakGlassId,
    codeStep: featureOn?.["sign-in-code"] === true };
}

/**
 * The gate. `personId` is the person the sign-in is for; `verified` is
 * true only once the mobile-code step has been passed.
 */
export function gateSignIn(r: SignInRules, method: SignInMethod,
  personId: string, verified: boolean): GateOutcome {
  if (r.lock && method !== "sso" && personId !== r.breakGlassId) {
    return { kind: "refused", reason: "sso-required" };
  }
  if (r.codeStep && !verified) return { kind: "code-step" };
  return { kind: "signed-in" };
}

/**
 * May the signed-in person switch to another person in this session (the
 * demo's "switch person" menu and shortcuts)? Not while the lock is on,
 * and not while the code step is on, since a switch cannot show the step.
 */
export const sessionSwitchAllowed = (r: SignInRules): boolean =>
  !r.lock && !r.codeStep;

/**
 * May the in-page "Demo: switch to ..." shortcuts show, and act? One
 * rule for every page: not while the lock or the code step is on, since
 * a switch of person is a sign-in. The shortcut is left out then, not
 * shown dead. With the switches off, they behave exactly as before.
 */
export function canSwitchSeatInPage(s: { sso: { setting: SsoSetting };
  featureOn?: FeatureOn }): boolean {
  return sessionSwitchAllowed(signInRules(s.sso.setting, s.featureOn));
}
