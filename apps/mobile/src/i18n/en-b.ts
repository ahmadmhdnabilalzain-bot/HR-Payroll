import type { Msg } from "./types";

/** Job-screen strings, group b (English). */
export const enB = {
  "approvals.signOff": "Sign off",
  "approvals.signingOff": "Signing off...",
  "approvals.signedOff": "Signed off",
  "approvals.confirmed": "{outcome}: {title}",
  "expiries.expired": "Expired",
} as const satisfies Record<string, Msg>;
