import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { waitingList } from "../../src/demo/approvals";
import { seedPro } from "../../src/demo/pro-seed";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { caseViews } from "../../src/pro/model";
import { moneyOf } from "../../src/pro/money";

const d = buildDemoSource().at({});
const base: DemoState = { ...INITIAL, role: "hr" };
const seeded = seedPro(base, d, reduce);

describe("the PRO desk's starting history", () => {
  it("has eight cases in different states, all before the demo day", () => {
    const views = caseViews(d, seeded);
    expect(views).toHaveLength(8);
    const steps = new Set(views.map((v) => v.status));
    expect(steps.size).toBeGreaterThanOrEqual(4);
    expect(views.every((v) => v.case.sharedOn <= d.expiry.asOf)).toBe(true);
    expect(new Set(seeded.proCases.map((c) => c.rowId)).size).toBe(8);
  });

  it("keeps a closed case with its new end date and no payables", () => {
    const done = seeded.proCases.find((c) => seeded.proRenewed[c.rowId]);
    expect(done).toBeDefined();
    const m = moneyOf(seeded, done!.id);
    expect(m.stage).toBe("closed");
    expect(seeded.payables.bills).toHaveLength(base.payables.bills.length);
    expect(m.gaps).toEqual([]);
  });

  it("shows Finance's decline reason and a waiting document request", () => {
    const declined = seeded.proCases.filter((c) =>
      moneyOf(seeded, c.id).declinedByFinance);
    expect(declined).toHaveLength(1);
    expect(moneyOf(seeded, declined[0]!.id).financeReason).not.toBe("");
    expect(seeded.proRequests.some((r) => seeded.proAnswers[r.id] ===
      undefined)).toBe(true);
  });

  it("leaves no payables sign-off waiting and no decision counted", () => {
    expect(waitingList(d, seeded).length).toBe(waitingList(d, base).length);
    const open = (s: DemoState) => ({
      bills: s.payables.bills.filter((b) => b.state === "waiting").length,
      changes: s.payables.changes.filter((c) => c.state === "waiting")
        .length,
      batches: s.payables.batches.filter((b) => b.state === "waiting")
        .length });
    expect(open(seeded)).toEqual(open(base));
  });

  it("numbers a case shared in the demo PRO-2026-0001", () => {
    expect(seeded.nextPro).toBe(1);
    expect(seeded.proCases.every((c) => c.seq >= 101)).toBe(true);
  });
});
