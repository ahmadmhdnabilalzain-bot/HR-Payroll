import type { MessageKey } from "../i18n/t";
import type { IdpAccountId, SsoReason } from "./flow";

/** Message keys for the demo identity provider's accounts and reasons. */
export const ACCOUNT_KEY: Record<IdpAccountId, MessageKey> = {
  mapped: "sso.accMapped", joiner: "sso.accJoiner",
  disabled: "sso.accDisabled", outsider: "sso.accOutsider",
};

export const REASON_KEY: Record<SsoReason, MessageKey> = {
  "state-mismatch": "sso.reasonState",
  "issuer-mismatch": "sso.reasonIssuer",
  "audience-mismatch": "sso.reasonAudience",
  "claim-mismatch": "sso.reasonClaim",
  "domain-not-allowed": "sso.reasonDomain",
  "not-mapped": "sso.reasonNotMapped",
  disabled: "sso.reasonDisabled",
};
