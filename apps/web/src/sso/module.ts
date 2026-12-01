import { audit, defineModule, slice } from "../kernel/define";
import { ssoAudit } from "./audit";
import { SSO_INITIAL, reduceSso, type SsoAction, type SsoSlice }
  from "./state";

declare module "../demo/state" {
  interface DemoState extends SsoSlice {}
  interface ActionMap { sso: SsoAction }
}

/** Every action type; each one writes one trail line (ssoAudit). */
const AUDITED = {
  "sso-setting": true, "sso-start": true, "sso-pick": true,
  "sso-result": true, "sso-cancel": true,
} as const;

/** Single sign-on (C4): the Setup switch "sso" (OFF by default) is the
 * master; the page and the sign-in option read it (gate.ts). The demo
 * identity provider and the sign-in log. Page: setup/access/sso. */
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
