/**
 * Pure catalogue rules (B3-P3): what a catalogue line may hold, which
 * lines are open, and the company report rows. No money formatting
 * here and no pay code: amounts are whole fils and reach the screen
 * only through the Money component (see amount.ts and ui/Money.tsx).
 */
import {
  companyReport,
  isEligible,
  type BenefitRecord,
  type CatalogueItem,
  type Frequency,
} from "./model";

export const BENEFIT_TYPES = ["allowance", "insurance", "leisure",
  "learning", "travel", "other"] as const;
export type BenefitType = (typeof BENEFIT_TYPES)[number];

export const FREQUENCIES: readonly Frequency[] = ["once", "monthly",
  "yearly"];

/** A catalogue line: the model's item, its Arabic name, type and dates.
 * The code is the line's id, so records point at it. */
export interface CatalogueEntry extends CatalogueItem {
  id: string;
  nameAr: string;
  type: BenefitType;
  /** ISO date the benefit can first be requested from. */
  startsOn: string;
  /** ISO date the benefit stops being offered; null means open. */
  endsOn: string | null;
}

export type CatalogueInput = Omit<CatalogueEntry, "id" | "code">;

export type ItemProblem = "name" | "grades" | "value" | "dates";

/** YYYY-MM-DD with a sane month and day. The demo clock is the only
 * source of "today"; this only checks the text typed. */
export function isDate(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (m === null) return false;
  const mo = Number(m[2]);
  const d = Number(m[3]);
  return mo >= 1 && mo <= 12 && d >= 1 && d <= 31;
}

/** The first problem with a line, or null when it may be saved. */
export function checkItem(i: CatalogueInput): ItemProblem | null {
  if (i.name.trim() === "" || i.nameAr.trim() === "") return "name";
  if (!Number.isInteger(i.minGrade) || !Number.isInteger(i.maxGrade) ||
    i.minGrade < 1 || i.minGrade > i.maxGrade) return "grades";
  if (!Number.isInteger(i.costFils) || i.costFils < 0) return "value";
  if (!isDate(i.startsOn)) return "dates";
  if (i.endsOn !== null && (!isDate(i.endsOn) || i.endsOn < i.startsOn)) {
    return "dates";
  }
  return null;
}

/** A line is offered on a day when it has not ended before that day. */
export function isOpen(i: CatalogueEntry, today: string): boolean {
  return i.endsOn === null || i.endsOn >= today;
}

/** A request still counts: it is waiting, or it is signed off. */
export function hasLive(records: readonly BenefitRecord[],
  employeeId: string, code: string): boolean {
  return records.some((r) => r.employeeId === employeeId &&
    r.code === code && (r.status === "requested" ||
      r.status === "signed-off"));
}

/** The calendar year of a demo-clock date. */
export function yearOf(iso: string): number {
  return Number(iso.slice(0, 4));
}

export interface ReportRow {
  code: string;
  name: string;
  nameAr: string;
  /** False for a benefit with no money value: shows "No value". */
  hasValue: boolean;
  eligible: number;
  requested: number;
  /** Signed off, or ended inside the year: each one costs the year. */
  signed: number;
  costFils: number;
}

/**
 * One row per catalogue line for the company report. `grades` maps each
 * person to their grade. Cost comes from the model (costInYear), so a
 * benefit outside its dates adds nothing; the total is the sum of rows.
 */
export function benefitReport(items: readonly CatalogueEntry[],
  records: readonly BenefitRecord[], grades: ReadonlyMap<string, number>,
  year: number): { rows: ReportRow[]; totalFils: number } {
  const cost = companyReport([...records], [...items], year);
  const yStart = `${year}-01-01`;
  const yEnd = `${year}-12-31`;
  const rows: ReportRow[] = items.map((i) => {
    const mine = records.filter((r) => r.code === i.code);
    return {
      code: i.code,
      name: i.name,
      nameAr: i.nameAr,
      hasValue: i.costFils > 0,
      eligible: [...grades.values()].filter((g) => isEligible(i, g)).length,
      requested: mine.filter((r) => r.status === "requested").length,
      signed: mine.filter((r) => (r.status === "signed-off" ||
        r.status === "ended") && r.start <= yEnd &&
        (r.end === null || r.end >= yStart)).length,
      costFils: cost.rows.find((x) => x.code === i.code)?.costFils ?? 0,
    };
  });
  const totalFils = rows.reduce((sum, r) => sum + r.costFils, 0);
  return { rows, totalFils };
}
