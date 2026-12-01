import { audit, defineModule, slice } from "../../kernel/define";
import {
  SIGNIN_NET_INITIAL,
  type SignInNetAction,
  type SignInNetSlice,
  reduceSignInNet,
} from "./ip-state";
import { signInAudit } from "./ip-audit";

declare module "../../demo/state" {
  interface DemoState extends SignInNetSlice {}
  interface ActionMap { signInNet: SignInNetAction }
}

export default defineModule({
  id: "setup-security-ip",
  slices: () => [
    slice<SignInNetAction>({ id: "signInNet", initial: SIGNIN_NET_INITIAL,
      types: {
        "signin-net-toggle": true, "signin-net-add": true,
        "signin-net-remove": true, "signin-net-save": true,
        "signin-net-discard": true,
      },
      reduce: reduceSignInNet }),
  ],
  audit: () => [
    audit<SignInNetAction>({
      "signin-net-toggle": true, "signin-net-add": true,
      "signin-net-remove": true, "signin-net-save": true,
      "signin-net-discard": true,
    }, (a, c) => signInAudit(a, c)),
  ],
});
