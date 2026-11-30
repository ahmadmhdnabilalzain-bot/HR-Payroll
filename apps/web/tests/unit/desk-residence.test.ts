import { describe, expect, it } from "vitest";
import page from "../../src/desk/residence/page";
import { residenceDoc } from "../../src/desk/residence/doc";
import { daysOf, declareProblem, IDEA, levelOf, mayOpen, picture,
  problemOf, settingOf, stepsOf, tripRef, tripsOf, visible, type Trip }
  from "../../src/desk/residence/model";
import { AR, EN, sayIn } from "../../src/desk/residence/words";
import { reduceDesk } from "../../src/desk/log";
import { resolveItem } from "../../src/item/resolve";
import { ctx, d, log, start, t } from "../helpers/desk";

const AS = d.people.asOf;
const pic = (s = start("hr")) => picture(ctx(s), s);
const declare = (s: ReturnType<typeof start>, by: string, from: string,
  to: string) => log(s, { idea: IDEA, kind: "trip-declare",
  ref: tripRef(by, from), data: { person: by, from, to } }, by);

describe("declared-travel residence tracker", () => {
  it("starts from a labelled demo setting and states no legal limit", () => {
    const x = pic().setting;
    expect(x).toMatchObject({ demo: true, limit: 180, look: 365,
      edges: false });
    expect(x.steps).toEqual([90, 60, 30]);
  });
  it("counts days away: the leaving day yes, the return day no", () => {
    const x = pic().setting;
    const trip = (from: string, to: string | null): Trip =>
      ({ ref: "r", personId: "p", from, to, seed: false });
    expect(daysOf(trip("2026-01-10", "2026-03-01"), x, AS)).toBe(50);
    expect(daysOf(trip("2026-08-10", null), x, AS)).toBe(79);
    expect(daysOf(trip("2026-09-10", "2026-09-10"), x, AS)).toBe(0);
    expect(daysOf(trip("2026-01-10", "2026-03-01"),
      { ...x, edges: true }, AS)).toBe(51);
    // Clipped to the look-back, whose first day is 2025-10-28.
    expect(daysOf(trip("2025-10-20", "2025-11-01"), x, AS)).toBe(4);
    expect(daysOf(trip("2027-01-01", "2027-02-01"), x, AS)).toBe(0);
  });
  it("adds trips per person and sorts the nearest to the limit first", () => {
    const rows = pic().rows;
    expect(rows.map((r) => [r.personId, r.away, r.left, r.level, r.step]))
      .toEqual([["emp-025", 188, -8, "over", null],
        ["emp-010", 154, 26, "near", 30],
        ["emp-005", 125, 55, "near", 60],
        ["emp-018", 100, 80, "near", 90],
        ["emp-012", 20, 160, "clear", null]]);
    expect(rows.find((r) => r.personId === "emp-010")!.onTrip).toBe(true);
    const p = pic();
    expect([p.alerts, p.over, p.trips]).toEqual([4, 1, 9]);
  });
  it("alert steps pick the smallest step reached", () => {
    expect(levelOf(91, [90, 60, 30])).toEqual({ level: "clear",
      step: null });
    expect(levelOf(90, [90, 60, 30])).toEqual({ level: "near", step: 90 });
    expect(levelOf(30, [90, 60, 30])).toEqual({ level: "near", step: 30 });
    expect(levelOf(0, [90, 60, 30]).level).toBe("over");
    expect(stepsOf("30, 90 60 90")).toEqual([90, 60, 30]);
  });
  it("a person declares a trip, then records the return", () => {
    let s = declare(start("employee"), "emp-028", "2026-10-01", "");
    let row = pic(s).rows.find((r) => r.personId === "emp-028")!;
    expect([row.away, row.onTrip]).toEqual([27, true]);
    s = log(s, { idea: IDEA, kind: "trip-return", ref: tripRef("emp-028",
      "2026-10-01"), data: { back: "2026-10-11" } }, "emp-028");
    row = pic(s).rows.find((r) => r.personId === "emp-028")!;
    expect([row.away, row.onTrip]).toEqual([10, false]);
    const back = reduceDesk(s, { type: "desk-unlog", seq: 2 });
    expect(pic(back).rows.find((r) => r.personId === "emp-028")!.away)
      .toBe(27);
  });
  it("validates a declared trip", () => {
    const x = pic().setting;
    const have = tripsOf(ctx(start("hr")), start("hr"));
    expect(declareProblem("x", "", false, "emp-001", have, x))
      .toBe("dates");
    expect(declareProblem("2026-10-01", "2026-10-01", false, "emp-001",
      have, x)).toBe("order");
    expect(declareProblem("2026-10-01", "", true, "emp-001", have, x))
      .toBeNull();
    expect(declareProblem("2026-08-10", "", true, "emp-010", have, x))
      .toBe("twice");
  });
  it("employees see only their own trips, HR and the GM see all", () => {
    const s = declare(start("employee"), "emp-028", "2026-10-01", "");
    const full = pic(s);
    for (const r of ["hr", "gm"] as const) {
      expect(visible(full, ctx({ ...s, role: r }).viewer).rows.length)
        .toBe(6);
    }
    const mine = visible(full, { ...ctx(s).viewer, role: "employee",
      me: "emp-028" });
    expect(mine.rows.map((r) => r.personId)).toEqual(["emp-028"]);
    expect(mine.trips).toBe(1);
    const other = visible(full, { ...ctx(s).viewer, role: "employee",
      me: "emp-099" });
    expect(other.rows).toEqual([]);
  });
  it("is closed to IT and read-only seats, and items follow", () => {
    const v = ctx(start("hr")).viewer;
    expect(mayOpen(v)).toBe(true);
    expect(mayOpen({ ...v, role: "employee" })).toBe(true);
    expect(mayOpen({ ...v, role: "it" })).toBe(false);
    expect(mayOpen({ ...v, readOnly: true })).toBe(false);
    const ref = "seed-1";
    expect(resolveItem({ d, s: start("hr"), time: t }, "desk",
      `residence.${ref}`).status).toBe("ok");
    expect(resolveItem({ d, s: start("it"), time: t }, "desk",
      `residence.${ref}`).status).not.toBe("ok");
    expect(resolveItem({ d, s: start("hr"), time: t }, "desk",
      "residence.nope").status).toBe("missing");
  });
  it("an own setting overrides the demo and can be refused", () => {
    const s = log(start("hr"), { idea: IDEA, kind: "res-set",
      ref: "setting", data: { limit: 120, steps: "30,15", look: 365,
        edges: true } });
    const x = settingOf(s);
    expect(x).toMatchObject({ demo: false, limit: 120, edges: true });
    expect(x.steps).toEqual([30, 15]);
    expect(problemOf({ ...x, limit: 0 })).toBe("limit");
    expect(problemOf({ ...x, steps: [] })).toBe("steps");
    expect(problemOf({ ...x, steps: [200] })).toBe("steps");
    expect(problemOf({ ...x, look: 3 })).toBe("look");
    expect(problemOf(x)).toBeNull();
  });
  it("audit verbs carry no name or number; no place is read", () => {
    for (const [k, v] of Object.entries(page.verbs)) {
      expect(v, k).not.toMatch(/\d|emp-|compl|approv|filed/i);
    }
    const doc = JSON.stringify(residenceDoc(pic(), (id) => id, AS));
    expect(doc).toContain("No place, login or device is read");
    expect(doc).not.toMatch(/approved|certif|permanent establishment/i);
  });
  it("English and Arabic words match, with no 'approved'", () => {
    const hold = (x: string): string => (x.match(/\{\w+\}/g) ?? []).sort()
      .join();
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const k of Object.keys(EN)) expect(hold(AR[k]!), k)
      .toBe(hold(EN[k]!));
    expect(Object.values(EN).join(" ")).not.toMatch(/approved/i);
    expect(sayIn("ar")("r.title")).not.toBe("r.title");
  });
});
