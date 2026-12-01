/**
 * Example bodies for the security routes. All invented: the networks are
 * documentation ranges (RFC 5737 / 5737 test nets), the names fictional.
 */
const FROM_MS = 1796068800000; // 2026-12-01T00:00:00+04:00
const TO_MS = 1796673600000; // 2026-12-08T00:00:00+04:00

const seat = {
  id: "sup-example-1",
  scopes: ["reports-read"],
  fromMs: FROM_MS,
  toMs: TO_MS,
  grantedBy: "HR manager",
  supportName: "Demo Support Engineer",
  supportEmail: "support.demo@example.com",
  revokedAt: null,
  status: "scheduled",
};

const entry = {
  at: FROM_MS,
  seatId: "sup-example-1",
  scope: "reports-read",
  route: "pay.run",
  outcome: "refused",
  reason: "PAY_NEVER",
};

export const SECURITY_EXAMPLES: Readonly<Record<string, unknown>> = {
  IpAllowListView: {
    enabled: false,
    entries: [{ cidr: "10.20.0.0/24", label: "Head office" }],
    version: 0,
    updatedBy: null,
    updatedAt: null,
  },
  IpCheckResponse: {
    allowed: true,
    address: "10.20.0.15",
    matchedLabel: "Head office",
  },
  SmsCodeSendResponse: {
    challengeId: "chl-example-1",
    resendAfterSeconds: 30,
    expiresInSeconds: 300,
  },
  SmsCodeVerifyResponse: { ok: true, attemptsLeft: 5 },
  SmsSignInSettings: { enabled: false },
  SignInPhoneView: {
    userId: "00000000-0000-4000-8000-0000000000a1",
    maskedPhone: "*******567",
  },
  SupportSeat: seat,
  SupportSeatList: { seats: [seat] },
  SupportAccessLogEntry: entry,
  SupportAccessLogList: { entries: [entry] },
  SupportOpenResponse: { allowed: false, reason: "PAY_NEVER" },
};
