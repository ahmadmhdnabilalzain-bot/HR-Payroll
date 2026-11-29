import { describe, expect, it } from "vitest";
import { creepOf, creepRows, wordsOf } from "../../src/intel/ops/creep";
import { ctx, d, log, start, withSet } from "../helpers/ops";

describe("the role-creep indicator", () => {
  const c = ctx(start("hr"));
  it("compares tasks with the role profile by shared words", () => {
    expect([...wordsOf("Checks and releases payment instructions")])
      .toContain("payment");
    const ops = creepOf(c, "emp-017")!;
    expect(ops.outside).toEqual([]);
    expect(ops.items.length).toBeGreaterThan(0);
  });
  it("raises a prompt only above the threshold and the minimum count", () => {
    const x = creepOf(c, "emp-016")!;
    expect(x.outside.length).toBe(2);
    expect(x.sharePct).toBe(40);
    expect(x.prompt).toBe(true);
    // One odd task never fires, whatever its share.
    const one = creepOf(c, "emp-003")!;
    expect(one.outside.length).toBe(1);
    expect(one.prompt).toBe(false);
    const strict = ctx(withSet(start("hr"), { creep: { minItems: 3,
      sharePct: 40 } }));
    expect(creepOf(strict, "emp-016")!.prompt).toBe(false);
    const loose = ctx(withSet(start("hr"), { creep: { minItems: 2,
      sharePct: 60 } }));
    expect(creepOf(loose, "emp-016")!.prompt).toBe(false);
  });
  it("shows its basis and the items it counted", () => {
    const x = creepOf(c, "emp-016")!;
    expect(x.basis).toContain("Operations manager");
    expect(x.outside.every((i) => i.title !== "" && i.due !== "")).toBe(true);
  });
  it("writes no grade: the staff list is the same after a review", () => {
    const before = d.people.person("emp-016")!.grade;
    const s = log(start("hr"), { kind: "cr-book", employeeId: "emp-016",
      taskId: "task-new-1" });
    const x = creepOf(ctx(s), "emp-016")!;
    expect(x.state).toBe("booked");
    expect(ctx(s).person("emp-016")!.grade).toBe(before);
    expect(JSON.stringify(s.ops.log)).not.toMatch(/grade/i);
  });
  it("keeps a declined prompt with its reason", () => {
    const s = log(start("hr"), { kind: "cr-decline", employeeId: "emp-016",
      reason: "Cover for a month" });
    const x = creepOf(ctx(s), "emp-016")!;
    expect(x.state).toBe("declined");
    expect(x.reason).toBe("Cover for a month");
  });
  it("gives a manager only their team, and others nothing", () => {
    const m = ctx(start("manager"));
    expect(creepRows(m).every((r) => m.viewer.reports.has(r.employeeId)))
      .toBe(true);
    expect(creepRows(ctx(start("employee")))).toEqual([]);
    expect(creepRows(ctx(start("it")))).toEqual([]);
  });
});
