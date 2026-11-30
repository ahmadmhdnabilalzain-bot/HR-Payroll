/**
 * Audit keys of the messaging channel and removal on request (24cw,
 * 24dc): words from fixed lists, a delivery reference, ids and counts.
 * Never a phone number, a name, an e-mail or a reason in free text.
 */
type Check = (v: unknown) => boolean;

const oneOf = (values: readonly string[]): Check => (v) =>
  typeof v === "string" && values.includes(v);

export const PRIVACY_AUDIT_CHECKS: Record<string, Check> = {
  msgChannel: oneOf(["demo", "messaging-app"]),
  msgKind: oneOf(["payslip-ready", "pay-paid", "leave-booked",
    "leave-declined", "test-notice"]),
  msgRef: (v) => typeof v === "string" && /^MSG-\d{4,}$/.test(v),
  msgState: oneOf(["queued", "delivered", "failed"]),
  optedIn: (v) => typeof v === "boolean",
  removalReason: oneOf(["left-company", "consent-withdrawn",
    "no-longer-needed", "other"]),
  removalVerdict: oneOf(["sign", "decline"]),
};
