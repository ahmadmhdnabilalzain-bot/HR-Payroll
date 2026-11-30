import { describe, expect, it } from "vitest";
import { demoBuilding } from "../../src/desk/building/demo-adapter";
import { buildingDoc } from "../../src/desk/building/doc";
import { closeTask, clampPct, DEFAULT_PCT, IDEA, mayOpen, picture,
  settingOf, tenths, toLookAt, WINDOW_DAYS, weekdayOf }
  from "../../src/desk/building/model";
import { DAY_KEYS, ZONE_KEYS, type BuildingPort }
  from "../../src/desk/building/port";
import { AR, EN, sayIn } from "../../src/desk/building/words";
import { resolveItem } from "../../src/item/resolve";
import { ctx, d, log, start, t } from "../helpers/desk";

const asOf = d.people.asOf;
const demo = demoBuilding(asOf);
const pic = (s = start("hr"), port: BuildingPort = demo) =>
  picture(ctx(s), s, port);
const row = (id: string, p = pic()) =>
  p.rows.find((r) => r.zone.id === id)!;

describe("the building port contract", () => {
  it("returns only counts and kWh: no key can identify a person", () => {
    for (const z of demo.zones()) {
      expect(Object.keys(z).sort()).toEqual([...ZONE_KEYS].sort());
    }
    for (const x of demo.days()) {
      expect(Object.keys(x).sort()).toEqual([...DAY_KEYS].sort());
      for (const k of ["average", "peak", "kwh"] as const) {
        expect(Number.isInteger(x[k]), k).toBe(true);
        expect(x[k]).toBeGreaterThanOrEqual(0);
      }
      expect(x.day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(demo.zones().some((z) => z.id === x.zone)).toBe(true);
    }
    const all = [...ZONE_KEYS, ...DAY_KEYS].join(" ");
    expect(all).not.toMatch(
      /person|name|badge|card|door|wifi|mac|device|employee|user|who|loc/i);
  });
  it("the demo adapter is labelled and never reads past today", () => {
    expect(demo.adapter.demo).toBe(true);
    expect(demo.label.en).toMatch(/^Demo adapter/);
    expect(demo.days().every((x) => x.day < asOf)).toBe(true);
    expect(demo.days().every((x) => weekdayOf(x.day) >= 1 &&
      weekdayOf(x.day) <= 5)).toBe(true);
  });
});

describe("the building page: the arithmetic", () => {
  it("reads four zones over the weekdays of four weeks", () => {
    const p = pic();
    expect(p.rows.map((r) => r.zone.id)).toEqual(["A2", "B3", "C1", "L0"]);
    expect(p.days).toBe(19);
    expect(WINDOW_DAYS).toBe(28);
    for (const r of p.rows) expect(r.days).toBe(19);
  });
  it("average, peak, kWh and kWh per occupant-day add up", () => {
    const p = pic();
    const days = demo.days().filter((x) => x.zone === "B3");
    const r = row("B3", p);
    const sum = days.reduce((n, x) => n + x.average, 0);
    expect(r.sumAverage).toBe(sum);
    expect(r.avgTenths).toBe(Math.round(sum * 10 / days.length));
    expect(r.peak).toBe(Math.max(...days.map((x) => x.peak)));
    expect(r.kwh).toBe(days.reduce((n, x) => n + x.kwh, 0));
    expect(r.perOccTenths).toBe(Math.round(r.kwh * 10 / sum));
    expect(p.totalKwh).toBe(p.rows.reduce((n, x) => n + x.kwh, 0));
    expect(tenths(123)).toBe("12.3");
    expect(tenths(5)).toBe("0.5");
  });
  it("a zone with no one counted has no kWh per occupant-day", () => {
    const empty: BuildingPort = { ...demo, days: () =>
      demo.days().map((x) => ({ ...x, average: 0, peak: 0 })) };
    expect(row("A2", pic(start("hr"), empty)).perOccTenths).toBeNull();
  });
});

describe("the building page: proposals", () => {
  it("proposes B3 and C1 at the starting level, with the weekdays", () => {
    expect(settingOf(start("hr")).pct).toBe(DEFAULT_PCT);
    const p = pic();
    expect(toLookAt(p).map((r) => r.zone.id)).toEqual(["B3", "C1"]);
    expect(row("B3", p).under).toEqual([3, 4, 5]);
    expect(row("C1", p).under).toEqual([5]);
    expect(row("A2", p).under).toEqual([]);
    expect(row("A2", p).state).toBeNull();
  });
  it("each weekday is the mean peak over the seats, in whole percent", () => {
    const w = row("B3").weekdays.find((x) => x.wd === 3)!;
    const peaks = demo.days().filter((x) => x.zone === "B3" &&
      weekdayOf(x.day) === 3).map((x) => x.peak);
    expect(w.days).toBe(peaks.length);
    expect(w.sumPeak).toBe(peaks.reduce((n, x) => n + x, 0));
    expect(w.pct).toBe(Math.round(w.sumPeak * 100 / (40 * w.days)));
    expect(w.under).toBe(true);
  });
  it("follows the company's setting, the latest entry winning", () => {
    let s = log(start("hr"), { idea: IDEA, kind: "bld-setting",
      ref: "setting", data: { pct: 10 } });
    expect(toLookAt(pic(s))).toEqual([]);
    s = log(s, { idea: IDEA, kind: "bld-setting", ref: "setting",
      data: { pct: 60 } });
    expect(toLookAt(pic(s)).map((r) => r.zone.id))
      .toEqual(["A2", "B3", "C1", "L0"].filter((z) =>
        row(z, pic(s)).under.length > 0));
    expect(row("A2", pic(s)).under.length).toBeGreaterThan(0);
    expect(clampPct(0)).toBe(5);
    expect(clampPct(999)).toBe(90);
  });
  it("a weekday with fewer than two days is not judged", () => {
    const few: BuildingPort = { ...demo, days: () => demo.days()
      .filter((x) => weekdayOf(x.day) !== 3 ||
        x.day === "2026-11-04") };
    expect(row("B3", pic(start("hr"), few)).under).toEqual([4, 5]);
  });
  it("books a review or leaves it, and the log decides", () => {
    let s = log(start("hr"), { idea: IDEA, kind: "bld-book", ref: "B3",
      data: { taskId: "task-new-1" } });
    s = log(s, { idea: IDEA, kind: "bld-skip", ref: "C1" });
    const p = pic(s);
    expect([row("B3", p).state, row("B3", p).taskId])
      .toEqual(["booked", "task-new-1"]);
    expect(row("C1", p).state).toBe("left");
    expect(toLookAt(p)).toEqual([]);
  });
  it("the task names a zone and weekdays, never a person", () => {
    const r = row("B3");
    const task = closeTask(r, 30, asOf, sayIn("en"));
    expect(task.title).toBe(
      "Zone B3 Project floor: consider closing on Wednesdays, " +
      "Thursdays, Fridays");
    expect(task.note).toContain("not a finding");
  });
});

describe("the port swap, seats, files and words", () => {
  it("reads whatever adapter it is given", () => {
    const one: BuildingPort = {
      adapter: { id: "other", demo: false, asOf },
      label: { en: "Other", ar: "آخر" },
      zones: () => [{ id: "Z", label: "Zone Z", capacity: 10 }],
      days: () => [{ zone: "Z", day: "2026-10-20", average: 2, peak: 3,
        kwh: 40 }] };
    const p = pic(start("hr"), one);
    expect(p.rows.length).toBe(1);
    expect([p.rows[0]!.kwh, p.rows[0]!.perOccTenths]).toEqual([40, 200]);
    expect(p.demo).toBe(false);
  });
  it("only HR and the General manager open it", () => {
    for (const r of ["hr", "gm"] as const) {
      expect(mayOpen(ctx(start(r)).viewer), r).toBe(true);
    }
    for (const r of ["manager", "employee", "it"] as const) {
      expect(mayOpen(ctx(start(r)).viewer), r).toBe(false);
    }
    expect(mayOpen(ctx({ ...start("hr"), readOnly: true }).viewer))
      .toBe(false);
  });
  it("a zone is an item page for the office seats only", () => {
    const ok = resolveItem({ d, s: start("hr"), time: t }, "desk",
      "building.B3");
    if (ok.status !== "ok") throw new Error("not ok");
    expect(ok.model.pay).toBe(false);
    expect(ok.model.what).toMatch(/Wednesdays/);
    expect(resolveItem({ d, s: start("it"), time: t }, "desk",
      "building.B3").status).not.toBe("ok");
    expect(resolveItem({ d, s: start("hr"), time: t }, "desk",
      "building.nope").status).toBe("missing");
  });
  it("the file holds counts and kWh and no amount", () => {
    const doc = buildingDoc(pic(), demo.label.en, asOf);
    expect(JSON.stringify(doc)).not.toMatch(/fils|AED/);
    expect(doc.sections[0]!.table!.rows.length).toBe(4);
  });
  it("every English word has an Arabic one, same placeholders", () => {
    const ph = (s: string): string => (s.match(/\{\w+\}/g) ?? []).sort()
      .join();
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const k of Object.keys(EN)) {
      expect(ph(AR[k]!), k).toBe(ph(EN[k]!));
      expect(/approved/i.test(EN[k]! + AR[k]!), k).toBe(false);
    }
  });
  it("offers no lone-worker or door-alert feature", () => {
    const text = Object.values(EN).join(" ");
    expect(text).toMatch(/no lone-worker or door-alert feature/);
  });
});
