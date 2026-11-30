import { describe, expect, it } from "vitest";
import { buildDemoCompany, payslipInput, payslipWithoutPension }
  from "../src";
import {
  dewsOutcome,
  difcExit,
  pensionOutcome,
  PENSION_OFF,
  type PensionSettings,
} from "../src/pension-lines";

const company = buildDemoCompany();
const national = company.employees.find((e) => e.id === "emp-006")!;
const expat = company.employees.find((e) =>
  e.workerClass === "expat-full-time")!;
const on: PensionSettings = { computePension: true, difcEmployer: true };
const input = payslipInput(national, { year: 2026, month: 10 });
const before = payslipWithoutPension(input).value;

describe("pensionOutcome", () => {
  it("is off by default, so the default story does not move", () => {
    expect(pensionOutcome(input, before, { settings: PENSION_OFF,
      emirate: "SH", cohort: "dl57-2023" }).status).toBe("off");
  });
  it("keeps Abu Dhabi as Not computed with the reason", () => {
    const r = pensionOutcome(input, before, { settings: on,
      emirate: "AD", cohort: "dl57-2023" });
    expect(r).toMatchObject({ status: "not-computed" });
    expect(JSON.stringify(r)).toMatch(/Abu Dhabi Pension Fund/);
  });
  it("needs the emirate and the first-insured cohort", () => {
    expect(pensionOutcome(input, before, { settings: on, emirate: null,
      cohort: "dl57-2023" }).status).toBe("not-computed");
    expect(pensionOutcome(input, before, { settings: on, emirate: "SH",
      cohort: null }).status).toBe("not-computed");
  });
  it("takes 11% from the person and 15% less support from the " +
    "employer under DL57", () => {
    const r = pensionOutcome(input, before, { settings: on,
      emirate: "SH", cohort: "dl57-2023" });
    if (r.status !== "computed") throw new Error(r.status);
    expect(r.employee).toBe(r.salary * 11n / 100n);
    expect(r.employerGross).toBe(r.salary * 15n / 100n);
    expect(r.netAfter).toBe(before.net - r.employee);
    expect(r.employerPayable + r.govSupport).toBe(r.employerGross);
  });
  it("takes 5% under Law 7", () => {
    const r = pensionOutcome(input, before, { settings: on,
      emirate: "SH", cohort: "law7-1999" });
    if (r.status !== "computed") throw new Error(r.status);
    expect(r.employee).toBe(r.salary * 5n / 100n);
  });
  it("is not applicable to an expatriate", () => {
    const i = payslipInput(expat, { year: 2026, month: 10 });
    expect(pensionOutcome(i, before, { settings: on, emirate: "SH",
      cohort: "dl57-2023" }).status).toBe("not-applicable");
  });
});

describe("dewsOutcome and difcExit", () => {
  const i = payslipInput(expat, { year: 2026, month: 10 });
  it("is off unless the company is a DIFC employer", () => {
    expect(dewsOutcome(i, PENSION_OFF).status).toBe("off");
    expect(difcExit(i, "2026-10-31", PENSION_OFF)).toBeNull();
  });
  it("computes the employer share for an expatriate", () => {
    const r = dewsOutcome(i, on);
    expect(r.status).toBe("computed");
  });
  it("does not compute for a national", () => {
    expect(dewsOutcome(input, on).status).toBe("not-computed");
  });
  it("gives a gratuity result for an expatriate leaver", () => {
    expect(difcExit(i, "2026-10-31", on)?.gratuity.amount)
      .toBeGreaterThanOrEqual(0n);
  });
});
