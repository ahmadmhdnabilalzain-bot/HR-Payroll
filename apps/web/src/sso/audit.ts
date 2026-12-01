import type { AuditAddition } from "../demo/audit-state";
import type { SsoAction } from "./state";
import type { SsoReason } from "./flow";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

const REASON: Record<SsoReason, string> = {
  "state-mismatch": "state mismatch",
  "issuer-mismatch": "issuer not the configured one",
  "audience-mismatch": "sign-in made for another app",
  "claim-mismatch": "account does not match the claim",
  "domain-not-allowed": "domain not allowed",
  "not-mapped": "not mapped",
  disabled: "disabled",
};

/**
 * One trail line per action. Account e-mails are never copied in; the
 * line names the outcome and the reason, and the person when one signs
 * in or is refused.
 */
export function ssoAudit(a: SsoAction, make: Make,
  who: string): AuditAddition | null {
  const sub = (id: string, label: string, personId?: string | null):
    AuditAddition["subject"] => ({ kind: "sso", id, label,
      ...(personId === undefined ? {} : { personId }) });
  switch (a.type) {
    case "sso-setting":
      return make("sso.setting-changed", "access",
        sub("sso", "Company sign-in"),
        `${who} changed the company sign-in settings.`);
    case "sso-pick":
      return make("sso.account-picked", "access",
        sub("sso", "Company sign-in"),
        `${who} picked an account at the Demo identity provider.`);
    case "sso-cancel":
      return make("sso.idp-closed", "access",
        sub("sso", "Company sign-in"),
        `${who} closed the Demo identity provider without a decision.`);
    case "sso-start":
      return make("sso.test-started", "access",
        sub("sso", "Company sign-in"),
        `${who} started a sign-in through the Demo identity provider.`);
    case "sso-result": {
      const d = a.decision;
      if (d.ok) {
        return make("sso.sign-in-allowed", "access",
          sub("sso", "Company sign-in", d.personId),
          "A sign-in through the Demo identity provider was allowed.");
      }
      return make("sso.sign-in-refused", "access",
        sub("sso", "Company sign-in", null),
        "A sign-in through the Demo identity provider was refused: " +
          `${REASON[d.reason]}.`);
    }
    default: return null;
  }
}
