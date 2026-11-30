import { fils, type Fils } from "@payroll/engine";
import { hireCost, requestsNow } from "../../people/hiring/model";
import { addDaysIso, isOffice, type DeskCtx, type Viewer } from "../ctx";
import { lastEntry, type DeskSlice } from "../log";
import { IDEA } from "./id";
import type { RevenueReading } from "./port";

export { IDEA };

/** HR and the General manager only: it shows pay and cost. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly && isOffice(v);

/** Whole-number division of fils, half up. */
export const divRound = (a: bigint, b: bigint): bigint =>
  (a * 2n + b) / (2n * b);

export type RevenueFrom = "entered" | "port";

export interface Dept {
  id: string;
  name: string;
  heads: number;
  /** The latest pay run's gross pay for the department (Home's figure). */
  monthly: Fils;
  /** monthly x 12 over heads, rounded to the fil; null with no heads. */
  costPerHead: Fils | null;
  revenue: { fils: Fils; from: RevenueFrom; on: string } | null;
  /** revenue over heads, rounded to the fil. */
  revenuePerHead: Fils | null;
}

export interface Hire {
  /** The hiring request's id. */
  id: string;
  title: string;
  deptId: string;
  deptName: string;
  people: number;
  /** One person's first twelve payroll months, from the hiring module. */
  annual: Fils;
  /** Payback in tenths of a month, or null with the reason below. */
  tenths: bigint | null;
  why: "no-revenue" | "no-heads" | "zero" | null;
  revenuePerHead: Fils | null;
}

export interface Picture {
  from: string;
  to: string;
  depts: Dept[];
  hires: Hire[];
  company: { revenue: Fils | null; heads: number;
    perHead: Fils | null; basis: string };
  reading: RevenueReading;
  given: number;
}

/** The twelve months to today, inclusive. */
export const periodOf = (asOf: string): { from: string; to: string } =>
  ({ from: addDaysIso(asOf, -364), to: asOf });

export const tenthsText = (t: bigint): string =>
  `${String(t / 10n)}.${String(t % 10n)}`;

/**
 * Cost and revenue per head by department, and a labelled ESTIMATE of
 * payback for each open requisition. Cost is the payroll's, read only.
 * Revenue is never assumed: a department's figure is what the company
 * typed (logged), else what the revenue port returns for that
 * department, else "not given". Revenue is a department figure; it is
 * never attributed to any person.
 */
export function picture(c: DeskCtx, s: DeskSlice, reading: RevenueReading)
  : Picture {
  const { from, to } = periodOf(c.asOf);
  const depts = c.d.departments().map((d): Dept => {
    const heads = d.headcount;
    const e = lastEntry(s, IDEA, "hiroi-revenue", d.id);
    const row = reading.rows.find((r) => r.scope === "department" &&
      r.departmentId === d.id);
    const revenue = e !== null ? { fils: fils(BigInt(Number(
      e.data["fils"]))), from: "entered" as const, on: e.on }
      : row !== undefined ? { fils: fils(row.fils), from: "port" as const,
        on: reading.adapter.asOf } : null;
    return { id: d.id, name: d.name.en, heads, monthly: d.costFils,
      costPerHead: heads === 0 ? null
        : fils(divRound(d.costFils * 12n, BigInt(heads))), revenue,
      revenuePerHead: revenue === null || heads === 0 ? null
        : fils(divRound(revenue.fils, BigInt(heads))) };
  });
  const hires = requestsNow(c.d, c.s).filter((r) => r.status === "open")
    .map((r): Hire => {
      const dept = depts.find((x) => x.id === r.departmentId);
      const annual = hireCost(c.d, c.s, { grade: r.grade,
        startIso: r.startIso, headcount: 1, budgetId: r.budgetId })
        .cost.firstYear;
      const rph = dept?.revenuePerHead ?? null;
      const why = dept === undefined || dept.heads === 0 ? "no-heads"
        : rph === null ? "no-revenue" : rph === 0n ? "zero" : null;
      return { id: r.id, title: r.title, deptId: r.departmentId,
        deptName: dept?.name ?? r.departmentText, people: r.headcount,
        annual, revenuePerHead: rph, why,
        tenths: why === null && rph !== null
          ? divRound(annual * 120n, rph) : null };
    });
  const crow = reading.rows.find((r) => r.scope === "company");
  const heads = depts.reduce((n, d) => n + d.heads, 0);
  const crev = crow === undefined ? null : fils(crow.fils);
  return { from, to, depts, hires, reading, given: depts.filter((d) =>
    d.revenue !== null).length,
  company: { revenue: crev, heads, basis: crow?.basis ?? "",
    perHead: crev === null || heads === 0 ? null
      : fils(divRound(crev, BigInt(heads))) } };
}
