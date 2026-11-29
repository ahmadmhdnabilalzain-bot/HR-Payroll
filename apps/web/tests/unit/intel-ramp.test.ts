import { describe, expect, it } from "vitest";
import { hiresOf, MIN_HISTORY, visibleHires } from "../../src/intel/ops/ramp";
import { ctx, d, start } from "../helpers/ops";
import { reduce } from "../../src/demo/state";

describe("time to productivity", () => {
  const c = ctx(start("hr"));
  const hires = hiresOf(c);
  const kavya = hires.find((h) => h.employeeId === "emp-009")!;
  it("lists people who started within the year, newest first", () => {
    expect(hires[0]!.employeeId).toBe("emp-009");
    expect(kavya.daysIn).toBe(22);
    expect(hires.every((h) => h.daysIn <= 365)).toBe(true);
  });
  it("compares with past hires of the same department only", () => {
    const retail = d.intelOps.pastHires.filter((p) =>
      p.departmentId === "dept-retail");
    const first = kavya.milestones.find((m) => m.id === "firstTask")!;
    expect(first.n).toBe(retail.length);
    const sorted = retail.map((p) => p.firstTask).sort((a, b) => a - b);
    expect(first.median).toBe((sorted[1]! + sorted[2]!) / 2);
  });
  it("shows no median when fewer than three past hires exist", () => {
    expect(MIN_HISTORY).toBe(3);
    const none = hires.find((h) => h.employeeId !== "emp-009" &&
      h.milestones[0]!.n < MIN_HISTORY);
    if (none !== undefined) {
      expect(none.milestones.every((m) => m.median === null)).toBe(true);
    }
  });
  it("moves a milestone when a task is marked done in the demo", () => {
    const s0 = start("hr");
    const draft = { title: "Learn the till", assigneeId: "emp-009",
      assignerId: "emp-004", dueDate: "2026-11-05", linkedTo: null,
      createdBy: "emp-004", createdOn: d.people.asOf, note: "" };
    const s1 = reduce(s0, { type: "task-assign", draft });
    const id = s1.tasksMade[0]!.id;
    const s2 = reduce(s1, { type: "task-mark-done", id, by: "emp-009",
      on: "2026-10-27" });
    const k = hiresOf(ctx(s2)).find((h) => h.employeeId === "emp-009")!;
    const m = k.milestones.find((x) => x.id === "firstTask")!;
    expect(m.reached).toBe(true);
    expect(m.days).toBe(22);
  });
  it("has no score, rank or verdict in what a hire row holds", () => {
    expect(Object.keys(kavya).sort()).toEqual(["daysIn", "employeeId",
      "milestones", "startedOn"]);
    expect(JSON.stringify(kavya)).not.toMatch(/score|rank|rating/i);
  });
  it("shows an employee only their own and IT nobody", () => {
    const emp = ctx(start("employee"));
    expect(visibleHires(emp, hiresOf(emp))).toEqual([]);
    const it = ctx(start("it"));
    expect(visibleHires(it, hiresOf(it))).toEqual([]);
    const mgr = ctx(start("manager"));
    expect(mgr.viewer.reports.has("emp-009")).toBe(false);
  });
});
