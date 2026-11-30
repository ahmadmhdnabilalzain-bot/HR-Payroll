import { BUILTIN_RULES, evaluateRule, fils } from "@payroll/engine";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { inputOf } from "../src/ledger/outbox";
import {
  owesSettlement,
  settlementPayload,
} from "../src/ledger/payroll-events";
import { computePayRun } from "../src/payroll/compute";
import { toWirePayslip } from "../src/payroll/payslips";
import type { RunSnapshot } from "../src/payroll/run-types";
import { EMPTY_INPUTS } from "../src/payroll/run-types";

/**
 * A leaver's leave pay is owed whatever the gratuity outcome: a UAE
 * national (gratuity not applicable) and a leaver under the minimum
 * service (not eligible) still get the cash value of unused leave
 * (Decree-Law 33 of 2021 Art 29(9); Executive Regulation Art 19(2)).
 * The books and the payslip agree (LEDGER 24bo).
 */
const rule = BUILTIN_RULES.find((r) => r.id === "final-settlement")!;

const leaver = (workerClass: string, joining: string, basic: bigint,
  days: number) => ({
  employeeId: "00000000-0000-4000-8000-0000000000e1", name: "L",
  joiningDate: joining, lastWorkingDate: "2026-10-20",
  workerClass: workerClass as "expat-full-time", salaryVersion: 1,
  unpaidLeaveDays: 0, labourPersonId: "00000000000001",
  bank: { routingCode: "803320101", iban: "AE070331234567890123456" },
  components: [{ code: "basic", label: "B", amount: fils(basic),
    sifBucket: "fixed" as const }],
  inputs: { ...EMPTY_INPUTS, serviceUnpaidLeaveDays: 0 },
  entry: { employeeId: "00000000-0000-4000-8000-0000000000e1",
    unusedLeaveDays: days, serviceUnpaidLeaveDays: 0 } });

function slips(e: ReturnType<typeof leaver>) {
  const { entry, ...emp } = e;
  const s: RunSnapshot = { period: { year: 2026, month: 10 },
    employees: [emp], entries: [entry], reimbursements: [],
    timeInputs: "timesheets" };
  const out = computePayRun(s);
  expect(out.problems).toEqual([]);
  return out.payslips.map((p) => toWirePayslip(p.employeeId, "run", p));
}

describe("leave pay of a leaver is owed whatever the gratuity outcome", () => {
  it("a UAE national: gratuity not applicable, leave pay is booked", () => {
    const ps = slips(leaver("uae-national", "2019-01-01", 1_200_000n, 10));
    const s = ps[0]!.settlement!;
    expect(s.status).toBe("computed");
    if (s.status !== "computed") return;
    expect(s.outcome).not.toBe("paid");
    expect(s.leavePay).toBe("4000.00");
    expect(owesSettlement(s)).toBe(true);
    const payload = settlementPayload(ps);
    expect(payload).not.toBeNull();
    const ev = evaluateRule(rule, inputOf("final-settlement", payload!));
    expect(ev.ok).toBe(true);
    if (ev.ok) {
      const credit = ev.lines.filter((l) => l.accountCode === "2110")
        .reduce((n, l) => n + l.credit, 0n);
      expect(credit).toBe(400_000n);
    }
  });

  it("an expat under the minimum service: not eligible, leave pay booked",
    () => {
      const ps = slips(leaver("expat-full-time", "2026-03-01", 1_200_000n,
        10));
      const s = ps[0]!.settlement!;
      expect(s.status === "computed" && s.outcome).toBe("not-eligible");
      expect(owesSettlement(s)).toBe(true);
      expect(settlementPayload(ps)).not.toBeNull();
    });

  it("no unused leave and no gratuity: nothing is posted", () => {
    const ps = slips(leaver("uae-national", "2019-01-01", 1_200_000n, 0));
    expect(owesSettlement(ps[0]!.settlement)).toBe(false);
    expect(settlementPayload(ps)).toBeNull();
  });

  it("the booked amount is the payslip's settlement total (property)",
    () => {
      fc.assert(fc.property(fc.integer({ min: 100_000, max: 5_000_000 }),
        fc.integer({ min: 0, max: 60 }), (basic, days) => {
          const ps = slips(leaver("uae-national", "2019-01-01",
            BigInt(basic), days));
          const s = ps[0]!.settlement!;
          if (s.status !== "computed") return;
          const p = settlementPayload(ps);
          if (parseFloat(s.total) === 0) {
            expect(p).toBeNull();
            return;
          }
          const net = p!.groups.find((g) => g.department === null)!
            .terms["settlement.net"];
          expect(net).toBe(s.total.replace(".", "").replace(/^0+(?=\d)/, ""));
        }), { numRuns: 60, seed: 7 });
    });
});
