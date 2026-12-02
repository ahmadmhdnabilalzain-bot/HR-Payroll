import { describe, expect, it } from "vitest";
import { decisionsFor } from "../../src/demo/approvals";
import { risksOf, visibleRisks } from "../../src/intel/ops/busfactor";
import { enabled, hiddenAreaIds, OPS_MODULES }
  from "../../src/intel/ops/ops-modules";
import { ctx, d, log, start, withSet } from "../helpers/ops";

describe("the bus-factor list", () => {
  const c = ctx(start("hr"));
  const rows = risksOf(c);
  const byId = (id: string) => rows.find((r) => r.id === id);
  it("finds the General manager as the only holder of a system role", () => {
    const r = byId("access:general-manager")!;
    expect(r.level).toBe("single");
    expect(r.holders).toEqual(["emp-001"]);
    expect(r.basis).toContain("1 person");
  });
  it("marks a signer with no deputy as a single point", () => {
    const gm = byId("approval:gm")!;
    expect(gm.level).toBe("single");
    expect(gm.basis).toContain("request types");
  });
  it("calls two covering people thin, and lists nobody with three", () => {
    expect(rows.every((r) => r.covering.length <= 2)).toBe(true);
    expect(rows.some((r) => r.level === "thin")).toBe(true);
  });
  it("drafts a plan for a successor who is not a holder", () => {
    for (const r of rows) {
      if (r.proposal === null) continue;
      expect(r.holders).not.toContain(r.proposal.successorId);
      expect(r.proposal.dueDate > c.asOf).toBe(true);
    }
  });
  it("stops proposing a plan once it is booked", () => {
    const r = rows.find((x) => x.proposal !== null)!;
    const s = log(start("hr"), { kind: "bf-book", capId: r.id,
      successorId: r.proposal!.successorId, taskId: "task-new-1" });
    const again = risksOf(ctx(s)).find((x) => x.id === r.id)!;
    expect(again.state).toBe("booked");
    expect(again.taskId).toBe("task-new-1");
  });
  it("shows a manager only rows that touch their team", () => {
    const m = ctx(start("manager"));
    const mine = visibleRisks(m, risksOf(m));
    expect(mine.length).toBeLessThan(rows.length);
    for (const r of mine) {
      expect(r.holders.some((h) => m.viewer.reports.has(h)) ||
        (r.proposal !== null &&
          m.viewer.reports.has(r.proposal.successorId))).toBe(true);
    }
  });
  it("shows an employee and the IT manager nothing", () => {
    for (const role of ["employee", "it"] as const) {
      const x = ctx(start(role));
      expect(visibleRisks(x, risksOf(x))).toEqual([]);
    }
  });
  it("does not count someone on booked leave as covering", () => {
    const base = risksOf(ctx(start("hr")));
    const r = base.find((x) => x.id === "access:general-manager")!;
    expect(r.covering).toEqual(["emp-001"]);
    const away = ctx(start("hr"));
    const gone = risksOf({ ...away, away: new Set(["emp-001"]) })
      .find((x) => x.id === "access:general-manager")!;
    expect(gone.level).toBe("uncovered");
  });
});

describe("the module switches", () => {
  const set = (o: Partial<ReturnType<typeof ctx>["set"]> = {}) =>
    ({ ...ctx(start()).set, ...o });
  it("hides the field modules for a bank and shows them for a field SME",
    () => {
      expect(enabled(set(), "ppe")).toBe(false);
      expect(enabled(set(), "housing")).toBe(false);
      expect(enabled(set({ sector: "sme" }), "ppe")).toBe(true);
      expect(enabled(set({ sector: "insurer" }), "housing")).toBe(false);
    });
  it("holds the gated modules back for a real tenant until HR switches", () => {
    const real = set({ demo: false });
    expect(enabled(real, "clash")).toBe(true);
    expect(enabled(real, "bus-factor")).toBe(true);
    for (const id of ["skills", "ramp", "one-on-one", "role-creep",
      "roll-call", "contractors"] as const) {
      expect(enabled(real, id)).toBe(false);
      expect(enabled({ ...real, on: { [id]: true } }, id)).toBe(true);
    }
  });
  it("hides the areas of a module that is off, and a dependant with it", () => {
    const hidden = hiddenAreaIds(set({ on: { clash: false } }));
    expect(hidden).toContain("intel.clash");
    expect(hidden).toContain("intel.one-on-one");
    expect(hidden).toContain("intel.ppe");
  });
  it("lists unique ids that resolve their requirements", () => {
    const ids = OPS_MODULES.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const m of OPS_MODULES) {
      for (const r of m.requires) expect(ids).toContain(r);
    }
  });
  it("leaves the headline figures where they were", () => {
    const h = d.headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(h.grossTotalFils).toBe(93868094n);
    expect(h.sifTotalFils).toBe(90843094n);
    expect(h.heldNetFils).toBe(2530000n);
  });
  it("never changes what waits for a decision, whatever is logged", () => {
    const s0 = withSet(start(), {});
    const s1 = log(s0, { kind: "bf-decline", capId: "access:general-manager",
      reason: "Successor is on leave this month" });
    expect(decisionsFor(d, s1)).toEqual(decisionsFor(d, s0));
  });
});
