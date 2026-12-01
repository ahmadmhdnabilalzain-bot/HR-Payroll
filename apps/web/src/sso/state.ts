import { SSO_DEMO_DOMAIN, SSO_DEMO_ISSUER } from "../demo/data/sso-demo";
import type { IdpAccountId, SsoReason, SsoDecision } from "./flow";
import { parseDomains } from "./flow";

/** Where a sign-in test came from: the Setup page or the sign-in screen. */
export type SsoOrigin = "setup" | "sign-in";

export interface SsoSetting {
  /** The Setup switch. Off by default: the demo story is unchanged. */
  on: boolean;
  issuer: string;
  /** A reference into the company's secret store, never the value. */
  clientRef: string;
  claim: "email" | "upn";
  domains: string[];
  /** Only the break-glass account may sign in without the provider. */
  require: boolean;
  /** The HR administrator who keeps sign-in, or null. */
  breakGlassId: string | null;
}

export interface SsoLogEntry {
  seq: number;
  on: string;
  origin: SsoOrigin;
  account: IdpAccountId;
  outcome: "allowed" | "refused";
  reason: SsoReason | null;
  personId: string | null;
}

export interface SsoFlow {
  /** The random state value stored when the test started. Cleared once
   * the return step has used it (a replay finds "" and is refused). */
  nonce: string;
  origin: SsoOrigin;
  account: IdpAccountId | null;
  result: { ok: boolean; reason: SsoReason | null } | null;
}

export interface SsoState {
  setting: SsoSetting;
  flow: SsoFlow | null;
  /** Append only, oldest first. */
  log: SsoLogEntry[];
}

export interface SsoSlice {
  sso: SsoState;
}

export const SSO_INITIAL: SsoSlice = { sso: {
  setting: { on: false, issuer: SSO_DEMO_ISSUER,
    clientRef: "sso/client-id", claim: "email",
    domains: [SSO_DEMO_DOMAIN], require: false, breakGlassId: null },
  flow: null, log: [] } };

export type SsoAction =
  | { type: "sso-setting"; change: Partial<SsoSetting> }
  | { type: "sso-start"; origin: SsoOrigin; nonce: string }
  | { type: "sso-pick"; account: IdpAccountId }
  | { type: "sso-result"; account: IdpAccountId; origin: SsoOrigin;
    decision: SsoDecision; on: string }
  | { type: "sso-cancel" };

export function reduceSso<S extends SsoSlice>(s: S, a: SsoAction): S {
  const st = s.sso;
  switch (a.type) {
    case "sso-setting": {
      const setting = { ...st.setting, ...a.change };
      // Required sign-in needs a break-glass account first.
      if (setting.breakGlassId === null) setting.require = false;
      if (a.change.domains !== undefined) {
        setting.domains = parseDomains(a.change.domains.join(","));
      }
      return { ...s, sso: { ...st, setting } };
    }
    case "sso-start":
      return { ...s, sso: { ...st, flow: { nonce: a.nonce,
        origin: a.origin, account: null, result: null } } };
    case "sso-pick":
      if (st.flow === null || st.flow.result !== null) return s;
      return { ...s, sso: { ...st, flow: { ...st.flow,
        account: a.account } } };
    case "sso-result": {
      if (st.flow === null || st.flow.result !== null) return s;
      const d = a.decision;
      const entry = { seq: st.log.length + 1, on: a.on,
        origin: a.origin, account: a.account,
        outcome: d.ok ? "allowed" as const : "refused" as const,
        reason: d.ok ? null : d.reason,
        personId: d.ok ? d.personId : null };
      return { ...s, sso: { ...st, log: [...st.log, entry],
        flow: { ...st.flow, account: a.account, nonce: "",
          result: { ok: d.ok, reason: d.ok ? null : d.reason } } } };
    }
    case "sso-cancel":
      return { ...s, sso: { ...st, flow: null } };
  }
}
