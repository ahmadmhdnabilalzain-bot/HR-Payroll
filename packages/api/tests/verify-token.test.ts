import { describe, expect, it } from "vitest";
import {
  formatToken,
  parseToken,
  sealBody,
  sealMessage,
} from "../src/verify/token";

const C = "00000000-0000-4000-8000-0000000000c1";
const P = "00000000-0000-4000-8000-000000000092";
const SIG = new Uint8Array(64).fill(7);
const good = formatToken("0123456789abcdef", C, P, SIG);

describe("verification token", () => {
  it("parses a well-formed token", () => {
    expect(parseToken(good)).toEqual({ kid: "0123456789abcdef",
      companyId: C, payslipId: P, sig: SIG });
    expect(good.length).toBeLessThan(200);
  });
  it("refuses near misses", () => {
    for (const bad of [good.replace("v1.", "v2."),
      good.replace("0123456789abcdef", "0123456789abcde"), `${good}.x`,
      `${good}=`, good.replace(C, "not-a-uuid-at-all-not-a-uuid-at-all1"),
      good.slice(0, -1)]) {
      expect(parseToken(bad), bad).toBeNull();
    }
  });
  it("seals the same message for the same inputs", () => {
    expect(sealMessage(C, P, "a".repeat(64), "2026-03-01T00:00:00.000Z"))
      .toEqual(sealMessage(C, P, "a".repeat(64),
        "2026-03-01T00:00:00.000Z"));
  });
  it("seal body drops the name and the verification link", () => {
    const body = sealBody({ id: P, payRunId: P, employeeId: P,
      employeeName: "Name", period: { year: 2026, month: 3 },
      lines: [{ code: "basic", label: "Basic", amount: "1.00",
        sifBucket: "fixed", kind: "recurring", traceId: "pay.basic" }],
      gross: "1.00", net: "1.00", notComputed: [], settlement: null,
      trace: [], reimbursements: [], reimbursementTotal: "0.00",
      salaryNet: "1.00", reimbursementNote: null,
      verificationUrl: "https://x#y" }) as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual(["employeeId", "gross", "id",
      "lines", "net", "payRunId", "period"]);
    expect(JSON.stringify(body)).not.toContain("Basic");
  });
});
