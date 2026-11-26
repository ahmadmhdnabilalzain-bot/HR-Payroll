import fc from "fast-check";
import { fils, type Fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import {
  evaluateGate,
  gateStatus,
  type GateInput,
} from "../src/gate/checks";
import type { GateEmployee } from "../src/gate/variance";

const H = "1".repeat(64);
const E = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const f = (n: bigint | number): Fils => fils(BigInt(n));

function emp(n: number, o: Partial<GateEmployee> = {}): GateEmployee {
  return { employeeId: E(n), salaryVersion: 2, currentSalaryVersion: 2,
    joiner: false, leaver: false, unpaidLeaveDays: 0,
    currentUnpaidLeaveDays: 0, gross: f(500000), recurringBasic: f(400000),
    recurringTotal: f(500000), overrideCodes: [], oneOffCodes: [], ...o };
}

function input(o: Partial<GateInput> = {}): GateInput {
  const current = o.current ?? [emp(1)];
  return { runId: E(9), inputHash: H, current,
    previous: current.map((c) => ({ employeeId: c.employeeId,
      gross: c.gross, salaryVersion: c.salaryVersion })),
    addedAfterRun: [], wpsSettingsMissing: false, bankMissing: [],
    sifFindings: [], pendingLeave: [], pendingClaimCount: 0,
    contracts: current.map((c) => ({ employeeId: c.employeeId,
      basic: c.recurringBasic, total: c.recurringTotal })),
    ibanGroups: current.map((c) => [c.employeeId]), acks: [], ...o };
}

const codes = (i: GateInput) => evaluateGate(i).findings.map((x) => x.code);

describe("evaluateGate", () => {
  it("gate_explains_salary_change", () => {
    const cur = emp(1, { salaryVersion: 3, currentSalaryVersion: 3,
      gross: f(520000) });
    const g = evaluateGate(input({ current: [cur], previous: [
      { employeeId: E(1), gross: f(500000), salaryVersion: 2 }] }));
    const v = g.findings.find((x) => x.code === "VARIANCE_EXPLAINED")!;
    expect(v.causes).toEqual(["SALARY_CHANGED"]);
    expect(v.severity).toBe("info");
  });

  it("gate_unexplained_variance_is_review", () => {
    const g = evaluateGate(input({ current: [emp(1, { gross: f(510000) })],
      previous: [{ employeeId: E(1), gross: f(500000), salaryVersion: 2 }],
    }));
    const v = g.findings.find((x) => x.code === "VARIANCE_UNEXPLAINED")!;
    expect(v.severity).toBe("review");
    expect(gateStatus(g.findings)).toBe("needs-review");
  });

  it("gate_total_variance_threshold", () => {
    const prev = [{ employeeId: E(1), gross: f(100000), salaryVersion: 2 }];
    const at = (g: number) => evaluateGate(input({
      current: [emp(1, { gross: f(g), oneOffCodes: ["bonus"] })],
      previous: prev })).findings.find((x) =>
      x.code === "TOTAL_VARIANCE_HIGH");
    expect(at(110000)).toBeUndefined();
    expect(at(110001)?.detail.bps).toBe("1000");
    expect(at(110001)?.severity).toBe("review");
  });

  it("gate_first_run_not_blocked", () => {
    const g = evaluateGate(input({ previous: null }));
    expect(gateStatus(g.findings)).toBe("clear");
    expect(g.checksNotRun).toEqual(["variance"]);
    expect(codes(input({ previous: null }))).toEqual(["NO_PREVIOUS_RUN"]);
  });

  it("gate_wps_errors_block", () => {
    const g = evaluateGate(input({ current: [emp(1), emp(2)],
      bankMissing: [E(2), E(1)] }));
    const w = g.findings.filter((x) =>
      x.code === "WPS_BANK_DETAILS_MISSING");
    expect(w.length).toBe(1);
    expect(w[0]!.employeeIds).toEqual([E(1), E(2)]);
    expect(gateStatus(g.findings)).toBe("blocked");
  });

  it("WPS settings missing blocks; warnings review, routing is info", () => {
    expect(gateStatus(evaluateGate(input({ wpsSettingsMissing: true }))
      .findings)).toBe("blocked");
    const g = evaluateGate(input({ sifFindings: [
      { code: "IBAN_CHECKSUM", severity: "warning" },
      { code: "IBAN_CHECKSUM", severity: "warning" },
      { code: "ROUTING_UNKNOWN", severity: "warning" },
      { code: "TOTAL_MISMATCH", severity: "error" }] }));
    expect(g.findings.map((x) => [x.code, x.severity,
      x.detail.findingCode])).toEqual([
      ["WPS_WARNING", "review", "IBAN_CHECKSUM"],
      ["WPS_WARNING", "info", "ROUTING_UNKNOWN"],
      ["WPS_ERROR", "error", "TOTAL_MISMATCH"]]);
  });

  it("gate_duplicate_iban_groups", () => {
    const g = evaluateGate(input({ current: [emp(1), emp(2), emp(3)],
      ibanGroups: [[E(1), E(3)], [E(2)]] }));
    const d = g.findings.filter((x) => x.code === "DUPLICATE_BANK_ACCOUNT");
    expect(d.map((x) => x.employeeIds)).toEqual([[E(1), E(3)]]);
    expect(JSON.stringify(g)).not.toContain("AE");
  });

  it("gate_contract_mismatch_ignores_overrides", () => {
    const cur = emp(1, { overrideCodes: ["basic"], recurringBasic: f(400000),
      recurringTotal: f(550000) });
    const g = evaluateGate(input({ current: [cur], contracts: [
      { employeeId: E(1), basic: f(400000), total: f(500000) }] }));
    const m = g.findings.filter((x) => x.code === "CONTRACT_MISMATCH");
    expect(m.map((x) => x.detail.fields)).toEqual(["total"]);
  });

  it("a missing contract figure is info and listed as not run", () => {
    const g = evaluateGate(input({ contracts: [] }));
    expect(codes(input({ contracts: [] }))).toEqual(
      ["CONTRACT_FIGURE_MISSING"]);
    expect(g.checksNotRun).toEqual([`contract:${E(1)}`]);
    expect(gateStatus(g.findings)).toBe("clear");
  });

  it("pending leave, claims and changed inputs", () => {
    const g = evaluateGate(input({ current: [emp(1, {
      currentSalaryVersion: 3, currentUnpaidLeaveDays: 1 })],
    addedAfterRun: [E(5)], pendingLeave: [{ employeeId: E(1) },
      { employeeId: E(7) }], pendingClaimCount: 2 }));
    expect(g.findings.map((x) => [x.code, x.severity])).toEqual([
      ["EMPLOYEE_ADDED_AFTER_RUN", "error"],
      ["SALARY_CHANGED_AFTER_RUN", "review"],
      ["UNPAID_LEAVE_CHANGED", "error"],
      ["LEAVE_PENDING", "review"], ["CLAIMS_PENDING", "review"]]);
    expect(g.findings[3]!.employeeIds).toEqual([E(1)]);
    expect(g.findings[4]!.detail).toEqual({ count: "2" });
  });

  it("gate_ack_clears_review", () => {
    const i = input({ current: [emp(1, { gross: f(1) })], previous: [
      { employeeId: E(1), gross: f(2), salaryVersion: 2 }] });
    const open = evaluateGate(i).findings;
    expect(gateStatus(open)).toBe("needs-review");
    const acks = open.filter((x) => x.severity === "review").map((x) => ({
      fingerprint: x.fingerprint, by: E(8), at: "2026-03-01T00:00:00Z" }));
    expect(gateStatus(evaluateGate({ ...i, acks }).findings))
      .toBe("clear");
  });

  it("gate_fingerprint_changes_with_input_hash", () => {
    const i = input({ current: [emp(1, { gross: f(1) })], previous: [
      { employeeId: E(1), gross: f(2), salaryVersion: 2 }] });
    const a = evaluateGate(i).findings[0]!.fingerprint;
    const b = evaluateGate({ ...i, inputHash: "2".repeat(64) })
      .findings[0]!.fingerprint;
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(b).not.toBe(a);
  });

  it("clear implies no error and every review acknowledged", () => {
    const arb = fc.record({ gross: fc.integer({ min: 0, max: 900000 }),
      prev: fc.integer({ min: 1, max: 900000 }),
      bank: fc.boolean(), claims: fc.nat(3), dup: fc.boolean(),
      ack: fc.boolean() });
    fc.assert(fc.property(arb, (a) => {
      const i = input({ current: [emp(1, { gross: f(a.gross) }), emp(2)],
        previous: [{ employeeId: E(1), gross: f(a.prev),
          salaryVersion: 2 }], bankMissing: a.bank ? [E(1)] : [],
        pendingClaimCount: a.claims,
        ibanGroups: a.dup ? [[E(1), E(2)]] : [[E(1)], [E(2)]] });
      const first = evaluateGate(i).findings;
      const acks = a.ack ? first.map((x) => ({ fingerprint: x.fingerprint,
        by: E(8), at: "2026-03-01T00:00:00Z" })) : [];
      const out = evaluateGate({ ...i, acks }).findings;
      if (gateStatus(out) !== "clear") return;
      expect(out.some((x) => x.severity === "error")).toBe(false);
      expect(out.every((x) => x.severity !== "review" ||
        x.acknowledged !== null)).toBe(true);
    }));
  });
});
