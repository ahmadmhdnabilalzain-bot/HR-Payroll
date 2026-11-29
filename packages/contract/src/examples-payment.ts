const ID = "7b1e0f84-0000-4000-8000-000000000c01";
const AT = "2026-11-30T08:00:00.000Z";

/** One valid example per payment channel response schema. */
export const PAYMENT_EXAMPLES: Record<string, unknown> = {
  PaymentChannelSetting: { configured: true, id: "sandbox",
    name: "Demo channel", rejectLines: [2], fundsShort: false,
    simulated: true, referenceTyped: false, setAt: AT },
  PaymentSend: { payRunId: ID, fileId: ID, fileName: "example.sif",
    channel: "sandbox", simulated: true, reference: "SBX-0123ABCD",
    state: "accepted", fileHash: "0123456789abcdef".repeat(4), count: 2,
    total: "300.00", submittedBy: ID, submittedAt: AT,
    lines: [{ line: 1, amount: "100.00", state: "paid", reason: "" },
      { line: 2, amount: "200.00", state: "rejected",
        reason: "demo-rule" }],
    final: true, funds: "confirmed" },
};
