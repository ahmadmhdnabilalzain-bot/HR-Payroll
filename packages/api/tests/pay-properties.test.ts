import type { Payslip } from "@payroll/contract";
import {
  calculateRunPayslip,
  fils,
  type DeductionKind,
} from "@payroll/engine";
import { payslipToSifEmployee } from "@payroll/wps";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { toMoney } from "../src/db/money";
import { computePayRun, inPeriod } from "../src/payroll/compute";
import { applyOvertimePolicy, DEFAULT_POLICY } from "../src/payroll/policy";
import { engineInputOf } from "../src/payroll/run-input";
import { runTotals } from "../src/payroll/run-totals";
import {
  EMPTY_INPUTS,
  type RunSnapshot,
  type SnapshotEmployee,
} from "../src/payroll/run-types";
import { inFile, sifBuckets } from "../src/payroll/sif";
import { toWirePayslip } from "../src/payroll/payslips";

/**
 * Properties of the computation on random people (fixed seed, so a
 * failure reproduces): totals add up, the net never goes negative, a
 * line is rounded once, held pay stays out of the file, and the file
 * pays the net.
 */
const SEED = 20261129;
const PERIOD = { year: 2026, month: 10 };
const DAYS = Array.from({ length: 31 }, (_, i) =>
  `2026-10-${String(i + 1).padStart(2, "0")}`);
const money = (max: bigint, min = 0n) =>
  fc.bigInt({ min, max }).map((v) => fils(v));
const KINDS: DeductionKind[] = ["overpayment", "violation", "damage",
  "court-debt", "scheme"];

const person = fc.record({
  basic: money(5_000_000n, 1n),
  housing: money(3_000_000n),
  other: money(500_000n),
  national: fc.boolean(),
  joinDay: fc.integer({ min: 0, max: 20 }),
  unpaid: fc.uniqueArray(fc.integer({ min: 0, max: 30 }), { maxLength: 8 }),
  overtime: fc.uniqueArray(fc.integer({ min: 0, max: 30 }),
    { maxLength: 4 }),
  loan: fc.option(fc.record({ instalment: money(2_000_000n, 1n),
    balance: money(20_000_000n, 1n) }), { nil: null }),
  deductions: fc.array(fc.record({
    kind: fc.constantFrom(...KINDS),
    amount: money(3_000_000n, 1n) }), { maxLength: 3 }),
  bank: fc.boolean(),
  /** A leaver: the last working day (an offset from the join day). */
  leaveAfter: fc.option(fc.integer({ min: 0, max: 30 }), { nil: null }),
});
function build(p: {
  basic: bigint; housing: bigint; other: bigint; national: boolean;
  joinDay: number; unpaid: number[]; overtime: number[];
  loan: { instalment: bigint; balance: bigint } | null;
  deductions: { kind: DeductionKind; amount: bigint }[]; bank: boolean;
  leaveAfter?: number | null;
}, n: number): SnapshotEmployee {
  const join = DAYS[p.joinDay]!;
  const last = p.leaveAfter === null || p.leaveAfter === undefined ? 30
    : Math.min(30, p.joinDay + p.leaveAfter);
  const ot = p.overtime.filter((d) => !p.unpaid.includes(d) && d <= last);
  return { employeeId: `00000000-0000-4000-8000-${String(n)
    .padStart(12, "0")}`, name: `P${n}`, joiningDate: join,
  lastWorkingDate: p.leaveAfter === null || p.leaveAfter === undefined
    ? null : DAYS[last]!,
  workerClass: p.national ? "uae-national" : "expat-full-time",
  salaryVersion: 1, unpaidLeaveDays: p.unpaid.length,
  components: [
    { code: "basic", label: "Basic", amount: fils(p.basic),
      sifBucket: "fixed" },
    { code: "housing", label: "Housing", amount: fils(p.housing),
      sifBucket: "housing" },
    { code: "phone", label: "Phone", amount: fils(p.other),
      sifBucket: "otherAllowances" }],
  bank: p.bank ? { routingCode: "803320101",
    iban: "AE070331234567890123456" } : null,
  labourPersonId: "00000000000001",
  inputs: { ...EMPTY_INPUTS,
    terms: { probationEndDate: null, normalHoursPerDay: 8,
      shiftWorker: false },
    absences: p.unpaid.filter((d) => d >= p.joinDay && d <= last).map((d) =>
      ({ date: DAYS[d]!, kind: "unpaid" as const })),
    overtime: ot.filter((d) => d >= p.joinDay).map((d) => ({
      date: DAYS[d]!, minutes: 90, nightMinutes: 0 })),
    loans: p.loan === null ? [] : [{ id: "l1", ref: "LN-1",
      instalment: fils(p.loan.instalment), balance: fils(p.loan.balance),
      consentOnFile: true }],
    deductions: p.deductions.map((d, i) => ({ id: `d${i}`,
      ref: `D-${i}`, kind: d.kind, amount: fils(d.amount),
      consentOnFile: true })) } };
}

/** A leaver needs the settlement inputs entered, as in a real run. */
const run = (ps: Parameters<typeof build>[0][]): RunSnapshot => {
  const employees = ps.map(build);
  return { period: PERIOD, employees,
    entries: employees.filter((e) => e.lastWorkingDate !== null).map((e) =>
      ({ employeeId: e.employeeId, unusedLeaveDays: 0,
        serviceUnpaidLeaveDays: 0 })),
    reimbursements: [], timeInputs: "timesheets" };
};

const people = fc.array(person, { minLength: 1, maxLength: 12 });
const cfg = { numRuns: 150, seed: SEED };

describe("pay run properties (fixed seed)", () => {
  it("sum of lines = gross; net = gross - deductions, never below 0",
    () => {
      fc.assert(fc.property(people, (ps) => {
        const out = computePayRun(run(ps));
        expect(out.problems).toEqual([]);
        for (const p of out.payslips) {
          const lines = p.lines.reduce((n, l) => n + l.amount, 0n);
          expect(p.gross).toBe(lines);
          const d = p.deductions.reduce((n, l) => n + l.amount, 0n);
          expect(p.totalDeductions).toBe(d);
          expect(p.salaryNet).toBe(p.gross - p.totalDeductions);
          expect(p.salaryNet >= 0n).toBe(true);
          // What came off pay never exceeds what was earned in wages.
          expect(p.totalDeductions <= p.gross).toBe(true);
        }
        expect(out.gross).toBe(out.payslips.reduce((n, p) => n + p.gross,
          0n));
      }), cfg);
    });

  it("run totals add up and held pay is outside the file", () => {
    fc.assert(fc.property(people, (ps) => {
      const s = run(ps);
      const out = computePayRun(s);
      const t = runTotals(out.payslips);
      const held = out.payslips.filter((p) => p.held !== null);
      expect(t.net).toBe(out.payslips.reduce((n, p) => n + p.salaryNet,
        0n));
      expect(t.heldCount).toBe(held.length);
      expect(t.heldNet).toBe(held.reduce((n, p) => n + p.salaryNet, 0n));
      expect(t.fileNet).toBe(t.net - t.heldNet);
      expect(t.net).toBe(t.gross - t.totalDeductions);
      // The file: only people with an account, paying exactly the net.
      const wire = out.payslips.map((p) => toWirePayslip(p.employeeId,
        "run", p));
      const snap = new Map(s.employees.map((e) => [e.employeeId, e]));
      const inside = inFile(wire, snap);
      expect(inside.length).toBe(out.payslips.length - held.length);
      const paid = inside.reduce((n, w) => {
        const b = sifBuckets(w);
        return n + Object.values(b).reduce((a, x) => a + x, 0n);
      }, 0n);
      expect(fils(paid)).toBe(t.fileNet);
    }), cfg);
  });

  it("the file's buckets equal packages/wps on the engine payslip", () => {
    fc.assert(fc.property(person, (p) => {
      const s = run([p]);
      const e = s.employees[0]!;
      const r = calculateRunPayslip(engineInputOf(e, PERIOD, undefined));
      const wire: Payslip = toWirePayslip("p", "r",
        computePayRun(s).payslips[0]!);
      const b = sifBuckets(wire);
      const sif = payslipToSifEmployee(r.value, { personId: "1",
        routingCode: "803320101", account: "AE070331234567890123456" });
      expect(fils(b.fixed)).toBe(sif.edr.fixed);
      expect(fils(Object.entries(b).filter(([k]) => k !== "fixed")
        .reduce((n, [, v]) => n + v, 0n))).toBe(sif.edr.variable);
    }), cfg);
  });

  it("each salary line is the monthly amount rounded once", () => {
    fc.assert(fc.property(person, (p) => {
      const s = run([p]);
      const e = s.employees[0]!;
      const out = computePayRun(s);
      const unpaid = e.inputs!.absences.length;
      const last = e.lastWorkingDate === null ? 31
        : Number(e.lastWorkingDate.slice(8));
      const employed = last - p.joinDay;
      const paidHalves = BigInt(2 * employed - 2 * unpaid);
      for (const l of out.payslips[0]!.lines.filter((x) =>
        x.kind === "recurring" && !x.traceId.startsWith("earn.overtime"))) {
        const monthly = e.components.find((c) => c.code === l.code)!.amount;
        // Half up on the exact fraction: 62 * line within [num - 31, + 31].
        const exact = monthly * paidHalves;
        expect(l.amount * 62n * 2n).toBeGreaterThanOrEqual(exact * 2n - 62n);
        expect(l.amount * 62n * 2n).toBeLessThanOrEqual(exact * 2n + 62n);
      }
    }), cfg);
  });

  it("is deterministic: the same records give the same run", () => {
    fc.assert(fc.property(people, (ps) => {
      const j = (x: unknown) => JSON.stringify(x, (_k, v) =>
        typeof v === "bigint" ? v.toString() : v);
      expect(j(computePayRun(run(ps)))).toBe(j(computePayRun(run(ps))));
    }), cfg);
  });

  it("people outside the period are never paid", () => {
    const e = build({ basic: 1n, housing: 0n, other: 0n, national: false,
      joinDay: 0, unpaid: [], overtime: [], loan: null, deductions: [],
      bank: true }, 3);
    expect(inPeriod(e, { year: 2026, month: 9 })).toBe(false);
    expect(inPeriod(e, PERIOD)).toBe(true);
    expect(computePayRun({ period: { year: 2026, month: 9 },
      employees: [e], entries: [], reimbursements: [] }).payslips)
      .toEqual([]);
  });
});

describe("payroll policy on overtime", () => {
  const entries = fc.uniqueArray(fc.record({
    date: fc.constantFrom(...DAYS), minutes: fc.integer({ min: 1,
      max: 600 }), nightMinutes: fc.integer({ min: 0, max: 120 }) })
    .map((e) => ({ ...e, nightMinutes: Math.min(e.nightMinutes,
      e.minutes) })), { maxLength: 10,
    selector: (e) => e.date });
  const policy = fc.record({ overtimeMinMinutes: fc.integer({ min: 0,
    max: 120 }), overtimeRoundMinutes: fc.constantFrom(1, 5, 15, 30, 60),
  overtimeRounding: fc.constantFrom("down" as const, "nearest" as const,
    "up" as const) });

  it("the default policy changes nothing", () => {
    fc.assert(fc.property(entries, (es) => {
      expect(applyOvertimePolicy(es, DEFAULT_POLICY)).toEqual(es);
      expect(applyOvertimePolicy(es)).toEqual(es);
    }), cfg);
  });

  it("applies the threshold, then the rounding, once", () => {
    fc.assert(fc.property(entries, policy, (es, p) => {
      const out = applyOvertimePolicy(es, p);
      for (const o of out) {
        const src = es.find((e) => e.date === o.date)!;
        expect(src.minutes >= p.overtimeMinMinutes).toBe(true);
        expect(o.minutes % p.overtimeRoundMinutes).toBe(0);
        expect(o.nightMinutes <= o.minutes).toBe(true);
        const d = o.minutes - src.minutes;
        if (p.overtimeRounding === "down") expect(d <= 0).toBe(true);
        if (p.overtimeRounding === "up") expect(d >= 0).toBe(true);
        expect(Math.abs(d) <= p.overtimeRoundMinutes).toBe(true);
      }
      expect(out.length <= es.length).toBe(true);
    }), cfg);
  });

  it("an under-threshold day is not counted", () => {
    const out = applyOvertimePolicy([{ date: DAYS[0]!, minutes: 29,
      nightMinutes: 0 }, { date: DAYS[1]!, minutes: 30, nightMinutes: 0 }],
    { overtimeMinMinutes: 30, overtimeRoundMinutes: 1,
      overtimeRounding: "nearest" });
    expect(out.map((o) => o.date)).toEqual([DAYS[1]]);
  });

  it("is applied to the run's overtime pay", () => {
    const e = build({ basic: 3_000_000n, housing: 0n, other: 0n,
      national: false, joinDay: 0, unpaid: [], overtime: [1],
      loan: null, deductions: [], bank: true }, 4);
    const base: RunSnapshot = { period: PERIOD, employees: [e],
      entries: [], reimbursements: [], timeInputs: "timesheets" };
    const pay = (s: RunSnapshot) => computePayRun(s).payslips[0]!.gross;
    const off = pay({ ...base, policy: { ...DEFAULT_POLICY,
      overtimeMinMinutes: 120, version: 1 } });
    expect(off).toBe(pay({ ...base, employees: [{ ...e, inputs: {
      ...e.inputs!, overtime: [] } }] }));
    expect(pay(base) > off).toBe(true);
    expect(toMoney(off)).toMatch(/^\d+\.\d{2}$/);
  });
});

