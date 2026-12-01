/**
 * Benefits and perks register (B3-P3). Records and cost lines for
 * reporting only. Nothing here feeds the pay run: this module does not
 * import pay code, and `PAY_RUN_LINK` is fixed at "none" so a test can
 * prove it. Money is whole fils as a plain integer.
 */

export const PAY_RUN_LINK = "none" as const;

export type Frequency = "once" | "monthly" | "yearly";

export interface CatalogueItem {
  code: string;
  name: string;
  frequency: Frequency;
  /** Whole fils per period. */
  costFils: number;
  /** Eligibility by grade, inclusive. */
  minGrade: number;
  maxGrade: number;
}

export type BenefitStatus = "requested" | "signed-off" | "declined" | "ended";

export interface BenefitRecord {
  id: string;
  employeeId: string;
  grade: number;
  code: string;
  start: string;
  /** Null means open-ended. */
  end: string | null;
  status: BenefitStatus;
  requestedOn: string;
  decidedBy: string | null;
  decidedOn: string | null;
}

export function isEligible(item: CatalogueItem, grade: number): boolean {
  return grade >= item.minGrade && grade <= item.maxGrade;
}

export function requestBenefit(
  item: CatalogueItem,
  input: {
    id: string;
    employeeId: string;
    grade: number;
    start: string;
    end: string | null;
    on: string;
  },
): BenefitRecord {
  if (!isEligible(item, input.grade)) {
    throw new Error("not eligible for this grade");
  }
  if (input.end !== null && input.end < input.start) {
    throw new Error("end is before start");
  }
  return {
    id: input.id,
    employeeId: input.employeeId,
    grade: input.grade,
    code: item.code,
    start: input.start,
    end: input.end,
    status: "requested",
    requestedOn: input.on,
    decidedBy: null,
    decidedOn: null,
  };
}

/** Sign off or decline a requested benefit. Only requests can be decided. */
export function decide(
  b: BenefitRecord,
  outcome: "signed-off" | "declined",
  by: string,
  on: string,
): BenefitRecord {
  if (b.status !== "requested") throw new Error("not awaiting a decision");
  return { ...b, status: outcome, decidedBy: by, decidedOn: on };
}

/**
 * Cost of a benefit inside one calendar year, in fils. Monthly items
 * count the months they overlap; yearly items count once if active in the
 * year; one-off items count in the year of their start date.
 */
export function costInYear(
  b: BenefitRecord,
  item: CatalogueItem,
  year: number,
): number {
  if (b.status !== "signed-off" && b.status !== "ended") return 0;
  const yStart = `${year}-01-01`;
  const yEnd = `${year}-12-31`;
  const from = b.start > yStart ? b.start : yStart;
  const to = b.end !== null && b.end < yEnd ? b.end : yEnd;
  if (from > to) return 0;
  if (item.frequency === "once") {
    return b.start.slice(0, 4) === String(year) ? item.costFils : 0;
  }
  if (item.frequency === "yearly") return item.costFils;
  // Monthly: count distinct calendar months touched by the active span.
  const fromM = Number(from.slice(5, 7));
  const toM = Number(to.slice(5, 7));
  return (toM - fromM + 1) * item.costFils;
}

export function personTotal(
  records: BenefitRecord[],
  catalogue: CatalogueItem[],
  employeeId: string,
  year: number,
): number {
  const byCode = new Map(catalogue.map((c) => [c.code, c]));
  let total = 0;
  for (const b of records) {
    if (b.employeeId !== employeeId) continue;
    const item = byCode.get(b.code);
    if (item) total += costInYear(b, item, year);
  }
  return total;
}

export interface CompanyReportRow {
  code: string;
  name: string;
  people: number;
  costFils: number;
}

export function companyReport(
  records: BenefitRecord[],
  catalogue: CatalogueItem[],
  year: number,
): { rows: CompanyReportRow[]; totalFils: number } {
  const rows: CompanyReportRow[] = [];
  let totalFils = 0;
  for (const item of catalogue) {
    const mine = records.filter((r) => r.code === item.code);
    const cost = mine.reduce(
      (sum, r) => sum + costInYear(r, item, year),
      0,
    );
    const people = new Set(
      mine.filter((r) => costInYear(r, item, year) > 0)
        .map((r) => r.employeeId),
    ).size;
    rows.push({ code: item.code, name: item.name, people, costFils: cost });
    totalFils += cost;
  }
  return { rows, totalFils };
}
