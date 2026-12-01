import { audit, defineModule, slice } from "../kernel/define";
import { ssoAudit } from "./audit";
import { SSO_INITIAL, reduceSso, type SsoAction, type SsoSlice }
  from "./state";

declare module "../demo/state" {
  interface DemoState extends SsoSlice {}
  interface ActionMap { sso: SsoAction }
}

/** Every action type; the handler writes a line only for the first
 * three (ssoAudit returns null for the rest). */
const AUDITED = {
  "sso-setting": true, "sso-start": true, "sso-pick": true,
  "sso-result": true, "sso-cancel": true,
} as const;

/** Single sign-on (row 1): a Setup switch OFF by default, the demo
 * identity provider and the sign-in log. Pages: setup/access/sso. */
export default defineModule({
  id: "sso",
  slices: () => [
    slice<SsoAction>({ id: "sso", initial: SSO_INITIAL,
      types: { "sso-setting": true, "sso-start": true, "sso-pick": true,
        "sso-result": true, "sso-cancel": true },
      reduce: reduceSso }),
  ],
  audit: () => [
    audit<SsoAction>(AUDITED, (a, c) => ssoAudit(a, c.make, c.who)),
  ],
});
