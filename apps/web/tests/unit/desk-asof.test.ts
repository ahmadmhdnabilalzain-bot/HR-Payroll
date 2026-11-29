import { describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import { demoCompany } from "../../src/tenant/company";
import { NOTE_ENGINE, NOTE_PAY, snapshotDoc }
  from "../../src/desk/asof/doc";
import { FORBIDDEN_WORDS } from "../../src/desk/data";
import { AHEAD_DAYS, earliestOf, latestOf, mayOpen, offsetOf, snapshotOf }
  from "../../src/desk/asof/model";
import { csvOfSheets, sheetsFor } from "../../src/lib/exportData";
import { ctx, start } from "../helpers/desk";

describe("the company on a date", () => {
  const co = demoCompany();
  const today = "2026-10-27";
  it("today is the staff list: 30 people, the leaver is not counted", () => {
    const x = snapshotOf(co, today, today);
    expect(x.direction).toBe("today");
    expect(x.headcount).toBe(30);
    expect(x.byDept.reduce((n, r) => n + r.count, 0)).toBe(30);
    expect(x.events).toEqual([]);
  });
  it("a past date counts who was employed then", () => {
    const x = snapshotOf(co, today, "2026-10-01");
    expect(x.direction).toBe("past");
    expect(x.headcount).toBe(30);
    expect(x.leftSince).toEqual(["James Whitfield"]);
    expect(snapshotOf(co, today, "2026-10-01", (id) => `D:${id}`)
      .byDept[0]!.name).toMatch(/^D:/);
    expect(x.joinedSince).toEqual(["Kavya Iyer"]);
    const before = snapshotOf(co, today, "2026-09-30");
    expect(before.headcount).toBe(30);
    const old = snapshotOf(co, today, "2019-04-01");
    expect(old.headcount).toBeLessThan(30);
    expect(old.headcount).toBeGreaterThan(0);
  });
  it("pay and the engine's figures move with the people employed", () => {
    const now = snapshotOf(co, today, today);
    const then = snapshotOf(co, today, "2024-01-01");
    expect(then.basicBill < now.basicBill).toBe(true);
    expect(then.entitlement! < now.entitlement!).toBe(true);
    expect(now.basicBill > fils(0n)).toBe(true);
  });
  it("shows no figure, not a wrong one, where the engine has no rules",
    () => {
      const x = snapshotOf(co, today, "2019-04-01");
      expect(x.entitlement).toBeNull();
      expect(x.leaveValue).toBeNull();
      expect(x.missing).toBe("no-rules");
      expect(x.headcount).toBeGreaterThan(0);
      expect(JSON.stringify(snapshotDoc(x, today), (_k, v) =>
        typeof v === "bigint" ? v.toString() : v))
        .toContain("No rules for this date");
  });
  it("a coming date lists the dated events between today and then", () => {
    const x = snapshotOf(co, today, "2027-03-01");
    expect(x.direction).toBe("future");
    expect(x.events.length).toBeGreaterThan(0);
    expect(x.events.every((e) => e.date > today && e.date <= x.date))
      .toBe(true);
    expect(x.entitlement).toBeNull();
    expect(x.leaveValue).toBeNull();
    expect(x.missing).toBe("future");
    expect(JSON.stringify(snapshotDoc(x, today), (_k, v) =>
      typeof v === "bigint" ? v.toString() : v))
      .toContain("Not projected for a coming date");
  });
  it("uses no word that makes a figure read as financial promotion", () => {
    const texts = [NOTE_PAY, NOTE_ENGINE];
    for (const date of ["2024-01-01", today, "2027-03-01"]) {
      const doc = snapshotDoc(snapshotOf(co, today, date), today);
      texts.push(JSON.stringify(doc, (_k, v) => typeof v === "bigint"
        ? v.toString() : v));
    }
    for (const t of texts) {
      for (const re of FORBIDDEN_WORDS) expect(t, String(re)).not.toMatch(re);
    }
  });
  it("clamps a date outside the range instead of failing", () => {
    expect(snapshotOf(co, today, "1990-01-01").date).toBe(earliestOf(co));
    expect(snapshotOf(co, today, "1990-01-01").entitlement).toBeNull();
    expect(snapshotOf(co, today, "2099-01-01").date).toBe(latestOf(today));
    expect(offsetOf(today, latestOf(today))).toBe(AHEAD_DAYS);
  });
  it("says that past pay uses today's rates, in the file too", () => {
    const x = snapshotOf(co, today, "2024-01-01");
    const doc = snapshotDoc(x, today);
    expect(JSON.stringify(doc, (_k, v) => typeof v === "bigint"
      ? v.toString() : v)).toContain(NOTE_PAY);
    const csv = csvOfSheets(sheetsFor(doc, { hideAmounts: true,
      role: "hr" }));
    expect(csv).not.toMatch(/\d{1,3},\d{3}\.\d{2}/);
  });
  it("is for HR and the General manager only", () => {
    expect(mayOpen(ctx(start("hr")).viewer)).toBe(true);
    expect(mayOpen(ctx(start("gm")).viewer)).toBe(true);
    for (const role of ["manager", "employee", "it"] as const) {
      expect(mayOpen(ctx(start(role)).viewer), role).toBe(false);
    }
    expect(mayOpen(ctx({ ...start("gm"), readOnly: true }).viewer))
      .toBe(false);
  });
});
