import { describe, expect, it } from "vitest";
import { fils } from "../src/money";
import {
  EXIT_ROUTES,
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

  it("an employee leaving short owes it, but it is not deducted", () => {
    const r = run("resignation", { noticeServedDays: 10 });
    expect(line(r, "allowance-owed")).toMatchObject({ amount: 2000000n,
      direction: "from-employee", inTotal: false });
    expect(line(r, "allowance-deduction")?.status).toBe("needs-hr");
    expect(r.value.total).toBe(0n);
  });

  it("probation uses the 14-day notice of Art 9, not the contract's", () => {
    const r = run("probation", { noticeDays: 90, noticeServedDays: 0 });
    // 30,000 / 30 x 14
    expect(line(r, "allowance-due")).toMatchObject({ amount: 1400000n,
      basis: "DL Art 9(5)" });
  });

  it("dismissal for failed duties has no notice line and asks HR", () => {
    const r = run("duty-breach", { noticeServedDays: 0 });
    expect(r.value.dues.some((d) => d.id.startsWith("allowance")))
      .toBe(false);
    expect(line(r, "gratuity-effect")).toMatchObject({ status: "needs-hr",
      amount: null });
    expect(r.value.steps.map((x) => x.id)).toEqual(["written-investigation",
      "two-warnings", "reasoned-decision"]);
  });

  it("closure and insolvency show the allowance without adding it", () => {
    for (const route of ["closure", "insolvency"] as const) {
      const r = run(route, { noticeServedDays: 0 });
      expect(line(r, "allowance-closure")).toMatchObject({
        status: "needs-hr", inTotal: false, amount: 3000000n });
      expect(line(r, "redundancy-pay")?.status).toBe("not-computed");
      expect(r.value.total).toBe(0n);
    }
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
