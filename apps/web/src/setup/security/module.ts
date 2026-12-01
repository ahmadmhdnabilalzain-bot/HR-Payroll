import { audit, defineModule, slice } from "../../kernel/define";
import { AREAS as SECURITY_AREAS } from "../../nav/areas/security-controls";
import {
  SIGNIN_NET_INITIAL,
  type SignInNetAction,
  type SignInNetSlice,
  reduceSignInNet,
} from "./ip-state";
import { signInAudit } from "./ip-audit";
import {
  SIGNIN_CODE_INITIAL,
  reduceSignInCode,
  signInCodeAudit,
  type SignInCodeAction,
  type SignInCodeSlice,
} from "./signin-code-state";
import {
  reduceUaePassSlice,
  uaePassAudit,
  UAEPASS_INITIAL,
  type UaePassAction,
  type UaePassSlice,
} from "../../shell/uaepass-state";
import {
  reduceSupportLog,
  reduceSupportSeats,
  SUPPORT_LOG_INITIAL,
  SUPPORT_SEATS_INITIAL,
  supportAudit,
  type SupportLogSlice,
  type SupportSeatAction,
  type SupportSeatsSlice,
  type SupportVisitAction,
} from "./support-state";

declare module "../../demo/state" {
  interface DemoState extends SignInNetSlice, SignInCodeSlice, UaePassSlice,
    SupportSeatsSlice, SupportLogSlice {}
  interface ActionMap {
    signInNet: SignInNetAction;
    signInCode: SignInCodeAction;
    uaePass: UaePassAction;
    supportSeats: SupportSeatAction;
    supportLog: SupportVisitAction;
  }
}

const NET_TYPES = {
  "signin-net-toggle": true, "signin-net-add": true,
  "signin-net-remove": true, "signin-net-save": true,
  "signin-net-discard": true,
} as const;

export default defineModule({
  id: "setup-security-ip",
  areas: () => [{ group: "security-controls", areas: SECURITY_AREAS }],
  slices: () => [
    slice<SignInNetAction>({ id: "signInNet", initial: SIGNIN_NET_INITIAL,
      types: NET_TYPES, reduce: reduceSignInNet }),
    slice<SignInCodeAction>({ id: "signInCode", initial: SIGNIN_CODE_INITIAL,
      types: {
        "signin-code-switch": true, "signin-code-send": true,
        "signin-code-digit": true, "signin-code-checked": true,
        "signin-code-tick": true, "signin-code-reset": true,
      },
      reduce: reduceSignInCode }),
    slice<UaePassAction>({ id: "uaePass", initial: { uaePass: UAEPASS_INITIAL },
      types: { "uaepass-switch": true, "uaepass-link": true },
      reduce: reduceUaePassSlice }),
    slice<SupportSeatAction>({ id: "supportSeats",
      initial: SUPPORT_SEATS_INITIAL,
      types: { "support-grant": true, "support-revoke": true },
      reduce: reduceSupportSeats }),
    slice<SupportVisitAction>({ id: "supportLog", initial: SUPPORT_LOG_INITIAL,
      types: { "support-visit": true }, reduce: reduceSupportLog }),
  ],
  audit: () => [
    audit<SignInNetAction>(NET_TYPES, (a, c) => signInAudit(a, c)),
    // Typing and the timer are listed too (the reducer must name every
    // type); signInCodeAudit writes no line for them.
    audit<SignInCodeAction>({
      "signin-code-switch": true, "signin-code-send": true,
      "signin-code-digit": true, "signin-code-checked": true,
      "signin-code-tick": true, "signin-code-reset": true,
    }, (a, c) => signInCodeAudit(a, c)),
    audit<UaePassAction>({ "uaepass-switch": true, "uaepass-link": true },
      (a, c) => uaePassAudit(a, c)),
    audit<SupportSeatAction | SupportVisitAction>({
      "support-grant": true, "support-revoke": true, "support-visit": true,
    }, (a, c) => supportAudit(a, c)),
  ],
});
