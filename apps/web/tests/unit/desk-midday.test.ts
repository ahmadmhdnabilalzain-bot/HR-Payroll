import { describe, expect, it } from "vitest";
import { demoWeather } from "../../src/desk/midday/demo-adapter";
import { middayDoc } from "../../src/desk/midday/doc";
import { IDEA, insideOf, mayOpen, minutesOf, picture, problemOf, settingOf,
  type Setting } from "../../src/desk/midday/model";
import type { WeatherPort } from "../../src/desk/midday/port";
import page from "../../src/desk/midday/page";
import { AR, EN, sayIn } from "../../src/desk/midday/words";
import { reduceDesk } from "../../src/desk/log";
import { resolveItem } from "../../src/item/resolve";
import { ctx, d, log, start, t } from "../helpers/desk";

const port = demoWeather(d.people.asOf);
const pic = (s = start("hr")) => picture(ctx(s), s, port);
const set = (s: ReturnType<typeof start>, data: Record<string, string |
  number>) => log(s, { idea: IDEA, kind: "midday-set", ref: "setting",
  data: { from: "2026-11-02", to: "2026-11-30", start: "12:30",
    end: "15:00", heat: 41, roles: "ops,ops-lead", ...data } });

describe("midday-break evidence", () => {
  it("starts from a labelled demo setting, with no legal number", () => {
    const p = pic();
    expect(p.setting.demo).toBe(true);
    expect(p.setting).toMatchObject({ start: "12:30", end: "15:00",
      heat: 41 });
    expect(p.adapter.demo).toBe(true);
  });
  it("lists the days at or over the threshold, and only those", () => {
    const p = pic();
    expect(p.read).toBe(29);
    expect(p.days.length).toBe(16);
    expect(p.days.every((x) => x.heat >= 41)).toBe(true);
    expect(p.days.every((x) => x.day >= "2026-11-02" &&
      x.day <= "2026-11-30")).toBe(true);
  });
  it("counts roster shifts that fall inside the break window", () => {
    const p = pic();
    expect(p.outdoor).toBe(2);
    expect(p.shiftTotal).toBe(22);
    expect(p.shiftTotal).toBe(p.days.reduce((n, x) => n + x.shifts.length,
      0));
    for (const x of p.days) for (const h of x.shifts) {
      expect(h.inside).toBeGreaterThan(0);
    }
    // A Sunday off the roster has no shift.
    expect(p.days.find((x) => x.day === "2026-11-15")!.shifts).toEqual([]);
  });
  it("a shift counts by overlap of its clock parts", () => {
    expect(insideOf([{ start: 480, end: 1020 }], 750, 900)).toBe(150);
    expect(insideOf([{ start: 480, end: 720 }, { start: 960, end: 1200 }],
      750, 900)).toBe(0);
    expect(insideOf([{ start: 480, end: 780 }], 750, 900)).toBe(30);
  });
  it("the company's own setting overrides the demo and undoes", () => {
    const s = set(start("hr"), { heat: 45, roles: "ops" });
    const p = pic(s);
    expect(p.setting).toMatchObject({ demo: false, heat: 45,
      roles: ["ops"] });
    expect(p.days.length).toBe(5);
    expect(p.outdoor).toBe(1);
    const back = reduceDesk(s, { type: "desk-unlog", seq: 1 });
    expect(settingOf(back).demo).toBe(true);
  });
  it("refuses a setting that cannot be read", () => {
    const base: Setting = { ...pic().setting };
    expect(problemOf({ ...base, from: "x" })).toBe("dates");
    expect(problemOf({ ...base, to: "2026-10-01" })).toBe("order");
    expect(problemOf({ ...base, to: "2027-06-01" })).toBe("long");
    expect(problemOf({ ...base, end: "12:00" })).toBe("hours");
    expect(problemOf({ ...base, heat: 4.5 })).toBe("heat");
    expect(problemOf({ ...base, roles: [] })).toBe("roles");
    expect(problemOf(base)).toBeNull();
    expect(minutesOf("24:00")).toBeNull();
    const s = set(start("hr"), { end: "12:00" });
    const p = pic(s);
    expect([p.problem, p.days.length]).toEqual(["hours", 0]);
  });
  it("a step per day is logged, and the latest wins", () => {
    let s = start("hr");
    s = log(s, { idea: IDEA, kind: "midday-break", ref: "2026-11-02" });
    expect(pic(s).withStep).toBe(1);
    s = log(s, { idea: IDEA, kind: "midday-moved", ref: "2026-11-02" });
    const x = pic(s).days.find((y) => y.day === "2026-11-02")!;
    expect(x.step?.kind).toBe("midday-moved");
    expect(pic(s).withStep).toBe(1);
  });
  it("reads another weather port, and only a day and a heat index", () => {
    const hot: WeatherPort = { info: { id: "other", demo: false,
      asOf: d.people.asOf }, readings: (from, to) => from === "2026-11-02"
      && to === "2026-11-30" ? [{ day: "2026-11-03", heatIndex: 50 },
        { day: "2026-11-05", heatIndex: 10 }] : [] };
    const s = start("hr");
    const p = picture(ctx(s), s, hot);
    expect(p.days.map((x) => x.day)).toEqual(["2026-11-03"]);
    expect(p.adapter.demo).toBe(false);
    for (const r of hot.readings("2026-11-02", "2026-11-30")) {
      expect(Object.keys(r).sort()).toEqual(["day", "heatIndex"]);
    }
  });
  it("a day past the roster says so and counts no shift", () => {
    const hot: WeatherPort = { info: { id: "o", demo: false, asOf: "" },
      readings: () => [{ day: "2027-03-01", heatIndex: 50 }] };
    const s = set(start("hr"), { from: "2027-03-01", to: "2027-03-02" });
    const x = picture(ctx(s), s, hot).days[0]!;
    expect([x.rosterRead, x.shifts.length]).toEqual([false, 0]);
  });
  it("is for HR and the General manager only, items included", () => {
    for (const r of ["hr", "gm"] as const) {
      expect(mayOpen(ctx(start(r)).viewer)).toBe(true);
    }
    for (const r of ["manager", "employee", "it"] as const) {
      expect(mayOpen(ctx(start(r)).viewer), r).toBe(false);
      expect(resolveItem({ d, s: start(r), time: t }, "desk",
        "midday.2026-11-02").status, r).not.toBe("ok");
    }
    expect(mayOpen({ ...ctx(start("hr")).viewer, readOnly: true }))
      .toBe(false);
    const f = resolveItem({ d, s: start("hr"), time: t }, "desk",
      "midday.2026-11-02");
    expect(f.status).toBe("ok");
    expect(resolveItem({ d, s: start("hr"), time: t }, "desk",
      "midday.2026-11-01").status).toBe("missing");
  });
  it("audit verbs carry no name, number or amount, and claim nothing", () => {
    for (const [k, v] of Object.entries(page.verbs)) {
      expect(k.startsWith("midday-")).toBe(true);
      expect(v, k).not.toMatch(/\d|AED|emp-|compl|approv/i);
    }
  });
  it("the file keeps evidence and claims no compliance", () => {
    const doc = middayDoc(pic(), d.people.asOf);
    const text = JSON.stringify(doc);
    expect(text).toContain("makes no claim");
    expect(text).not.toMatch(/approved|certif/i);
    expect(text).not.toMatch(/AED/);
  });
  it("English and Arabic words match, with no 'approved'", () => {
    const hold = (x: string): string => (x.match(/\{\w+\}/g) ?? []).sort()
      .join();
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const k of Object.keys(EN)) expect(hold(AR[k]!), k)
      .toBe(hold(EN[k]!));
    expect(Object.values(EN).join(" ")).not.toMatch(/approved/i);
    expect(sayIn("ar")("m.title")).not.toBe("m.title");
    expect(sayIn("en")("m.reading", { heat: 43, limit: 41 })).toBe(
      "Heat index 43, threshold 41.");
  });
});
