import { describe, expect, it } from "vitest";
import { fils } from "../src/money";
import {
  EXIT_ROUTES,
  NOTICE_MAX_DAYS,
  NOTICE_MIN_DAYS,
  noticeDaysAllowed,
  noticeServed,
  routeDues,
  type ExitRoute,
  type RouteInput,
} from "../src/termination";

const WAGE = fils(3000000n); // AED 30,000.00 a month

const run = (route: ExitRoute, more: Partial<RouteInput> = {}) =>
  routeDues({ route, lastWageMonthly: WAGE, noticeDays: 30,
    noticeServedDays: 30, ...more });

const line = (r: ReturnType<typeof run>, id: string) =>
  r.value.dues.find((d) => d.id === id);

describe("routeDues", () => {
  it("a served notice period leaves no allowance on any route", () => {
    for (const route of EXIT_ROUTES) {
      const r = run(route, { noticeServedDays: route === "probation"
        ? 14 : 30 });
      expect(r.value.dues.some((d) => d.id.startsWith("allowance-") &&
        d.id !== "allowance-closure")).toBe(false);
      expect(r.value.total).toBe(0n);
    }
  });

  it("the employer who ends it short pays the wage for the rest", () => {
    const r = run("notice", { noticeServedDays: 0 });
    // 30,000 / 30 x 30 days
    expect(line(r, "allowance-due")).toMatchObject({ amount: 3000000n,
      direction: "to-employee", inTotal: true, status: "computed",
      basis: "DL Art 43(3)" });
    expect(r.value.total).toBe(3000000n);
  });

  it("a part-served period pays only the days not served", () => {
    const r = run("notice", { noticeServedDays: 20 });
    expect(line(r, "allowance-due")?.amount).toBe(1000000n);
  });

  it("an employee leaving short owes it, shown apart from the total", () => {
    const r = run("resignation", { noticeServedDays: 10 });
    expect(line(r, "allowance-owed")).toMatchObject({ amount: 2000000n,
      direction: "from-employee", inTotal: false });
  });

  it("the deduction is its own line, on by default, and subtracts", () => {
    const r = run("resignation", { noticeServedDays: 10 });
    expect(line(r, "allowance-deduction")).toMatchObject({
      amount: 2000000n, direction: "from-employee", inTotal: true,
      status: "computed", basis: "DL Art 51(7), ER Art 29(1)" });
    expect(r.value.total).toBe(-2000000n);
  });

  it("switched off, nothing is taken and the debt is only shown", () => {
    const r = run("resignation", { noticeServedDays: 10,
      deductOwed: false });
    expect(line(r, "allowance-deduction")).toBeUndefined();
    expect(line(r, "allowance-owed")?.amount).toBe(2000000n);
    expect(r.value.total).toBe(0n);
  });

  it("the deduction stops at what it is taken from, with the rest shown",
    () => {
      const r = run("resignation", { noticeServedDays: 10,
        deductFrom: fils(500000n) });
      expect(line(r, "allowance-deduction")?.amount).toBe(500000n);
      expect(line(r, "allowance-remainder")).toMatchObject({
        amount: 1500000n, inTotal: false, direction: "from-employee" });
      expect(r.value.total).toBe(-500000n);
      const none = run("resignation", { noticeServedDays: 10,
        deductFrom: fils(0n) });
      expect(line(none, "allowance-deduction")?.amount).toBe(0n);
      expect(line(none, "allowance-remainder")?.amount).toBe(2000000n);
    });

  it("a fully served period has no deduction at the default", () => {
    const r = run("resignation");
    expect(r.value.dues.some((d) => d.id.startsWith("allowance")))
      .toBe(false);
    expect(r.value.total).toBe(0n);
  });

  it("the notice allowance uses the full last wage it is given", () => {
    // Basic 20,000 plus 10,000 of cash allowances is the wage of Art 1;
    // the allowance is that, not the basic alone (Art 43(3), 43(4)).
    const basic = routeDues({ route: "notice", lastWageMonthly:
      fils(2000000n), noticeDays: 30, noticeServedDays: 0 });
    const full = routeDues({ route: "notice", lastWageMonthly:
      fils(3000000n), noticeDays: 30, noticeServedDays: 0 });
    expect(line(basic, "allowance-due")?.amount).toBe(2000000n);
    expect(line(full, "allowance-due")?.amount).toBe(3000000n);
  });

  it("the notice range is Art 43(1): 30 to 90 days", () => {
    expect(NOTICE_MIN_DAYS).toBe(30);
    expect(NOTICE_MAX_DAYS).toBe(90);
    for (const n of [30, 40, 90]) expect(noticeDaysAllowed(n)).toBe(true);
    for (const n of [0, 29, 91, 40.5, Number.NaN]) {
      expect(noticeDaysAllowed(n), String(n)).toBe(false);
    }
  });

  it("probation uses the 14-day notice of Art 9, not the contract's", () => {
    const r = run("probation", { noticeDays: 90, noticeServedDays: 0 });
    // 30,000 / 30 x 14
    expect(line(r, "allowance-due")).toMatchObject({ amount: 1400000n,
      basis: "DL Art 9(5)" });
  });

  it("dismissal for failed duties has no notice line, gratuity unchanged",
    () => {
      const r = run("duty-breach", { noticeServedDays: 0 });
      expect(r.value.dues.some((d) => d.id.startsWith("allowance")))
        .toBe(false);
      expect(line(r, "gratuity-effect")).toMatchObject({ status: "note",
        amount: null, inTotal: false });
      expect(r.value.total).toBe(0n);
      expect(r.value.dues.some((d) => d.status === "needs-hr" &&
        d.id === "gratuity-effect")).toBe(false);
    expect(r.value.steps.map((x) => x.id)).toEqual(["written-investigation",
      "two-warnings", "reasoned-decision"]);
  });

  it("closure and insolvency ask HR and give no figure", () => {
    for (const route of ["closure", "insolvency"] as const) {
      const r = run(route, { noticeServedDays: 0 });
      expect(line(r, "allowance-closure")).toMatchObject({
        status: "needs-hr", inTotal: false, amount: null });
      expect(line(r, "redundancy-pay")?.status).toBe("not-computed");
      expect(r.value.total).toBe(0n);
    }
  });

  it("HR may add the notice line on closure, worked out, never default",
    () => {
      for (const route of ["closure", "insolvency"] as const) {
        const r = run(route, { noticeServedDays: 0, hrNoticeDays: 10 });
        // 30,000 / 30 x 10 days
        expect(line(r, "allowance-closure-hr")).toMatchObject({
          amount: 1000000n, direction: "to-employee", inTotal: true,
          status: "computed" });
        // The question stays, with no figure of its own.
        expect(line(r, "allowance-closure")).toMatchObject({
          status: "needs-hr", amount: null });
        expect(r.value.total).toBe(1000000n);
        expect(line(run(route, { noticeServedDays: 0 }),
          "allowance-closure-hr")).toBeUndefined();
        expect(line(run(route, { hrNoticeDays: 0 }),
          "allowance-closure-hr")).toBeUndefined();
      }
      // HR cannot add notice days on a route that has its own rule.
      expect(line(run("notice", { noticeServedDays: 30, hrNoticeDays: 5 }),
        "allowance-closure-hr")).toBeUndefined();
      expect(() => run("closure", { hrNoticeDays: 31 })).toThrow();
    });

  it("the daily divisor is an assumption unless it is given", () => {
    const a = run("notice", { noticeServedDays: 0 });
    expect(a.value.assumptions).toEqual(["dailyDivisor"]);
    expect(a.trace[0]?.inputs["dailyDivisor"]).toContain("assumed");
    const b = run("notice", { noticeServedDays: 0, dailyDivisor: 30 });
    expect(b.value.assumptions).toEqual([]);
  });

  it("every route lists savings scheme, deductions and other dues", () => {
    for (const route of EXIT_ROUTES) {
      const r = run(route);
      expect(line(r, "savings-scheme")?.status).toBe("not-computed");
      expect(line(r, "deductions")?.status).toBe("needs-hr");
      expect(line(r, "other-dues")?.status).toBe("needs-hr");
    }
  });

  it("rejects negative or fractional days and a zero divisor", () => {
    expect(() => run("notice", { noticeDays: -1 })).toThrow();
    expect(() => run("notice", { noticeServedDays: 1.5 })).toThrow();
    expect(() => run("notice", { dailyDivisor: 0 })).toThrow();
  });

  it("rounds once in fils", () => {
    const r = routeDues({ route: "notice", lastWageMonthly: fils(1000001n),
      noticeDays: 30, noticeServedDays: 29 });
    expect(line(r, "allowance-due")?.amount).toBe(33333n);
  });
});

describe("noticeServed (24cn: from the records, never typed)", () => {
  const all = () => "worked" as const;

  it("counts the days from the notice start to the last working date", () => {
    const r = noticeServed({ start: "2026-09-14", lastWorking: "2026-10-15",
      period: 40, kindOf: all });
    expect(r.elapsed).toBe(31);
    expect(r.served).toBe(31);
    expect(r.shortfall).toBe(9);
  });

  it("a full period leaves no shortfall, and more is capped", () => {
    const a = noticeServed({ start: "2026-09-05", lastWorking: "2026-10-15",
      period: 40, kindOf: all });
    expect([a.served, a.shortfall]).toEqual([40, 0]);
    const b = noticeServed({ start: "2026-08-01", lastWorking: "2026-10-15",
      period: 40, kindOf: all });
    expect([b.elapsed, b.served, b.shortfall]).toEqual([75, 40, 0]);
  });

  it("an absence on the record is a day not served", () => {
    const r = noticeServed({ start: "2026-09-05", lastWorking: "2026-10-15",
      period: 40, kindOf: (d) => d === "2026-10-02" || d === "2026-10-05"
        ? "absent" : d === "2026-10-06" ? "leave" : "worked" });
    expect(r.counts.absent).toBe(2);
    expect(r.counts.leave).toBe(1);
    expect(r.served).toBe(38);
    expect(r.shortfall).toBe(2);
  });

  it("no notice, or an end before the start, serves nothing", () => {
    const r = noticeServed({ start: "2026-10-15", lastWorking: "2026-10-15",
      period: 30, kindOf: all });
    expect([r.elapsed, r.served, r.shortfall]).toEqual([0, 0, 30]);
    expect(noticeServed({ start: "2026-10-20", lastWorking: "2026-10-15",
      period: 30, kindOf: all }).elapsed).toBe(0);
  });
});
