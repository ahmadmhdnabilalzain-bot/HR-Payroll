import { describe, expect, it } from "vitest";
import { coverageDoc } from "../../src/desk/dates/doc";
import { checkDates, MAX_DAYS, suggestStart, summaryOf, teamOf }
  from "../../src/desk/dates/model";
import { ctx, start } from "../helpers/desk";

describe("leave dates with team cover", () => {
  const mgr = ctx(start("manager"));
  const emp = ctx(start("employee"));
  it("a manager's team is the reports, an employee's the peers", () => {
    expect(teamOf(mgr, "emp-016").sort())
      .toEqual(["emp-017", "emp-018", "emp-019", "emp-020"]);
    expect(teamOf(emp, "emp-017").sort())
      .toEqual(["emp-018", "emp-019", "emp-020"]);
    expect(teamOf(emp, "emp-001").length).toBe(10);
  });
  it("opens on the next leave in the team", () => {
    expect(suggestStart(mgr)).toBe("2026-11-16");
    expect(suggestStart(ctx(start("hr")))).toBe("2026-11-10");
  });
  it("counts who is away or has asked, day by day", () => {
    const r = checkDates(mgr, "2026-11-15", "2026-11-17");
    if (!r.ok) throw new Error(r.why);
    expect(r.team).toBe(4);
    const [sun, mon] = r.days;
    expect(sun!.asked).toBe(0);
    expect(mon!.asked).toBe(1);
    expect(mon!.away).toBe(0);
    expect(mon!.thin).toBe(false);
  });
  it("names the people to a manager, counts only for a big team", () => {
    const m = checkDates(mgr, "2026-11-16", "2026-11-16");
    if (!m.ok) throw new Error("not ok");
    expect(m.days[0]!.names).toEqual(["Rafiq Hossain"]);
    expect(m.days[0]!.masked).toBe(false);
    // Nine peers share Sara's approver: counts show, names never do,
    // and a peer's undecided request is not shown at all.
    const big = ctx({ ...start("employee"), meId: "emp-002" });
    const leave = [{ employeeId: "emp-004", startDate: "2026-11-16",
      endDate: "2026-11-16" }];
    const e = checkDates({ ...big, leave, waiting: [{ employeeId:
      "emp-003", startDate: "2026-11-16", endDate: "2026-11-16" }] },
    "2026-11-16", "2026-11-16");
    if (!e.ok) throw new Error("not ok");
    expect(e.team).toBe(9);
    expect(e.days[0]!.away).toBe(1);
    expect(e.days[0]!.asked).toBe(0);
    expect(e.days[0]!.names).toEqual([]);
    expect(e.days[0]!.masked).toBe(false);
  });
  it("hides every count from a small team, so no count names a person",
    () => {
      // Two analysts report to one manager: each is the other's team.
      const pair = ctx({ ...start("employee"), meId: "emp-022" });
      expect(teamOf(pair, "emp-022")).toEqual(["emp-023"]);
      const leave = [{ employeeId: "emp-023", startDate: "2026-11-16",
        endDate: "2026-11-17" }];
      const r = checkDates({ ...pair, leave, waiting: leave },
        "2026-11-16", "2026-11-17");
      if (!r.ok) throw new Error("not ok");
      expect(r.masked).toBe(true);
      for (const x of r.days) {
        expect([x.team, x.away, x.asked, x.thin, x.names])
          .toEqual([0, 0, 0, false, []]);
      }
      expect(summaryOf(r.days)).toMatch(/too small/);
      const doc = coverageDoc(r.days, "Priya Nair", pair.asOf);
      expect(JSON.stringify(doc)).not.toMatch(/Hossain|emp-023/);
      expect(JSON.stringify(doc)).toContain("Hidden: team under five");
      // The employee on a three-person team is hidden too.
      const three = checkDates(emp, "2026-11-16", "2026-11-16");
      expect(three.ok && three.masked).toBe(true);
    });
  it("a read-only seat is never shown names", () => {
    const ro = ctx({ ...start("manager"), readOnly: true });
    const r = checkDates(ro, "2026-11-16", "2026-11-16");
    if (!r.ok) throw new Error("not ok");
    expect(r.days[0]!.names).toEqual([]);
    expect(r.days[0]!.asked).toBe(0);
  });
  it("marks thin cover under half of the team in", () => {
    const busy = { ...mgr, leave: ["emp-017", "emp-018", "emp-019"].map(
      (id) => ({ employeeId: id, startDate: "2026-12-01",
        endDate: "2026-12-02" })) };
    const r = checkDates(busy, "2026-11-30", "2026-12-02");
    if (!r.ok) throw new Error(r.why);
    expect(r.days.map((x) => x.thin)).toEqual([false, true, true]);
    expect(summaryOf(r.days)).toMatch(/thin on 2 days/);
  });
  it("shows the viewer's own leave on those days", () => {
    const own = { ...emp, leave: [{ employeeId: "emp-017",
      startDate: "2026-12-07", endDate: "2026-12-08" }] };
    const r = checkDates(own, "2026-12-06", "2026-12-08");
    if (!r.ok) throw new Error(r.why);
    expect(r.days.map((x) => x.own)).toEqual([null, "booked", "booked"]);
    expect(summaryOf(r.days)).toMatch(/already have leave on 2 of/);
  });
  it("rejects a backwards, an empty or a very long span", () => {
    expect(checkDates(mgr, "2026-11-20", "2026-11-16").ok).toBe(false);
    expect(checkDates(mgr, "", "2026-11-16").ok).toBe(false);
    const long = checkDates(mgr, "2026-01-01", "2026-12-31");
    expect(long.ok).toBe(false);
    expect(!long.ok && long.why).toContain(String(MAX_DAYS));
  });
  it("adds the company's own holiday entries, nothing it was not given",
    () => {
      const seeded = checkDates(mgr, "2026-12-01", "2026-12-04");
      if (!seeded.ok) throw new Error(seeded.why);
      expect(seeded.days.map((x) => x.warnings.length))
        .toEqual([0, 1, 1, 0]);
      expect(seeded.days[1]!.warnings[0]!.source).toMatch(/MOHRE news/);
      const none = checkDates(mgr, "2026-11-23", "2026-11-26");
      if (!none.ok) throw new Error(none.why);
      expect(none.days.every((x) => x.warnings.length === 0)).toBe(true);
      const withHoliday = { ...mgr, s: { ...mgr.s, ops: { ...mgr.s.ops,
        settings: { ...mgr.s.ops.settings, holidayAdd: [{ id: "h-1",
          date: "2026-11-24", name: "A company day", source: "Notice 1" }] }
      } } };
      const r = checkDates(withHoliday, "2026-11-23", "2026-11-25");
      if (!r.ok) throw new Error(r.why);
      expect(r.days[1]!.warnings[0]!.words).toMatch(/A company day/);
      expect(r.days[0]!.warnings).toEqual([]);
    });
  it("the file holds no names for an employee and no pay", () => {
    const r = checkDates(mgr, "2026-11-16", "2026-11-18");
    if (!r.ok) throw new Error(r.why);
    const nameless = r.days.map((x) => ({ ...x, names: [] }));
    const doc = coverageDoc(nameless, "Jose Reyes", emp.asOf);
    const text = JSON.stringify(doc);
    expect(text).not.toMatch(/Rafiq|"fils"|AED/);
    expect(doc.title).toBe("Team cover, 16 November 2026 to 18 November 2026");
  });
});
