import { describe, expect, it } from "vitest";
import type { DedBasisSlice } from
  "../../src/dedbasis/state";
import { buildDemoData } from "../../src/demo/data/adapter";
import { auditFor } from "../../src/demo/audit-actions";
import { INITIAL, reduce } from "../../src/demo/state";
import {
  bpsFromPercent,
  CURRENT,
  DED_DEFAULT,
  DED_TYPES,
  dedIsOn,
  KIND_TYPE,
  normalise,
  type DedPolicy,
} from "../../src/dedbasis/model";
import {
  dedBasisIsOn,
  dedPolicyOf,
  reduceDedBasis,
} from "../../src/dedbasis/state";
import { buildPayFx } from "../../src/payfx/engine";
import { dedbasisExplain } from "../../src/payfx/dedbasis-explain";

/**
 * Deduction basis (PAY-032): what a deduction is taken from. Default:
 * every type is "current" and nothing moves. Set: the engine takes a
 * percentage of the basic, the gross or the net before the deduction.
 */
const d = buildDemoData();
const fx = buildPayFx();
const LOAN_ON = (basis: "basic" | "gross" | "net", bps = 1000)
  : DedPolicy => ({ ...DED_DEFAULT, loan: { basis, bps } });

describe("the policy", () => {
  it("is current for every type by default, versioned when saved", () => {
    expect(dedPolicyOf(INITIAL)).toEqual(DED_DEFAULT);
    expect(dedBasisIsOn(INITIAL)).toBe(false);
    expect(dedIsOn(DED_DEFAULT)).toBe(false);
    const start: DedBasisSlice = { dedBasis: [] };
    const s = reduceDedBasis(start, { type: "dedbasis-policy",
      by: "x", on: "2026-10-27", policy: LOAN_ON("gross", 99999) });
    expect(s.dedBasis[0]).toMatchObject({ version: 1 });
    expect(s.dedBasis[0]!.policy.loan).toEqual({ basis: "gross",
      bps: 10000 });
    expect(dedBasisIsOn(s)).toBe(true);
  });
  it("reads a percentage, 0 to 100", () => {
    expect(bpsFromPercent("12.5")).toBe(1250);
    expect(bpsFromPercent("12,5")).toBe(1250);
    expect(bpsFromPercent("abc")).toBe(0);
    expect(bpsFromPercent("250")).toBe(10000);
    expect(normalise({}).fine).toEqual(CURRENT);
  });
  it("names every engine deduction kind once, the pension none", () => {
    expect(KIND_TYPE.gpssa).toBeNull();
    expect(KIND_TYPE.violation).toBe("fine");
    expect(KIND_TYPE["court-debt"]).toBe("other");
    expect(new Set(DED_TYPES).size).toBe(5);
  });
});

describe("the October run", () => {
  it("default: the staff loan is listed and no figure moves", () => {
    const r = fx.dedbasis(DED_DEFAULT);
    expect(r.rows.length).toBeGreaterThan(0);
    expect(r.rows.every((x) => x.basis === null &&
      x.after === x.before && x.netAfter === x.netBefore)).toBe(true);
    expect(r.netAfter).toBe(r.netBefore);
    expect(r.rows.some((x) => x.type === "loan" && x.ref === "LN-2041"))
      .toBe(true);
    expect(r.rows.every((x) => x.type !== "fine")).toBe(true);
  });
  it("the headline stays", () => {
    const h = d.headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(h.grossTotalFils).toBe(93868094n);
    expect(h.sifTotalFils).toBe(90843094n);
    expect(h.heldNetFils).toBe(2530000n);
  });
});

describe("each basis, worked", () => {
  const base = fx.dedbasis(DED_DEFAULT).rows.find((x) =>
    x.ref === "LN-2041")!;
  const basic = base.before.earnings.filter((l) => l.kind === "basic")
    .reduce((n, l) => n + l.amount, 0n);
  const others = base.before.totalDeductions - base.takenBefore;
  const bases = { basic, gross: base.before.gross,
    net: base.before.gross - others };
  for (const b of ["basic", "gross", "net"] as const) {
    it(`10% of the ${b}, then the Article 25 caps`, () => {
      const row = fx.dedbasis(LOAN_ON(b)).rows.find((x) =>
        x.ref === "LN-2041")!;
      expect(row.basis).toBe(b);
      expect(row.base).toBe(bases[b]);
      expect(row.asked).toBe(bases[b] / 10n);
      expect(row.takenAfter <= row.asked).toBe(true);
      // The line says where it was taken from.
      const line = row.after.deductions.find((l) =>
        l.traceId === "ded.loan#LN-2041")!;
      expect(line.takenFrom).toBe(b);
      expect(line.amount).toBe(row.takenAfter);
      // The change in net is exactly what the deduction moved.
      expect(row.netAfter).toBe(row.netBefore + row.takenBefore -
        row.takenAfter -
        (row.after.totalDeductions - row.before.totalDeductions -
          (row.takenAfter - row.takenBefore)));
    });
  }
  it("a smaller basis takes less: basic below gross", () => {
    const a = fx.dedbasis(LOAN_ON("basic")).rows.find((x) =>
      x.ref === "LN-2041")!;
    const g = fx.dedbasis(LOAN_ON("gross")).rows.find((x) =>
      x.ref === "LN-2041")!;
    expect(a.asked < g.asked).toBe(true);
  });
  it("0% asks for nothing: the line goes and net rises by it", () => {
    const row = fx.dedbasis(LOAN_ON("basic", 0)).rows.find((x) =>
      x.ref === "LN-2041")!;
    expect(row.asked).toBe(0n);
    expect(row.takenAfter).toBe(0n);
    expect(row.netAfter - row.netBefore).toBe(row.takenBefore);
  });
  it("another type's policy leaves the loan alone", () => {
    const r = fx.dedbasis({ ...DED_DEFAULT, fine: { basis: "gross",
      bps: 500 } });
    expect(r.netAfter).toBe(r.netBefore);
  });
  it("the explanation adds up to the change in net, to the fils", () => {
    const row = fx.dedbasis(LOAN_ON("gross")).rows.find((x) =>
      x.ref === "LN-2041")!;
    const e = dedbasisExplain(row, "Name", "UAE mainland rules");
    expect(e.id).toBe(`dedbasis:${row.employeeId}:LN-2041`);
    expect(e.steps.some((s) => s.limit !== undefined)).toBe(true);
    expect(e.steps.at(-1)!.op).toBe("total");
    let run = 0n;
    for (const st of e.steps) {
      if (st.value?.kind !== "money") continue;
      if (st.op === "add") run += st.value.fils;
      if (st.op === "less") run -= st.value.fils;
      if (st.op === "total") expect(st.value.fils).toBe(run);
    }
    expect(e.inputs.map((i) => i.label)).toContain("Percentage");
  });
});

describe("the audit trail", () => {
  it("a save writes one entry naming what was set", () => {
    const a = { type: "dedbasis-policy" as const, by: "x",
      on: "2026-10-27", policy: LOAN_ON("net", 500) };
    const e = auditFor(a, INITIAL, d)!;
    expect(e.action).toBe("pay.deduction-basis-policy");
    expect(e.summary).toContain("version 1");
    expect(e.summary).toContain("loan: 5% of net");
    const s = reduce(INITIAL, a);
    expect(s.dedBasis).toHaveLength(1);
    const none = auditFor({ ...a, policy: DED_DEFAULT }, INITIAL, d)!;
    expect(none.summary).toContain("keeps its current basis");
  });
});
