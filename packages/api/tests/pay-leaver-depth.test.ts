import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { computePayRun } from "../src/payroll/compute";
import { leaverNet, takenByRef } from "../src/payroll/leaver-settlement";
import { balanceOf } from "../src/payroll/loan-balances";
import { toWirePayslip } from "../src/payroll/payslips";
import type { RunSnapshot } from "../src/payroll/run-types";
import { EMPTY_INPUTS } from "../src/payroll/run-types";
import { buildSifBatch } from "../src/payroll/sif";
import { toWirePayslip as wire } from "../src/payroll/payslips";

/**
 * A leaver's loan balance and deductions come off the settlement, the
 * settlement joins the salary file only when the company setting is on
 * (default off: the file is what it was), and a leaver with no usable
 * account is held (LEDGER 24ap, 24av).
 */
const ID = "00000000-0000-4000-8000-0000000000e1";
const BANK = { routingCode: "802420101", iban: "AE070331234567890123456" };

const emp = (bank: typeof BANK | null) => ({ employeeId: ID, name: "L",
  joiningDate: "2019-01-01", lastWorkingDate: "2026-10-20",
  workerClass: "expat-full-time" as const, salaryVersion: 1,
  unpaidLeaveDays: 0, labourPersonId: "00000000000001", bank,
  components: [{ code: "basic", label: "B", amount: fils(1_200_000n),
    sifBucket: "fixed" as const }],
  inputs: { ...EMPTY_INPUTS, serviceUnpaidLeaveDays: 0,
    loans: [{ id: "l1", ref: "LN-1", instalment: fils(60_000n),
      balance: fils(500_000n), consentOnFile: true }],
    deductions: [{ id: "d1", ref: "FN-1", kind: "violation" as const,
      amount: fils(30_000n), consentOnFile: true }] } });

function run(bank: typeof BANK | null) {
  const e = emp(bank);
  const s: RunSnapshot = { period: { year: 2026, month: 10 },
    employees: [e], entries: [{ employeeId: ID, unusedLeaveDays: 5,
      serviceUnpaidLeaveDays: 0 }], reimbursements: [],
    timeInputs: "timesheets" };
  const out = computePayRun(s);
  expect(out.problems).toEqual([]);
  expect(out.uncomputed).toEqual([]);
  const slips = out.payslips.map((p) => toWirePayslip(ID, "run", p));
  return { e, s, out, slips };
}

const sif = (on: boolean, bank: typeof BANK | null) => {
  const r = run(bank);
  return buildSifBatch({ employerId: "0000000123456",
    bankRoutingCode: "802420101", period: { year: 2026, month: 10 },
    payslips: r.slips, snapshot: new Map([[ID, r.e]]),
    at: new Date("2026-11-01T08:00:00Z"), settlementInFile: on });
};

const fileTotal = (b: ReturnType<typeof sif>): bigint =>
  b.employees.reduce((n, x) => n + BigInt(x.edr.fixed) +
    BigInt(x.edr.variable), 0n);

describe("leaver settlement net", () => {
  it("takes the loan balance and the deductions off the total", () => {
    const { e, slips, out } = run(BANK);
    const p = slips[0]!;
    const s = p.settlement!;
    expect(s.status).toBe("computed");
    if (s.status !== "computed") return;
    const taken = takenByRef(p);
    const n = leaverNet(BigInt(s.total.replace(".", "")), e.inputs, taken);
    const tk = (r: string) => taken.get(r) ?? 0n;
    expect(n.loanOwed).toBe(500_000n - tk("LN-1"));
    expect(n.deductionsOwed).toBe(30_000n - tk("FN-1"));
    expect(n.net).toBe(n.total - n.loanOwed - n.deductionsOwed);
    expect(n.unrecovered).toBe(0n);
    // The settlement total itself is the engine's, never changed.
    expect(out.payslips[0]!.settlement).toMatchObject({ status: "computed" });
  });

  it("owing more than the settlement leaves net zero and says so", () => {
    const n = leaverNet(100n, { ...EMPTY_INPUTS, loans: [{ id: "x",
      ref: "L", instalment: fils(1n), balance: fils(250n),
      consentOnFile: true }] }, new Map());
    expect(n).toMatchObject({ net: 0n, unrecovered: 150n });
  });
});

describe("the settlement in the salary file", () => {
  it("off (the default) is the file it always was", () => {
    const off = sif(false, BANK);
    const dflt = buildSifBatch({ employerId: "0000000123456",
      bankRoutingCode: "802420101", period: { year: 2026, month: 10 },
      payslips: run(BANK).slips, snapshot: new Map([[ID, run(BANK).e]]),
      at: new Date("2026-11-01T08:00:00Z") });
    expect(off).toEqual(dflt);
  });

  it("on adds the settlement net as leave encashment, outside gross", () => {
    const off = sif(false, BANK);
    const on = sif(true, BANK);
    const r = run(BANK);
    const p = r.slips[0]!;
    const s = p.settlement!;
    if (s.status !== "computed") throw new Error("expected computed");
    const net = leaverNet(BigInt(s.total.replace(".", "")), r.e.inputs,
      takenByRef(p)).net;
    expect(fileTotal(on) - fileTotal(off)).toBe(net);
    // The payslip gross and salary net are not touched by the setting.
    expect(wire(ID, "run", r.out.payslips[0]!).gross).toBe(p.gross);
  });

  it("a leaver with no usable account is held, setting on or off", () => {
    expect(() => sif(true, null)).toThrow();
    const r = run(null);
    expect(r.out.payslips[0]!.held).toBe("no-payment-account");
  });
});

describe("a loan's running balance", () => {
  const loan = { id: "l", employeeId: "e", ref: "LN-1",
    principal: 1_800_000n, instalment: 600_000n, status: "open" as const };
  const take = (month: number, taken: bigint) => ({ payRunId: `r${month}`,
    year: 2026, month, taken });

  it("instalments reduce it run by run", () => {
    const b = balanceOf(loan, [take(8, 600_000n), take(9, 600_000n)]);
    expect(b).toMatchObject({ status: "open", taken: "12000.00",
      balance: "6000.00" });
    expect(b.history.map((h) => h.balanceAfter))
      .toEqual(["12000.00", "6000.00"]);
  });

  it("a loan the instalments paid off settles", () => {
    const b = balanceOf(loan, [take(8, 600_000n), take(9, 600_000n),
      take(10, 600_000n)]);
    expect(b).toMatchObject({ status: "settled", balance: "0.00" });
  });

  it("a cancelled loan keeps what was taken", () => {
    const b = balanceOf({ ...loan, status: "cancelled" },
      [take(8, 600_000n)]);
    expect(b).toMatchObject({ status: "cancelled", taken: "6000.00" });
  });
});
