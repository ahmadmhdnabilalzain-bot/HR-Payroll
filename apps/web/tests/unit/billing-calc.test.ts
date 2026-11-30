import { describe, expect, it } from "vitest";
import {
  amountFor,
  type Basis,
  billable,
  buildDraft,
  hoursOf,
  rateFor,
  roundDiv,
  sheetKey,
  usedMinutes,
} from "../../src/billing/calc";
import { isWorkday, shiftMonth, weekdayOf } from "../../src/billing/dates";
import { PROJECTS, SEED_ENTRIES, SEED_SIGNED } from "../../src/billing/seed";
import type { BillEntry, BillProject } from "../../src/billing/types";

const project = (over: Partial<BillProject> = {}): BillProject => ({
  id: "p", clientId: "c", name: { en: "P", ar: "م" }, status: "active",
  budgetMinutes: 600, rounding: "half-up",
  rates: { roles: { analyst: 22000 }, people: { b: 24050 } }, ...over });

const e = (id: string, who: string, date: string, minutes: number,
  billable = true): BillEntry => ({ id, employeeId: who, projectId: "p",
  date, minutes, billable });

const people = { a: "analyst", b: "analyst", c: "none" } as const;
const basis = (signedOnly: boolean, signed: string[] = []): Basis => ({
  period: "2026-10", signedOnly,
  signed: (id, m) => signed.includes(sheetKey(id, m)),
  person: (id) => ({ id, jobKey: people[id as keyof typeof people] ?? "" }) });

describe("rounding", () => {
  it("settles a remainder by the named mode", () => {
    expect(roundDiv(5, 2, "half-up")).toBe(3);
    expect(roundDiv(5, 2, "half-even")).toBe(2);
    expect(roundDiv(7, 2, "half-even")).toBe(4);
    expect(roundDiv(5, 2, "down")).toBe(2);
    expect(roundDiv(5, 2, "up")).toBe(3);
    expect(roundDiv(4, 2, "up")).toBe(2);
    expect(roundDiv(7, 3, "half-up")).toBe(2);
    expect(roundDiv(8, 3, "half-up")).toBe(3);
  });

  it("prices minutes at an hourly rate in whole fils", () => {
    // 90 minutes at 22,000 fils an hour: exactly 33,000.
    expect(amountFor(90, 22000, "down")).toBe(33000);
    // 1 minute at 24,050 an hour is 400.83 fils.
    expect(amountFor(1, 24050, "half-up")).toBe(401);
    expect(amountFor(1, 24050, "down")).toBe(400);
    expect(amountFor(1, 24050, "up")).toBe(401);
    // 3 minutes at 22,150: 1,107.5 fils, a true half.
    expect(amountFor(3, 22150, "half-up")).toBe(1108);
    expect(amountFor(3, 22150, "half-even")).toBe(1108);
    expect(amountFor(9, 22150, "half-even")).toBe(3322);
    expect(amountFor(9, 22150, "half-up")).toBe(3323);
  });

  it("shows hours to two decimals without summing them", () => {
    expect(hoursOf(450)).toBe(7.5);
    expect(hoursOf(455)).toBe(7.58);
    expect(hoursOf(0)).toBe(0);
  });
});

describe("rates", () => {
  it("a person's own rate beats the role's, and no rate is null", () => {
    const p = project();
    expect(rateFor(p, { id: "b", jobKey: "analyst" }))
      .toEqual({ rateFils: 24050, from: "person" });
    expect(rateFor(p, { id: "a", jobKey: "analyst" }))
      .toEqual({ rateFils: 22000, from: "role" });
    expect(rateFor(p, { id: "c", jobKey: "none" })).toBeNull();
  });
});

describe("billable hours", () => {
  const entries = [
    e("1", "a", "2026-10-05", 480), e("2", "a", "2026-10-06", 450),
    e("3", "a", "2026-10-07", 60, false), e("4", "b", "2026-10-05", 300),
    e("5", "c", "2026-10-05", 120), e("6", "a", "2026-09-30", 480),
  ];

  it("counts every billable hour of the month when sign-off is not asked",
    () => {
      const r = billable(project(), entries, basis(false));
      expect(r.billableMinutes).toBe(480 + 450 + 300 + 120);
      expect(r.nonBillableMinutes).toBe(60);
      expect(r.waitingMinutes).toBe(0);
      // a: 930 min at 22,000; b: 300 at 24,050; c has no rate.
      expect(r.lines.map((l) => [l.employeeId, l.amountFils])).toEqual([
        ["a", 341000], ["b", 120250], ["c", 0]]);
      expect(r.unpricedMinutes).toBe(120);
      expect(r.totalFils).toBe(341000 + 120250);
    });

  it("counts only signed-off sheets when asked", () => {
    const r = billable(project(), entries,
      basis(true, [sheetKey("a", "2026-10")]));
    expect(r.lines.map((l) => l.employeeId)).toEqual(["a"]);
    expect(r.billableMinutes).toBe(930);
    expect(r.waitingMinutes).toBe(300 + 120);
    expect(r.totalFils).toBe(341000);
  });

  it("leaves other months and other projects out", () => {
    const r = billable(project(), [...entries,
      { ...e("7", "a", "2026-10-08", 600), projectId: "other" }],
    basis(false));
    expect(r.billableMinutes).toBe(480 + 450 + 300 + 120);
  });

  it("rounds once for the person, not for each day", () => {
    const many = [e("x1", "b", "2026-10-01", 1), e("x2", "b",
      "2026-10-02", 1), e("x3", "b", "2026-10-05", 1)];
    const r = billable(project({ rounding: "down" }), many, basis(false));
    // 3 minutes at 24,050: 1,202.5 down to 1,202 (per day: 3 x 400).
    expect(r.lines[0]?.amountFils).toBe(1202);
  });

  it("measures the budget over every month and any sign-off", () => {
    expect(usedMinutes(project(), entries)).toBe(480 + 450 + 300 + 120 +
      480);
  });
});

describe("the draft hand-over record", () => {
  const entries = [e("1", "a", "2026-10-05", 480),
    e("2", "b", "2026-10-05", 300), e("3", "c", "2026-10-05", 120)];
  const from = { id: "INV-D-001", client: { id: "c", name: "Client" },
    projectName: "P", by: "hr", on: "2026-10-27" };

  it("is built from signed-off hours only, with exact lines", () => {
    const signed = [sheetKey("a", "2026-10")];
    const d = buildDraft(project(), entries, basis(true, signed), from);
    expect(d).not.toBeNull();
    expect(d?.lines).toEqual([{ person: "a", minutes: 480, hours: 8,
      rateFils: 22000, amountFils: 176000, entryIds: ["1"] }]);
    expect(d?.totalFils).toBe(176000);
    expect(d).toMatchObject({ status: "draft", currency: "AED",
      rounding: "half-up", tax: null, signedOffOnly: true,
      handedBy: null, period: "2026-10" });
  });

  it("leaves a person with no rate out, never priced at zero", () => {
    const d = buildDraft(project(), entries, basis(false), from);
    expect(d?.lines.map((l) => l.person)).toEqual(["a", "b"]);
    expect(d?.totalFils).toBe(176000 + 120250);
  });

  it("is null when nothing priced is counted", () => {
    expect(buildDraft(project(), entries, basis(true), from)).toBeNull();
    expect(buildDraft(project(), [e("9", "c", "2026-10-05", 60)],
      basis(false), from)).toBeNull();
  });

  it("totals the lines it holds", () => {
    const d = buildDraft(project(), entries, basis(false), from);
    expect(d?.totalFils).toBe(d?.lines.reduce((n, l) => n + l.amountFils,
      0));
  });
});

describe("dates without a clock", () => {
  it("knows the weekday and the working week", () => {
    expect(weekdayOf("2026-10-27")).toBe(2);
    expect(weekdayOf("2026-10-01")).toBe(4);
    expect(isWorkday("2026-10-03")).toBe(false);
    expect(isWorkday("2026-10-05")).toBe(true);
  });

  it("steps months across a year end", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });
});

describe("the demo data", () => {
  it("keeps every project and entry coherent", () => {
    const ids = new Set(SEED_ENTRIES.map((x) => x.id));
    expect(ids.size).toBe(SEED_ENTRIES.length);
    for (const x of SEED_ENTRIES) {
      expect(PROJECTS.some((p) => p.id === x.projectId)).toBe(true);
      expect(Number.isInteger(x.minutes) && x.minutes > 0).toBe(true);
      expect(x.date <= "2026-10-27").toBe(true);
      expect(isWorkday(x.date)).toBe(true);
    }
    for (const p of PROJECTS) {
      for (const r of Object.values({ ...p.rates.roles,
        ...p.rates.people })) expect(Number.isInteger(r)).toBe(true);
    }
  });

  it("starts with some October sheets waiting, all September signed",
    () => {
      expect(SEED_SIGNED.has("emp-022|2026-09")).toBe(true);
      expect(SEED_SIGNED.has("emp-017|2026-10")).toBe(false);
    });
});
