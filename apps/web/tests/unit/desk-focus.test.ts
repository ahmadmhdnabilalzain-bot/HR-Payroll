import { afterEach, describe, expect, it } from "vitest";
import { setTenantConfig } from "../../src/tenant/tenant";
import { resolveItem } from "../../src/item/resolve";
import { csvOfSheets, sheetsFor } from "../../src/lib/exportData";
import { demoCalendar } from "../../src/desk/focus/demo-adapter";
import { focusDoc } from "../../src/desk/focus/doc";
import {
  blocksOf, costOf, filsFromText, IDEA, mayOpen, picture, ratesOf,
  seesCost, weekdayOf, whyNotBlock, whyOf,
} from "../../src/desk/focus/model";
import type { CalendarPort } from "../../src/desk/focus/port";
import page from "../../src/desk/focus/page";
import { AR, EN, sayIn } from "../../src/desk/focus/words";
import { ctx, d, log, start, t } from "../helpers/desk";

afterEach(() => setTenantConfig(null));

const pic = (s = start("hr")) => {
  const c = ctx(s);
  return picture(c, demoCalendar(c.s.meetings.items, c.asOf));
};
const day = (iso: string): string => iso;

describe("calendar focus", () => {
  it("reads four meetings in the next fourteen days", () => {
    const p = pic();
    expect(p.events.map((e) => e.ref)).toEqual(["MT-0001@2026-10-27",
      "MT-0002@2026-10-27", "MT-0003@2026-10-28", "MT-0001@2026-11-03"]);
    expect(p.to).toBe("2026-11-09");
  });
  it("lists the meetings that cut across a focus block", () => {
    const p = pic();
    expect(p.proposals.map((x) => x.minutes)).toEqual([30, 30, 45, 30]);
    expect(p.proposals.every((x) => x.state === "open")).toBe(true);
  });
  it("counts only the overlap, and a block twice over once", () => {
    const s = log(start("hr"), { idea: IDEA, kind: "focus-add",
      ref: "emp-018", data: { day: 1, from: "08:45", to: "09:15" } });
    const x = pic(s).proposals.find((q) => q.event.ref ===
      "MT-0001@2026-10-27")!;
    expect(x.cuts).toEqual([{ personId: "emp-018", minutes: 30 }]);
  });
  it("weekday is read without a clock", () => {
    expect(weekdayOf("2026-10-27")).toBe(1);
    expect(weekdayOf("2026-10-25")).toBe(6);
  });
  it("meeting cost is minutes x the sum of the grade-band rates", () => {
    const c = ctx(start("hr"));
    const e = pic().events[0]!;
    const k = costOf(c, e, ratesOf(c));
    expect(BigInt(k.sumRate)).toBe(40000n);
    expect(BigInt(k.cost)).toBe(20000n);
    expect(pic().totalCost).not.toBeNull();
    expect(BigInt(pic().totalCost!)).toBe(104500n);
  });
  it("a rate the company enters replaces the sample one", () => {
    const s = log(start("hr"), { idea: IDEA, kind: "rate-set",
      ref: "grade-1", data: { fils: 9000 } });
    const r = ratesOf(ctx(s)).find((x) => x.grade === 1)!;
    expect(r.source).toBe("entered");
    expect(BigInt(r.perHour)).toBe(9000n);
    expect(BigInt(pic(s).costs[0]!.cost)).toBe(22250n);
  });
  it("a grade with no rate is left out and counted", () => {
    const c = ctx(start("hr"));
    const e = pic().events[0]!;
    const k = costOf(c, e, ratesOf(c).filter((r) => r.grade !== 7));
    expect(k.unrated).toBe(1);
    expect(BigInt(k.cost)).toBe(12000n);
  });
  it("only HR and the GM see a cost; IT and read-only are shut out", () => {
    for (const role of ["manager", "employee"] as const) {
      const p = pic(start(role));
      expect(p.costs, role).toEqual([]);
      expect(p.totalCost).toBeNull();
      expect(p.rates).toEqual([]);
      expect(p.teams.every((x) => x.cost === null)).toBe(true);
    }
    expect(seesCost(ctx(start("gm")).viewer)).toBe(true);
    expect(mayOpen(ctx(start("it")).viewer)).toBe(false);
    expect(mayOpen(ctx({ ...start("hr"), readOnly: true }).viewer))
      .toBe(false);
    expect(mayOpen(ctx(start("employee")).viewer)).toBe(true);
  });
  it("an employee sees only their own meetings and no team table", () => {
    const s = start("employee");
    const me = ctx(s).viewer.me;
    const p = pic(s);
    expect(p.teams).toEqual([]);
    for (const e of p.events) expect(e.attendeeIds).toContain(me);
  });
  it("teams under three people are added together", () => {
    const p = pic();
    expect(p.teams.map((x) => x.key)).toEqual(["dept-ops", "small"]);
    expect(p.teams[1]!.people).toBe(10);
    expect(p.teams.reduce((n, x) => n + x.cutMeetings, 0)).toBe(4);
  });
  it("a focus block is added, refused when wrong, and taken off", () => {
    expect(whyNotBlock(5, "09:00", "10:00")).toBe("day");
    expect(whyNotBlock(1, "09:00", "08:00")).toBe("order");
    expect(whyNotBlock(1, "04:00", "08:00")).toBe("time");
    expect(whyNotBlock(1, "9", "10")).toBe("time");
    const s = log(start("hr"), { idea: IDEA, kind: "focus-add",
      ref: "emp-028", data: { day: 0, from: "09:00", to: "10:00" } });
    const added = blocksOf(ctx(s)).find((b) => b.personId === "emp-028")!;
    expect(added.id).toBe("L1");
    const gone = log(s, { idea: IDEA, kind: "focus-drop", ref: "L1" });
    expect(blocksOf(ctx(gone)).some((b) => b.id === "L1")).toBe(false);
  });
  it("asking an organiser or leaving it changes the state", () => {
    const a = log(start("hr"), { idea: IDEA, kind: "focus-ask",
      ref: "MT-0003@2026-10-28", data: { taskId: "task-new-1" } });
    expect(pic(a).proposals.find((x) => x.event.ref ===
      "MT-0003@2026-10-28")!.state).toBe("asked");
    const k = log(start("hr"), { idea: IDEA, kind: "focus-keep",
      ref: "MT-0003@2026-10-28" });
    expect(pic(k).proposals.find((x) => x.event.ref ===
      "MT-0003@2026-10-28")!.state).toBe("kept");
  });
  it("a second adapter gives the same arithmetic on its own data", () => {
    const c = ctx(start("hr"));
    const other: CalendarPort = { info: { id: "other", demo: false,
      asOf: c.asOf }, events: () => [{ ref: "X@2026-10-28",
      date: "2026-10-28", start: "09:00", end: "10:00",
      organiserId: "emp-028", attendeeIds: ["emp-001", "emp-028"] }] };
    const p = picture(c, other);
    expect(p.proposals.length).toBe(1);
    expect(p.proposals[0]!.minutes).toBe(30);
    // grades 10 and 8: (35000 + 20000) x 60 / 60
    expect(BigInt(p.totalCost!)).toBe(55000n);
  });
  it("the port contract carries no title, body or notes", () => {
    const e = demoCalendar(ctx(start("hr")).s.meetings.items, "2026-10-27")
      .events("2026-10-27", "2026-10-28")[0]!;
    expect(Object.keys(e).sort()).toEqual(["attendeeIds", "date", "end",
      "organiserId", "ref", "start"]);
    expect(demoCalendar([], "2026-10-27").info.demo).toBe(true);
  });
  it("the audit words carry no name, account or amount", () => {
    for (const v of Object.values(page.verbs)) {
      expect(v).not.toMatch(/\d|emp-|AED|approved/i);
    }
  });
  it("an amount reads without floats", () => {
    expect(filsFromText("120")).toBe(12000n);
    expect(filsFromText("120.5")).toBe(12050n);
    expect(filsFromText("120.505")).toBeNull();
    expect(filsFromText("-1")).toBeNull();
  });
  it("every figure has an explanation that adds up", () => {
    const p = pic();
    const m = whyOf("minutes", p, day).at(-1)!;
    expect(m.vars).toEqual({ sum: "30 + 30 + 45 + 30", min: 135 });
    expect(whyOf("events", p, day).length).toBe(6);
    expect(whyOf("cuts", p, day).length).toBe(6);
    const cost = whyOf("cost", p, day);
    expect(cost.some((l) => l.key === "x.cost.total")).toBe(true);
    expect(cost.filter((l) => l.key.startsWith("x.cost.rate")).length)
      .toBe(10);
  });
  it("the item page names a day and an organiser, never a title", () => {
    const s = start("hr");
    const r = resolveItem({ d, s, time: t }, "desk",
      "focus.MT-0003@2026-10-28");
    expect(r.status).toBe("ok");
    const none = resolveItem({ d, s: start("it"), time: t }, "desk",
      "focus.MT-0003@2026-10-28");
    expect(none.status).toBe("missing");
  });
  it("the file lists teams and meetings, no person", () => {
    const doc = focusDoc(pic(), true, "2026-10-27", "en");
    const csv = csvOfSheets(sheetsFor(doc, undefined));
    expect(csv).toContain("Meetings to consider moving");
    expect(csv).not.toMatch(/emp-0|Arjun|Jose/);
  });
});

describe("the words", () => {
  const holes = (text: string): string[] =>
    [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();
  it("every English key has an Arabic one with the same placeholders", () => {
    for (const k of Object.keys(EN)) {
      expect(AR[k], k).toBeDefined();
      expect(holes(AR[k]!), k).toEqual(holes(EN[k]!));
    }
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
  });
  it("never says approved", () => {
    for (const v of [...Object.values(EN), ...Object.values(AR)]) {
      expect(v).not.toMatch(/approv/i);
    }
  });
  it("fills the placeholders", () => {
    expect(sayIn("en")("p.taskTitle", { date: "x", start: "09:00" }))
      .toBe("Consider moving the meeting on x at 09:00");
  });
});
