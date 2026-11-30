import { describe, expect, it } from "vitest";
import {
  evaluate, filterGaps, mayRemind, nextRemindOn, remindable, summarise,
  STARTER_KINDS, type DocRule, type PersonLite, type Waiver,
} from "../../src/docgaps/rules";

const P = (id: string, grade: number, role: string, dept = "d1",
  joinedOn = "2020-01-01"): PersonLite =>
  ({ id, grade, role, departmentId: dept, joinedOn });
const people = [P("a", 3, "Teller"), P("b", 3, "Analyst", "d2"),
  P("c", 5, "Teller", "d1", "2026-11-20")];
const rule = (id: string, kind: DocRule["kind"], scope: DocRule["scope"],
  from = "2026-01-01", active = true): DocRule => ({ id, kind, scope,
  from, active, version: 1, on: from, by: "hr", history: [] });
const TODAY = "2026-11-30";
const hold = (set: string[]) => (id: string, k: string): boolean =>
  set.includes(`${id}|${k}`);
const w = (id: string, kind: Waiver["kind"], back: string | null = null):
  Waiver => ({ id: "w", employeeId: id, kind, reason: "r", on: TODAY,
  by: "hr", takenBackOn: back, takenBackBy: null });

describe("evaluate", () => {
  it("flags nothing when there are no rules", () => {
    const e = evaluate(people, [], hold([]), [], TODAY);
    expect(e.gaps).toEqual([]);
    expect(e.asked).toBe(0);
  });
  it("applies a rule to everyone, one grade or one role", () => {
    const rs = [rule("r1", "passport", { by: "all" }),
      rule("r2", "photo", { by: "grade", grade: 5 }),
      rule("r3", "contract", { by: "role", role: " teller " })];
    const e = evaluate(people, rs, hold(["a|passport"]), [], TODAY);
    const k = e.gaps.map((g) => `${g.employeeId}|${g.kind}`);
    expect(k).toEqual(["a|contract", "b|passport", "c|passport",
      "c|photo", "c|contract"].sort((x, y) => k.indexOf(x) -
      k.indexOf(y)));
    expect(k).toHaveLength(5);
    expect(e.asked).toBe(6);
  });
  it("counts since from the later of the rule and the joining day", () => {
    const e = evaluate(people, [rule("r1", "passport", { by: "all" })],
      hold([]), [], TODAY);
    const since = Object.fromEntries(e.gaps.map((g) =>
      [g.employeeId, g.since]));
    expect(since).toEqual({ a: "2026-01-01", b: "2026-01-01",
      c: "2026-11-20" });
  });
  it("names every rule that asks, and ignores off or future rules", () => {
    const rs = [rule("r1", "passport", { by: "all" }),
      rule("r2", "passport", { by: "grade", grade: 3 }),
      rule("r3", "photo", { by: "all" }, "2026-01-01", false),
      rule("r4", "photo", { by: "all" }, "2027-01-01")];
    const e = evaluate(people, rs, hold([]), [], TODAY);
    expect(e.gaps.find((g) => g.employeeId === "a")?.ruleIds)
      .toEqual(["r1", "r2"]);
    expect(e.gaps.some((g) => g.kind === "photo")).toBe(false);
  });
  it("a waiver moves a gap aside; taking it back restores it", () => {
    const rs = [rule("r1", "passport", { by: "all" })];
    const on = evaluate(people, rs, hold([]), [w("a", "passport")], TODAY);
    expect(on.waived.map((g) => g.employeeId)).toEqual(["a"]);
    expect(on.gaps.map((g) => g.employeeId)).toEqual(["b", "c"]);
    const back = evaluate(people, rs, hold([]),
      [w("a", "passport", TODAY)], TODAY);
    expect(back.gaps).toHaveLength(3);
  });
});

describe("summary and filter", () => {
  const rs = [rule("r1", "passport", { by: "grade", grade: 3 })];
  it("adds up: in scope = hold + waived + missing", () => {
    const [x] = summarise(people, rs, hold(["a|passport"]),
      [w("b", "passport")], TODAY);
    expect(x).toMatchObject({ inScope: 2, holding: 1, waived: 1,
      missing: 0 });
    const [y] = summarise(people, rs, hold([]), [], TODAY);
    expect(y?.missing).toBe(2);
  });
  it("filters by department and grade", () => {
    const e = evaluate(people, [rule("r1", "passport", { by: "all" })],
      hold([]), [], TODAY);
    const f = (departmentId: string | null, grade: number | null) =>
      filterGaps(e.gaps, people, { departmentId, grade }).length;
    expect([f(null, null), f("d1", null), f(null, 5), f("d2", 3)])
      .toEqual([3, 2, 1, 1]);
  });
});

describe("reminders: one per person and kind per 7 days", () => {
  const log = [{ id: "m", employeeId: "a", kind: "passport" as const,
    on: "2026-11-25", by: "hr" }];
  it("refuses inside 7 days and allows on the 7th", () => {
    expect(mayRemind(log, "a", "passport", "2026-11-30")).toBe(false);
    expect(mayRemind(log, "a", "passport", "2026-12-02")).toBe(true);
    expect(mayRemind(log, "a", "photo", "2026-11-30")).toBe(true);
    expect(nextRemindOn(log, "a", "passport", "2026-11-30"))
      .toBe("2026-12-02");
    expect(nextRemindOn(log, "b", "passport", "2026-11-30")).toBeNull();
  });
  it("lists each pair once", () => {
    const items = [{ employeeId: "a", kind: "photo" as const },
      { employeeId: "a", kind: "photo" as const },
      { employeeId: "a", kind: "passport" as const }];
    expect(remindable(log, items, "2026-11-30")).toHaveLength(1);
  });
  it("offers a short starter list", () => {
    expect(STARTER_KINDS.length).toBeGreaterThan(0);
  });
});
