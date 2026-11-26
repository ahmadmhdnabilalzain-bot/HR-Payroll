import fc from "fast-check";
import {
  fils,
  GRATUITY_PACKS,
  previewRuleChange,
  type Fils,
} from "@payroll/engine";
import { describe, expect, it } from "vitest";
import type {
  RunSnapshot,
  SnapshotEmployee,
} from "../src/payroll/compute";
import { replayRun } from "../src/replay/compute";

const E = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const f = (n: number | bigint): Fils => fils(BigInt(n));
const MARCH = { year: 2026, month: 3 };

function emp(n: number, o: Partial<SnapshotEmployee> = {},
  basic = 1000000, housing = 400000): SnapshotEmployee {
  return { employeeId: E(n), name: `P${n}`, joiningDate: "2019-01-01",
    lastWorkingDate: null, workerClass: "expat-full-time",
    salaryVersion: 1, components: [
      { code: "basic", label: "Basic", amount: f(basic), sifBucket: "fixed" },
      ...(housing > 0 ? [{ code: "housing", label: "Housing",
        amount: f(housing), sifBucket: "housing" as const }] : [])],
    unpaidLeaveDays: 0, bank: null, labourPersonId: null, ...o };
}

const snap = (employees: SnapshotEmployee[],
  entries: RunSnapshot["entries"] = []): RunSnapshot =>
  ({ period: MARCH, employees, entries, reimbursements: [] });

const paidOf = (s: RunSnapshot, gross: number[]) =>
  s.employees.map((e, i) => ({ employeeId: e.employeeId,
    gross: f(gross[i]!) }));

const identity = { kind: "rule" as const, packId: "ae-payroll" as const,
  key: "overtimeUpliftBps", newValue: 2500 };

describe("replayRun", () => {
  it("replay_identity_change_zero_delta", () => {
    const s = snap([emp(1)]);
    const r = replayRun(s, paidOf(s, [1400000]), identity);
    const row = r.rows[0]!;
    expect(row.after!.gross - row.before!.gross).toBe(0n);
    expect(row.baselineMatchesPaid).toBe(true);
    expect(row.settlement.status).toBe("none");
  });

  it("replay_raise_full_month", () => {
    const s = snap([emp(1)]);
    const r = replayRun(s, paidOf(s, [1400000]), { kind: "raise",
      bps: 1000 });
    expect(r.rows[0]!.after!.gross).toBe(1540000n);
    expect(r.totals.after - r.totals.before).toBe(140000n);
    expect(r.rows[0]!.changedLines.length).toBe(2);
  });

  it("replay_raise_selected_only", () => {
    const s = snap([emp(1), emp(2)]);
    const r = replayRun(s, paidOf(s, [1400000, 1400000]), { kind: "raise",
      bps: 1000, employeeIds: [E(1)] });
    const d = r.rows.map((x) => x.after!.gross - x.before!.gross);
    expect(d).toEqual([140000n, 0n]);
  });

  it("replay_gratuity_change_matches_engine", () => {
    const leaver = emp(1, { lastWorkingDate: "2026-03-31" }, 400000, 0);
    const entry = { employeeId: E(1), unusedLeaveDays: 0,
      serviceUnpaidLeaveDays: 0 };
    const s = snap([leaver], [entry]);
    const change = { kind: "rule" as const, packId: "ae-gratuity" as const,
      key: "tier1DaysPerYear", newValue: 22 };
    const r = replayRun(s, paidOf(s, [400000]), change);
    const want = previewRuleChange({ gratuity: { joiningDate: "2019-01-01",
      lastWorkingDate: "2026-03-31", unpaidLeaveDays: 0,
      lastBasicMonthly: f(400000), workerClass: "expat-full-time" },
    unusedLeaveDays: 0 }, GRATUITY_PACKS, { packId: "ae-gratuity",
      key: "tier1DaysPerYear", newValue: 22 }).delta;
    const st = r.rows[0]!.settlement;
    expect(st.status).toBe("replayed");
    expect(st.after! - st.before!).toBe(want);
    expect(want).not.toBe(0n);
    expect(r.rows[0]!.after!.gross - r.rows[0]!.before!.gross).toBe(0n);
  });

  it("replay_not_replayed_codes", () => {
    const s = snap([emp(1, { workerClass: "uae-national" }),
      emp(2, { workerClass: "gcc-national" }),
      emp(3, { unpaidLeaveDays: 2 }), emp(4)]);
    const r = replayRun(s, paidOf(s, [1, 1, 1, 1400000]), identity);
    expect(r.rows.map((x) => x.code)).toEqual(["GPSSA_INPUT_NOT_STORED",
      "GCC_NATIONAL_NOT_MODELLED", "ABSENCE_DATES_NOT_STORED", null]);
    expect(r.totals).toEqual({ before: 1400000n, after: 1400000n,
      replayedCount: 1, notReplayedCount: 3 });
  });

  it("replay_partial_joiner_flags_mismatch", () => {
    const j = emp(1, { joiningDate: "2026-03-10" });
    const s = snap([j], [{ employeeId: E(1), componentOverrides: [
      { code: "basic", amount: "7419.35" },
      { code: "housing", amount: "2967.74" }] }]);
    const r = replayRun(s, paidOf(s, [1038709]), identity);
    expect(r.rows[0]!.status).toBe("replayed");
    expect(r.rows[0]!.baselineMatchesPaid).toBe(false);
  });

  it("replay_one_off_on_both_sides", () => {
    const s = snap([emp(1, {}, 1000000, 0)], [{ employeeId: E(1),
      oneOffs: [{ code: "bonus", label: "Bonus", amount: "500.00",
        sifBucket: "otherAllowances" }] }]);
    const id = replayRun(s, paidOf(s, [1050000]), identity).rows[0]!;
    expect(id.before!.gross).toBe(1050000n);
    expect(id.baselineMatchesPaid).toBe(true);
    const up = replayRun(s, paidOf(s, [1050000]), { kind: "raise",
      bps: 1000 }).rows[0]!;
    expect(up.after!.gross).toBe(1150000n);
  });

  it("totals are the sum of row deltas (property)", () => {
    fc.assert(fc.property(fc.array(fc.integer({ min: 100, max: 5_000_000 }),
      { minLength: 1, maxLength: 5 }), fc.integer({ min: 1, max: 10000 }),
    (basics, bps) => {
      const s = snap(basics.map((b, i) => emp(i + 1, {}, b, 0)));
      const r = replayRun(s, paidOf(s, basics), { kind: "raise", bps });
      const rows = r.rows.reduce((n, x) =>
        n + (x.after!.gross - x.before!.gross), 0n);
      expect(r.totals.after - r.totals.before).toBe(rows);
    }), { numRuns: 100 });
  });
});
