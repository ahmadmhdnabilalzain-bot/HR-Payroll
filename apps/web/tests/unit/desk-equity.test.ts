import { describe, expect, it } from "vitest";
import { planDoc } from "../../src/desk/equity/doc";
import { IDEA, mayOpen, monthsBetween, plansOf, vestedAfter }
  from "../../src/desk/equity/model";
import { FORBIDDEN_WORDS, SHARE_PLANS } from "../../src/desk/data";
import { resolveItem } from "../../src/item/resolve";
import { csvOfSheets, sheetsFor } from "../../src/lib/exportData";
import { ctx, d, log, start, t } from "../helpers/desk";

const plan = SHARE_PLANS[0]!;
const view = (s = start("hr")) => plansOf(ctx(s), s)[0]!;

describe("share plans", () => {
  it("counts whole months, the day of the month counted", () => {
    expect(monthsBetween("2024-01-01", "2026-10-27")).toBe(33);
    expect(monthsBetween("2025-10-28", "2026-10-27")).toBe(11);
    expect(monthsBetween("2026-10-28", "2026-10-27")).toBe(0);
  });
  it("vests nothing before the cliff, then evenly, whole units down", () => {
    expect(vestedAfter(600, 11, plan)).toBe(0);
    expect(vestedAfter(600, 12, plan)).toBe(150);
    expect(vestedAfter(600, 33, plan)).toBe(412);
    expect(vestedAfter(600, 48, plan)).toBe(600);
    expect(vestedAfter(600, 90, plan)).toBe(600);
  });
  it("works out each holder as at the demo's today", () => {
    const v = view();
    const gm = v.holders.find((h) => h.employeeId === "emp-001")!;
    expect([gm.granted, gm.vested, gm.unvested]).toEqual([600, 412, 188]);
    expect(gm.value).toBe(412n * BigInt(plan.unitPrice));
    expect(gm.next).toEqual({ on: "2026-11-01", units: 13 });
    const late = v.holders.find((h) => h.employeeId === "emp-016")!;
    expect([late.vested, late.next]).toEqual([37, { on: "2026-11-01",
      units: 3 }]);
  });
  it("shares the pool by units granted and adds up to it exactly", () => {
    const v = view();
    const sum = v.holders.reduce((n, h) => n + BigInt(h.poolShare!), 0n);
    expect(sum).toBe(BigInt(plan.pool!.amount));
    expect(v.holders[0]!.employeeId).toBe("emp-001");
    expect(v.totalUnits).toBe(1550);
  });
  it("the total is the sum of its holders, at the entered price", () => {
    const v = view();
    expect(v.totalValue).toBe(BigInt(v.totalVested) * BigInt(plan.unitPrice));
  });
  it("shows no value for any date but today: units only for what is next",
    () => {
      for (const h of view().holders) {
        if (h.next !== null) {
          expect(Object.keys(h.next).sort()).toEqual(["on", "units"]);
        }
      }
    });
  it("records a review and a question for finance", () => {
    let s = start("hr");
    expect(view(s).reviewedOn).toBeNull();
    s = log(s, { idea: IDEA, kind: "share-review", ref: plan.id });
    s = log(s, { idea: IDEA, kind: "share-ask", ref: plan.id,
      data: { taskId: "task-new-1" } });
    expect(view(s).reviewedOn).toBe(d.people.asOf);
    expect(view(s).askedTaskId).toBe("task-new-1");
  });
  it("is for HR and the General manager, an item for them only", () => {
    expect(mayOpen(ctx(start("hr")).viewer)).toBe(true);
    expect(mayOpen(ctx(start("gm")).viewer)).toBe(true);
    for (const r of ["manager", "employee", "it"] as const) {
      expect(mayOpen(ctx(start(r)).viewer), r).toBe(false);
      expect(resolveItem({ d, s: start(r), time: t }, "desk",
        `equity.${plan.id}`).status, r).not.toBe("ok");
    }
    expect(resolveItem({ d, s: start("hr"), time: t }, "desk",
      "equity.nothing").status).toBe("missing");
  });
  it("no word of investment advice, no amount in an item's words", () => {
    const f = resolveItem({ d, s: start("hr"), time: t }, "desk",
      `equity.${plan.id}`);
    if (f.status !== "ok") throw new Error("not ok");
    const m = f.model;
    const text = [m.title, m.what, m.why, m.stateWord, ...m.how,
      ...m.facts.map((x) => x.value)].join(" ");
    expect(text).not.toMatch(/AED|\d,\d{3}\.\d{2}/);
    const doc = JSON.stringify(planDoc(view(), d.people.asOf),
      (_k, v) => typeof v === "bigint" ? String(v) : v);
    for (const re of FORBIDDEN_WORDS) {
      expect(`${text} ${doc}`, String(re)).not.toMatch(re);
    }
  });
  it("the file masks every amount when amounts are hidden", () => {
    const doc = planDoc(view(), d.people.asOf);
    const shown = csvOfSheets(sheetsFor(doc, undefined));
    expect(shown).toMatch(/49440\.00/);
    const hidden = csvOfSheets(sheetsFor(doc, { hideAmounts: true,
      role: "hr" }));
    expect(hidden).not.toMatch(/\d{3,}\.\d{2}/);
    expect(hidden).toContain("•");
  });
});
