import { buildDemoCompany } from "@payroll/demo-data";
import {
  PENSION_OFF,
  REASON_ABU_DHABI,
  REASON_NO_COHORT,
  REASON_NO_EMIRATE,
  type PensionSettings,
} from "@payroll/demo-data/pension-lines";
import type { GpssaRegime } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain/types";
import { emirateOf } from "../../src/emirati/model";
import { EMIRATI_INITIAL } from "../../src/emirati/state";
import { pensionExplain } from "../../src/pension/explain";
import {
  pensionView,
  ZERO_TOTALS,
  type PensionInputs,
} from "../../src/pension/model";
import { runPeopleOf } from "../../src/pension/source";
import { sayIn } from "../../src/pension/words";

/**
 * The pension overlay (LEDGER 24cx): off by default for everyone with
 * zero totals; worked out "as we read it" for a Sharjah site and a
 * recorded cohort; Not computed with the reason otherwise.
 */
const c = buildDemoCompany();
const people = runPeopleOf(c);
const ON: PensionSettings = { computePension: true, difcEmployer: false };
const inputs = (settings: PensionSettings, emirate: string | null,
  cohort: GpssaRegime | null): PensionInputs => ({ settings,
  emirateOf: () => emirate, cohortOf: () => cohort });
const view = (x: PensionInputs) =>
  pensionView(people, c.payRun.year, c.payRun.month, x);
const nationals = people.filter((p) => p.national).length;

describe("pension model", () => {
  it("is off for everyone by default, with zero totals", () => {
    const v = view(inputs(PENSION_OFF, "SH", "dl57-2023"));
    expect(nationals).toBeGreaterThan(0);
    expect(v.rows).toHaveLength(nationals);
    for (const r of v.rows) {
      expect(r.pension.status).toBe("off");
      expect(r.dews.status).toBe("off");
    }
    expect(v.totals).toEqual(ZERO_TOTALS);
  });

  it("works out 11% and 15% of the salary in Sharjah under DL57", () => {
    const v = view(inputs(ON, "SH", "dl57-2023"));
    let employee = 0n;
    for (const r of v.rows) {
      const o = r.pension;
      if (o.status !== "computed") throw new Error(r.employeeId);
      expect(o.salary >= 300000n && o.salary <= 7000000n).toBe(true);
      expect(o.employee).toBe(o.salary * 1100n / 10000n);
      expect(o.employerGross).toBe(o.salary * 1500n / 10000n);
      expect(o.employerPayable).toBe(o.employerGross - o.govSupport);
      expect(o.netAfter).toBe(o.netBefore - o.employee);
      employee += o.employee;
    }
    expect(v.totals.employee).toBe(employee);
    expect(v.totals.pensionComputed).toBe(nationals);
    const six = v.rows.find((r) => r.employeeId === "emp-006")?.pension;
    // 10,000 basic plus 5,000 allowances: AED 1,650 and AED 2,250.
    expect(six).toMatchObject({ salary: 1500000n, employee: 165000n,
      employerGross: 225000n, govSupport: 37500n });
    const one = v.rows.find((r) => r.employeeId === "emp-001")?.pension;
    expect(one).toMatchObject({ salary: 7000000n });
  });

  it("leaves Abu Dhabi sites Not computed with the Abu Dhabi reason",
    () => {
      const em = EMIRATI_INITIAL.emirati;
      const v = view({ settings: ON, emirateOf: (s) => emirateOf(em, s),
        cohortOf: () => "dl57-2023" });
      for (const r of v.rows) {
        const want = r.site === "br-khalidiya" ? REASON_NO_EMIRATE
          : REASON_ABU_DHABI;
        expect(r.pension).toEqual({ status: "not-computed",
          reason: want });
      }
      expect(v.totals).toEqual(ZERO_TOTALS);
    });

  it("is Not computed while the cohort is not recorded", () => {
    const v = view(inputs(ON, "SH", null));
    for (const r of v.rows) {
      expect(r.pension).toEqual({ status: "not-computed",
        reason: REASON_NO_COHORT });
    }
    expect(v.totals.employee).toBe(0n);
  });

  it("adds DEWS for expatriates only with DIFC employer on", () => {
    const v = view(inputs({ computePension: false, difcEmployer: true },
      "DU", null));
    expect(v.rows).toHaveLength(people.length);
    const expat = v.rows.filter((r) => !r.national);
    expect(expat.every((r) => r.dews.status === "computed")).toBe(true);
    expect(v.rows.filter((r) => r.national).every((r) =>
      r.dews.status === "not-computed")).toBe(true);
    expect(v.totals.dews > 0n).toBe(true);
    expect(v.totals.employee).toBe(0n);
  });

  it("explains each line from the engine trace, with sources", () => {
    const o = view(inputs(ON, "SH", "law7-1999")).rows[0]?.pension;
    if (o?.status !== "computed") throw new Error("not computed");
    const say = sayIn("en");
    for (const k of ["employee", "net", "employer", "gov"] as const) {
      const e = pensionExplain(k, o, { id: "x", name: "X" }, say);
      expect(contractProblems(e)).toEqual([]);
      expect(e.rules.length).toBeGreaterThan(0);
      expect(e.rules.every((r) => r.statusLabel === "as we read it"))
        .toBe(true);
    }
    expect(o.employee).toBe(o.salary * 500n / 10000n);
  });
});
