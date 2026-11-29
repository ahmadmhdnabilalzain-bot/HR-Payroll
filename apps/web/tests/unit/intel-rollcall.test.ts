import { describe, expect, it } from "vitest";
import { ALL_SITES, closureDoc, membersOf, nextEscalation, rollCalls,
  simulate, visibleMembers, waitingFor } from "../../src/intel/ops/rollcall";
import { ctx, log, start } from "../helpers/ops";

const hr = "emp-028";
const begin = (site = "br-al-ain") => {
  const c = ctx(start("hr"));
  return log(start("hr"), { kind: "rc-start", rcId: "rc-1", siteId: site,
    members: membersOf(c, site) }, hr);
};

describe("the emergency roll-call", () => {
  it("lists every member of a site as not yet answered when it starts", () => {
    const r = rollCalls(ctx(begin()))[0]!;
    expect(r.members.map((m) => m.employeeId).sort()).toEqual(["emp-004",
      "emp-006", "emp-009", "emp-010"]);
    expect(r.notYet).toHaveLength(4);
    expect(r.safe).toHaveLength(0);
    expect(r.needHelp).toHaveLength(0);
  });
  it("covers everyone not left when started for all", () => {
    const c = ctx(start("hr"));
    expect(membersOf(c, ALL_SITES).length).toBe(c.staff.length);
    expect(membersOf(c, ALL_SITES)).not.toContain("emp-014");
  });
  it("moves a person to safe or need help on their own answer", () => {
    let s = begin();
    s = log(s, { kind: "rc-answer", rcId: "rc-1", employeeId: "emp-006",
      answer: "safe" }, "emp-006");
    s = log(s, { kind: "rc-answer", rcId: "rc-1", employeeId: "emp-010",
      answer: "help" }, "emp-010");
    const r = rollCalls(ctx(s))[0]!;
    expect(r.safe.map((m) => m.employeeId)).toEqual(["emp-006"]);
    expect(r.needHelp.map((m) => m.employeeId)).toEqual(["emp-010"]);
    expect(r.notYet).toHaveLength(2);
  });
  it("asks only people who are in the group and have not answered", () => {
    const s = begin();
    expect(waitingFor(ctx(s), "emp-009")).toHaveLength(1);
    expect(waitingFor(ctx(s), "emp-017")).toEqual([]);
    const done = log(s, { kind: "rc-answer", rcId: "rc-1",
      employeeId: "emp-009", answer: "safe" }, "emp-009");
    expect(waitingFor(ctx(done), "emp-009")).toEqual([]);
  });
  it("escalates to the manager, then to HR, and names them", () => {
    let s = begin();
    const c = ctx(s);
    const m = rollCalls(c)[0]!.notYet.find((x) => x.employeeId === "emp-009")!;
    expect(nextEscalation(c, m)).toBe("emp-004");
    s = log(s, { kind: "rc-escalate", rcId: "rc-1", employeeId: "emp-009",
      toId: "emp-004" }, hr);
    const again = rollCalls(ctx(s))[0]!.notYet.find((x) =>
      x.employeeId === "emp-009")!;
    expect(again.escalated).toEqual(["emp-004"]);
    expect(nextEscalation(ctx(s), again)).toBe(hr);
  });
  it("simulates responders in a fixed order, the same each time", () => {
    const r = rollCalls(ctx(begin(ALL_SITES)))[0]!;
    const a = simulate(r, 10);
    expect(simulate(r, 10)).toEqual(a);
    expect(a.map((x) => x.employeeId)).toEqual([...a.map((x) =>
      x.employeeId)].sort());
    expect(a.filter((x) => x.answer === "help")).toHaveLength(2);
    expect(a).toHaveLength(10);
  });
  it("shows a manager their team and an employee only themselves", () => {
    const s = begin(ALL_SITES);
    const r = rollCalls(ctx(s))[0]!;
    const mgr = ctx({ ...s, role: "manager" });
    expect(visibleMembers(mgr, r, r.notYet).every((m) =>
      mgr.viewer.reports.has(m.employeeId) ||
      m.employeeId === mgr.viewer.me)).toBe(true);
    const emp = ctx({ ...s, role: "employee" });
    expect(visibleMembers(emp, r, r.notYet).map((m) => m.employeeId))
      .toEqual([emp.viewer.me]);
  });
  it("makes a closure report with counts and names, and no location", () => {
    let s = begin();
    s = log(s, { kind: "rc-answer", rcId: "rc-1", employeeId: "emp-006",
      answer: "safe" }, "emp-006");
    s = log(s, { kind: "rc-close", rcId: "rc-1" }, hr);
    const c = ctx(s);
    const r = rollCalls(c)[0]!;
    expect(r.closed).toBe(true);
    const doc = closureDoc(c, r);
    const text = JSON.stringify(doc);
    expect(text).toContain("Noora Al Shamsi");
    expect(text).toContain("No answer");
    expect(text).not.toMatch(/latitude|longitude|\blat\b|\blng\b|\bgps\b/i);
    // The roll-call's data holds no coordinate field at all.
    expect(Object.keys(r).sort()).not.toContain("lat");
  });
});
