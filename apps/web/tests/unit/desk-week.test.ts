import { describe, expect, it } from "vitest";
import { weekDoc } from "../../src/desk/week/doc";
import { hm, IDEA, keyOf, mayOpen, mayRead, mondayOf, sentTo,
  summaryWords, teamWeek, weekOf } from "../../src/desk/week/model";
import { resolveItem } from "../../src/item/resolve";
import { csvOfSheets, sheetsFor } from "../../src/lib/exportData";
import { ctx, d, log, start, t } from "../helpers/desk";

const send = (s: ReturnType<typeof start>, by: string, monday: string) =>
  log(s, { idea: IDEA, kind: "week-send", ref: keyOf(by, monday) }, by);

describe("my week from tasks and time", () => {
  it("finds the Monday of a week, and the weeks either side", () => {
    expect(mondayOf("2026-10-27")).toBe("2026-10-26");
    expect(mondayOf("2026-10-26")).toBe("2026-10-26");
    expect(mondayOf("2026-11-01")).toBe("2026-10-26");
    expect(mondayOf("2026-10-27", -1)).toBe("2026-10-19");
  });
  it("sets the clocked days and the tasks due side by side", () => {
    const c = ctx(start("hr"));
    const w = weekOf(c, t.days, "emp-028", "2026-10-19");
    expect(w.minutes).toBe(2400);
    expect(w.clockedDays).toBe(5);
    expect(w.tasks.map((x) => x.id)).toEqual(["wt-emp-028-1"]);
    expect([w.done, w.open, w.late]).toEqual([1, 0, 0]);
    expect(w.days.map((x) => x.name)).toEqual(["Mon", "Tue", "Wed", "Thu",
      "Fri", "Sat", "Sun"]);
    expect(w.days[5]!.off).toBe("weekend");
    const now = weekOf(c, t.days, "emp-028", "2026-10-26");
    expect(now.minutes).toBe(960);
    expect([now.done, now.open, now.late]).toEqual([0, 3, 0]);
    expect(summaryWords(now)).toBe("16 h 00 min clocked over 2 days. " +
      "3 tasks were due: 0 done, 3 open.");
  });
  it("says so when nothing was clocked or due", () => {
    const w = weekOf(ctx(start("hr")), t.days, "emp-028", "2026-08-03");
    expect(summaryWords(w)).toBe("No time clocked. No tasks were due.");
    expect(hm(75)).toBe("1 h 15 min");
  });
  it("is for any working seat and no read-only seat", () => {
    for (const r of ["hr", "gm", "manager", "employee", "it"] as const) {
      expect(mayOpen(ctx(start(r)).viewer), r).toBe(true);
    }
    expect(mayOpen(ctx({ ...start("gm"), readOnly: true }).viewer))
      .toBe(false);
  });
});

describe("a week a person sent", () => {
  const s = send(start("manager"), "emp-017", "2026-10-26");
  it("reaches the approver and HR, not a peer or IT", () => {
    expect(sentTo(ctx(s), s).length).toBe(1);
    const hr = send(start("hr"), "emp-017", "2026-10-26");
    expect(sentTo(ctx(hr), hr).length).toBe(1);
    const peer = { ...send(start("employee"), "emp-017", "2026-10-26"),
      meId: "emp-018" };
    expect(sentTo(ctx(peer), peer)).toEqual([]);
    expect(mayRead(ctx(peer), "emp-017")).toBe(false);
    const it_ = send(start("it"), "emp-017", "2026-10-26");
    expect(sentTo(ctx(it_), it_)).toEqual([]);
  });
  it("reaches an IT manager who is the approver, who reads it on the " +
    "desk page and not as an item", () => {
    const it_ = send(start("it"), "emp-031", "2026-10-26");
    expect(sentTo(ctx(it_), it_).length).toBe(1);
    expect(mayRead(ctx(it_), "emp-031")).toBe(true);
    expect(resolveItem({ d, s: it_, time: t }, "desk",
      "week.emp-031_2026-10-26").status).not.toBe("ok");
    const f = resolveItem({ d, s: { ...it_, role: "hr" }, time: t },
      "desk", "week.emp-031_2026-10-26");
    if (f.status !== "ok") throw new Error("not ok");
    expect(f.model.record?.href).toBe("#/desk/week/emp-031_2026-10-26");
  });
  it("the owner does not see their own send in the incoming list", () => {
    const own = send(start("employee"), "emp-017", "2026-10-26");
    expect(sentTo(ctx(own), own)).toEqual([]);
    expect(mayRead(ctx(own), "emp-017")).toBe(true);
  });
  it("opens as an item for the person, the approver and HR only", () => {
    const id = "week.emp-017_2026-10-26";
    const open = (role: "hr" | "gm" | "manager" | "employee" | "it",
      meId?: string): string => resolveItem({ d, time: t, s: {
      ...s, role, meId: meId ?? null } }, "desk", id).status;
    expect(open("hr")).toBe("ok");
    expect(open("gm")).toBe("ok");
    expect(open("manager")).toBe("ok");
    expect(open("employee")).toBe("ok");
    expect(open("employee", "emp-018")).toBe("missing");
    expect(open("it")).not.toBe("ok");
    const unsent = start("hr");
    expect(resolveItem({ d, s: unsent, time: t }, "desk", id).status)
      .toBe("missing");
  });
  it("the file carries the week and no pay", () => {
    const w = weekOf(ctx(s), t.days, "emp-017", "2026-10-19");
    const doc = weekDoc(w, "Jose Reyes", d.people.asOf);
    const csv = csvOfSheets(sheetsFor(doc, undefined));
    expect(csv).toContain("Arrival logged");
    expect(csv).toContain("10 h 30 min");
    expect(JSON.stringify(doc)).not.toMatch(/AED|salary|basic/i);
  });
});

describe("tasks across a team", () => {
  it("a line manager of fewer than five sees no count", () => {
    const x = teamWeek(ctx(start("manager")), "2026-10-26")!;
    expect(x.masked).toBe(true);
  });
  it("HR sees the company's count; an employee sees none", () => {
    const x = teamWeek(ctx(start("hr")), "2026-10-26")!;
    expect(x.masked).toBe(false);
    expect(x.people).toBe(30);
    expect(x.due).toBeGreaterThan(0);
    expect(teamWeek(ctx(start("employee")), "2026-10-26")).toBeNull();
    expect(teamWeek(ctx(start("it")), "2026-10-26")).toBeNull();
  });
});
