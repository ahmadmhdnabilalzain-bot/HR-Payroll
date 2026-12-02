import { describe, expect, it } from "vitest";
import { absencesOf, backupFor, briefOf, IDEA, keyOf, mayOpen,
  visibleAbsences } from "../../src/desk/cover/model";
import { briefDoc } from "../../src/desk/cover/doc";
import { coverItem } from "../../src/desk/cover/item";
import { ctxOf } from "../../src/desk/ctx";
import { reduce } from "../../src/demo/state";
import { ctx, d, log, start, t } from "../helpers/desk";

describe("cover while away", () => {
  const c = ctx(start("hr"));
  const all = absencesOf(c, c.s);
  const rafiq = all.find((a) => a.employeeId === "emp-018")!;
  it("finds leave that is waiting, with the open work", () => {
    expect(all.length).toBe(1);
    expect(rafiq.state).toBe("waiting");
    expect(rafiq.from).toBe("2026-11-16");
    expect(rafiq.to).toBe("2026-11-20");
    expect(rafiq.backOn).toBe("2026-11-21");
    expect(rafiq.tasks.length).toBe(4);
    expect(rafiq.tasks.every((x) => x.when === "before")).toBe(true);
  });
  it("proposes a free colleague of the same role first", () => {
    const first = rafiq.tasks[0]!;
    expect(first.backupId).toBe("emp-017");
    expect(first.basis).toMatch(/Same role and department/);
  });
  it("never proposes the person, someone away, or someone who left", () => {
    const load = new Map<string, number>();
    const away = ctxOf(d, reduce(c.s, { type: "toggle-amounts" }), t);
    const who = backupFor({ ...away, leave: [...away.leave,
      { employeeId: "emp-017", startDate: "2026-11-10",
        endDate: "2026-11-30" }] }, "emp-018", "2026-11-16", "2026-11-20",
    load);
    expect(who.id).not.toBe("emp-018");
    expect(who.id).not.toBe("emp-017");
    expect(who.id).not.toBe("emp-014");
    expect(who.basis).toMatch(/Same department/);
  });
  it("says so when no one in the department is free", () => {
    const solo = backupFor(c, "emp-001", "2026-11-16", "2026-11-20",
      new Map());
    expect(solo.id === null || solo.id !== "emp-001").toBe(true);
    const alone = { ...c, staff: c.staff.filter((p) => p.id === "emp-018") };
    const boss = backupFor(alone, "emp-018", "2026-11-16", "2026-11-20",
      new Map());
    expect(boss.id).toBe("emp-016");
    expect(boss.basis).toMatch(/own signer/);
    const nobody = backupFor({ ...alone, leave: [{ employeeId: "emp-016",
      startDate: "2026-11-15", endDate: "2026-11-21" }] }, "emp-018",
    "2026-11-16", "2026-11-20", new Map());
    expect(nobody.id).toBeNull();
    expect(nobody.basis).toBe("No one in the department is free.");
  });
  it("a booked cover is read back from the log and undone by it", () => {
    const key = keyOf("emp-018", "2026-11-16");
    const src = rafiq.tasks[0]!.task.id;
    const s1 = log(c.s, { idea: IDEA, kind: "cover-book", ref: key,
      data: { sourceId: src, taskId: "task-new-1" } });
    const a1 = absencesOf(ctx(s1), s1)[0]!;
    expect(a1.tasks[0]!.bookedTaskId).toBe("task-new-1");
    expect(a1.open).toBe(3);
    const s2 = log(s1, { idea: IDEA, kind: "cover-waive", ref: key,
      note: "No one suitable is free that week.",
      data: { sourceId: rafiq.tasks[1]!.task.id } });
    expect(absencesOf(ctx(s2), s2)[0]!.open).toBe(2);
    const s3 = reduce(s2, { type: "desk-unlog", seq: 1 });
    expect(absencesOf(ctx(s3), s3)[0]!.tasks[0]!.bookedTaskId).toBeNull();
  });
  it("groups the brief by who would hold the work", () => {
    const g = briefOf(rafiq);
    expect([...g.keys()]).toEqual(["emp-017"]);
    expect(g.get("emp-017")!.length).toBe(4);
  });
  it("shows HR everyone, a manager their team, others none", () => {
    expect(visibleAbsences(c, all).length).toBe(1);
    const mgr = ctx(start("manager"));
    expect(visibleAbsences(mgr, absencesOf(mgr, mgr.s)).length).toBe(1);
    for (const role of ["employee", "it"] as const) {
      const x = ctx(start(role));
      expect(visibleAbsences(x, absencesOf(x, x.s)), role).toEqual([]);
      expect(mayOpen(x.viewer), role).toBe(false);
    }
    const ro = ctx({ ...start("gm"), readOnly: true });
    expect(visibleAbsences(ro, absencesOf(ro, ro.s))).toEqual([]);
    const outside = ctx({ ...start("manager"), meId: "emp-021" });
    expect(visibleAbsences(outside, absencesOf(outside, outside.s)))
      .toEqual([]);
  });
  it("the brief names no pay and no reason for the leave", () => {
    const doc = briefDoc(c, rafiq);
    const text = JSON.stringify(doc);
    expect(doc.title).toBe("Cover brief: Rafiq Hossain");
    expect(text).not.toMatch(/"fils"|AED|annual|sick|reason/i);
    expect(text).toContain("Proposals only");
  });
  it("opens as an item page for the right seat only", () => {
    const key = rafiq.key;
    const item = coverItem({ d, s: c.s, time: t }, key, c.viewer);
    expect(item?.title).toBe("Cover while away: Rafiq Hossain");
    expect(item?.stateWord).toBe("Leave not yet decided");
    const it_ = ctx(start("it"));
    expect(coverItem({ d, s: it_.s, time: t }, key, it_.viewer))
      .toBeNull();
  });
});
