import { useSignIn } from "../demo/actions";
import { CHAIRMAN, personaOf, type SignedIn } from "../demo/sign-in";
import { useDemo } from "../demo/state";
import {
  gateSignIn,
  sessionSwitchAllowed,
  signInRules,
  type GateOutcome,
  type SignInMethod,
  type SignInRules,
} from "./sign-in-policy";

/**
 * The single entry to sign-in. Each sign-in method calls `enter`; the
 * gate (sign-in-policy.ts) decides, and only a "signed-in" outcome
 * reaches the store. This is the only module in the shell and the SSO
 * screens that calls the store's sign-in: a test enforces it
 * (tests/unit/sign-in-gate.test.ts).
 *
 * On "code-step" the caller shows the mobile-code step and calls `enter`
 * again with `verified` true once the step is passed.
 */
export function useSignInGate(): {
  rules: SignInRules;
  switchAllowed: boolean;
  enter(method: SignInMethod, who: SignedIn, verified?: boolean): GateOutcome;
} {
  const { data, state, dispatch } = useDemo();
  const storeSignIn = useSignIn();
  const rules = signInRules(state.sso.setting, state.featureOn);
  const enter = (method: SignInMethod, who: SignedIn,
    verified = false): GateOutcome => {
    const personId = who.readOnly === true ? CHAIRMAN.word
      : who.meId ?? personaOf(data, who.role);
    const out = gateSignIn(rules, method, personId, verified);
    if (out.kind === "code-step") {
      dispatch({ type: "signin-code-reset" });
    } else if (out.kind === "signed-in") {
      storeSignIn(who);
    }
    return out;
  };
  return { rules, switchAllowed: sessionSwitchAllowed(rules), enter };
}
