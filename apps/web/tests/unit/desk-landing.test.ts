import { describe, expect, it } from "vitest";
import { LANDING_STEPS } from "../../src/desk/data";
import { hiresOf, planOf, progressWord, visibleHires, IDEA, mayAct,
  mayOpen } from "../../src/desk/landing/model";
import { planDoc } from "../../src/desk/landing/doc";
import { landingItem } from "../../src/desk/landing/item";
import { ctx, d, log, start, t } from "../helpers/desk";
import { reduce } from "../../src/demo/state";

describe("first weeks", () => {
  const c = ctx(start("hr"));
  const hires = hiresOf(c);
  const kavya = hires.find((h) => h.personId === "emp-009")!;
  it("lists a recent joiner from the staff list and planned starters", () => {
    expect(kavya.startOn).toBe("2026-10-05");
    expect(hires.filter((h) => h.personId === null).length).toBe(2);
    expect(hires.every((h) => h.startOn >= "2026-08-28")).toBe(true);
  });
  it("counts each step's due date from the start date", () => {
    const p = planOf(c, c.s, kavya);
    const eid = p.rows.find((r) => r.step.id === "eid")!;
    expect(eid.dueOn).toBe("2026-10-12");
    expect(p.rows.length).toBe(LANDING_STEPS.length);
    const late = p.rows.filter((r) => r.state === "overdue");
    expect(late.length).toBe(p.overdue);
    expect(late.map((r) => r.step.id)).toEqual(["home", "visa"]);
    expect(p.done).toBe(8);
    expect(p.rows.find((r) => r.step.id === "buddy")!.state).toBe("later");
  });
  it("marks a step done from the log, and an undo takes it back", () => {
    const s1 = log(c.s, { idea: IDEA, kind: "step-done", ref: kavya.key,
      data: { stepId: "home" } });
    const p1 = planOf(ctx(s1), s1, kavya);
    expect(p1.rows.find((r) => r.step.id === "home")!.state)
      .toBe("done");
    expect(p1.done).toBe(9);
    const s2 = reduce(s1, { type: "desk-unlog", seq: 1 });
    expect(planOf(ctx(s2), s2, kavya).done).toBe(8);
  });
  it("links a booked task to its step", () => {
    const s1 = log(c.s, { idea: IDEA, kind: "step-book", ref: kavya.key,
      data: { stepId: "visa", taskId: "task-new-1" } });
    const row = planOf(ctx(s1), s1, kavya).rows
      .find((r) => r.step.id === "visa")!;
    expect(row.taskId).toBe("task-new-1");
    expect(row.assigneeId).toBe("emp-028");
  });
  it("shows a manager their team, a person themselves, IT nobody", () => {
    const mgr = ctx(start("manager"));
    const mine = visibleHires(mgr, hiresOf(mgr)).map((h) => h.key);
    expect(mine).toEqual(["starter-2"]);
    const emp = ctx(start("employee"));
    expect(visibleHires(emp, hiresOf(emp))).toEqual([]);
    const it_ = ctx(start("it"));
    expect(visibleHires(it_, hiresOf(it_))).toEqual([]);
    expect(visibleHires(c, hires).length).toBe(hires.length);
    const ro = ctx({ ...start("gm"), readOnly: true });
    expect(visibleHires(ro, hiresOf(ro))).toEqual([]);
  });
  it("lets only the right people act", () => {
    const mgrC = ctx(start("manager"));
    const starter = hiresOf(mgrC).find((h) => h.key === "starter-2")!;
    expect(mayAct(mgrC.viewer, starter, "it")).toBe(true);
    expect(mayAct(mgrC.viewer, kavya, "it")).toBe(false);
    const empC = ctx({ ...start("employee"), meId: "emp-009" });
    expect(empC.viewer.me).toBe("emp-009");
    expect(visibleHires(empC, hiresOf(empC)).map((h) => h.key))
      .toEqual(["emp-009"]);
    expect(mayAct(empC.viewer, kavya, "hire")).toBe(true);
    expect(mayAct(empC.viewer, kavya, "hr")).toBe(false);
  });
  it("gives a document with no pay and the company-list caveat", () => {
    const p = planOf(c, c.s, kavya);
    const doc = planDoc(p, c.asOf);
    expect(doc.title).toBe("First weeks: Kavya Iyer");
    const text = JSON.stringify(doc);
    expect(text).toContain("does not say what any authority requires");
    expect(text).not.toMatch(/"fils"|AED/);
    expect(progressWord(p)).toMatch(/steps done/);
  });
  it("opens as an item page for the right seat only", () => {
    const item = landingItem({ d, s: c.s, time: t }, "emp-009", c.viewer);
    expect(item?.title).toBe("First weeks: Kavya Iyer");
    expect(item?.pay).toBe(false);
    const it_ = ctx(start("it"));
    expect(landingItem({ d, s: it_.s, time: t }, "emp-009", it_.viewer))
      .toBeNull();
    expect(landingItem({ d, s: c.s, time: t }, "nobody", c.viewer))
      .toBeNull();
  });
});

describe("first weeks: which seats may open the page", () => {
  const seat = (role: "hr" | "manager" | "employee" | "it",
    grants: string[] = [], readOnly = false) => ({ role, me: "emp-001",
    readOnly, grants: grants as never[], reports: new Set<string>() });
  it("opens for HR, a team manager and a new joiner", () => {
    expect(mayOpen(seat("hr"))).toBe(true);
    expect(mayOpen(seat("manager"))).toBe(true);
    expect(mayOpen(seat("employee"))).toBe(true);
  });
  it("refuses the branch manager seat (not available, not blank)", () => {
    expect(mayOpen(seat("manager", ["branch_manager"]))).toBe(false);
  });
  it("refuses IT and a read-only seat", () => {
    expect(mayOpen(seat("it"))).toBe(false);
    expect(mayOpen(seat("hr", [], true))).toBe(false);
  });
});
