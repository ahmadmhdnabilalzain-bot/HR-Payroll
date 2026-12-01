import { describe, expect, it } from "vitest";
import { MINUS } from "../money";
import type {
  HomeView, LeaveBalanceView, PayslipDetail, TodayView,
} from "../views";
import {
  badgeText, clockCard, daysLeftText, homeTiles, leaveCard,
  payslipRows, statusKey, VIEWMODEL_KEYS, workedText,
} from "./index";

const today = (over: Partial<TodayView>): TodayView => ({
  date: "2026-11-26", phase: "working", events: [],
  next: ["break-start", "out"], workedMinutes: 425,
  shift: { id: "sh-hq", label: "Day", start: 480, end: 1080,
    breakMinutes: 60 },
  ...over,
});

describe("clockCard", () => {
  it("uses the first next kind as the primary action", () => {
    const c = clockCard(today({}), "en");
    expect(c.primary?.label.key).toBe("today.breakStart");
    expect(c.secondary.map((s) => s.kind)).toEqual(["out"]);
    expect(c.workedText).toBe("7 h 05 min");
    expect(c.phase.key).toBe("today.phase.working");
  });

  it("has no primary action once the day is done", () => {
    const c = clockCard(today({ phase: "done", next: [] }), "en");
    expect(c.primary).toBeNull();
    expect(c.phase.key).toBe("today.phase.done");
  });

  it("formats worked time in both languages and rejects bad input", () => {
    expect(workedText(0, "en")).toBe("0 h 00 min");
    expect(workedText(65, "ar")).toBe("1 س 05 د");
    expect(() => workedText(-1, "en")).toThrow(RangeError);
  });
});

describe("statusKey and daysLeftText", () => {
  it("maps statuses to keys", () => {
    expect(statusKey("pending")).toBe("status.pending");
    expect(statusKey("due-today")).toBe("status.dueToday");
    expect(statusKey("no-record")).toBe("status.noRecord");
  });

  it("describes days left", () => {
    expect(daysLeftText(-3)).toEqual(
      { key: "days.expired", params: { days: 3 } });
    expect(daysLeftText(0).key).toBe("days.today");
    expect(daysLeftText(1).key).toBe("days.one");
    expect(daysLeftText(12)).toEqual(
      { key: "days.many", params: { days: 12 } });
    expect(() => daysLeftText(1.5)).toThrow(RangeError);
  });
});

describe("homeTiles", () => {
  const home: HomeView = {
    person: { id: "p", name: { en: "A", ar: "أ" },
      title: { en: "T", ar: "ت" }, role: "manager",
      roleWord: { en: "Team manager", ar: "مدير" } },
    jobs: [
      { id: "approvals", badge: 120 }, { id: "today", badge: null },
      { id: "tasks", badge: 3 }, { id: "away", badge: 0 },
    ],
  };

  it("keeps order and caps badges", () => {
    const t = homeTiles(home);
    expect(t.map((x) => x.id))
      .toEqual(["approvals", "today", "tasks", "away"]);
    expect(t.map((x) => x.badge)).toEqual(["99+", null, "3", null]);
    expect(t[0]?.label.key).toBe("home.tile.approvals");
  });

  it("badgeText edge values", () => {
    expect(badgeText(99)).toBe("99");
    expect(badgeText(100)).toBe("99+");
  });
});

describe("leaveCard", () => {
  const b: LeaveBalanceView[] = [
    { typeId: "annual", label: { en: "Annual", ar: "سنوية" },
      availableDays: 12.5, pendingDays: 2, takenDays: 5 },
    { typeId: "sick", label: { en: "Sick", ar: "مرضية" },
      availableDays: 10, pendingDays: 0, takenDays: 0 },
  ];

  it("builds rows and a total", () => {
    const c = leaveCard(b);
    expect(c.totalAvailable).toBe(22.5);
    expect(c.rows[0]?.available.params).toEqual({ days: "12.5" });
    expect(c.rows[0]?.pending?.key).toBe("leave.pending");
    expect(c.rows[1]?.pending).toBeNull();
  });

  it("fails loudly on a negative balance", () => {
    expect(() => leaveCard([{ ...b[0]!, availableDays: -1 }]))
      .toThrow(/negative balance: annual/);
  });
});

describe("payslipRows", () => {
  const d: PayslipDetail = {
    id: "ps-1", month: "2026-10", netFils: "93373094", status: "paid",
    employer: { en: "Demo Co", ar: "شركة" },
    lines: [
      { id: "basic", label: { en: "Basic", ar: "الأساسي" },
        kind: "earning", fils: "100000000" },
      { id: "tax", label: { en: "Levy", ar: "رسم" },
        kind: "deduction", fils: "6626906" },
      { id: "net", label: { en: "Net", ar: "الصافي" },
        kind: "total", fils: "93373094" },
    ],
    explain: [{ lineId: "tax", title: { en: "t", ar: "ع" },
      text: { en: "x", ar: "س" }, source: null }],
  };

  it("formats amounts with a minus on deductions", () => {
    const r = payslipRows(d, "en", false);
    expect(r.net).toBe("AED 933,730.94");
    expect(r.rows[0]?.amount).toBe("AED 1,000,000.00");
    expect(r.rows[1]?.amount).toBe(`${MINUS}AED 66,269.06`);
    expect(r.explainLineIds).toEqual(["tax"]);
  });

  it("masks every amount when hidden", () => {
    const r = payslipRows(d, "ar", true);
    expect(r.net).toContain("••••");
    expect(r.rows.every((x) => x.masked
      && !/\d/.test(x.amount))).toBe(true);
    expect(r.rows[0]?.label).toBe("الأساسي");
  });
});

describe("VIEWMODEL_KEYS", () => {
  it("has no duplicates", () => {
    expect(new Set(VIEWMODEL_KEYS).size).toBe(VIEWMODEL_KEYS.length);
  });
});
