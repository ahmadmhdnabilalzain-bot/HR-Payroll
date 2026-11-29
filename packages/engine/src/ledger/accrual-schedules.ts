import { EngineError } from "../errors";
import type { PostingGroup, PostingTerm } from "./rules";
import type { AccrualFlag } from "./accrual";

/**
 * Prepaid and accrued expense schedules, and the payroll accrual at a
 * period end (slice E). Pure. A schedule says how much goes to which
 * expense class in a month; the account the class reaches is in the
 * signed-off rule, never here.
 */
export const SCHEDULE_CLASSES = ["software", "medical-insurance",
  "vehicle-insurance", "government-fees", "professional-fees"] as const;
export type ScheduleClass = (typeof SCHEDULE_CLASSES)[number];

export const SCHEDULE_KINDS = ["prepaid", "accrued"] as const;
export type ScheduleKind = (typeof SCHEDULE_KINDS)[number];

export interface Schedule {
  id: string;
  kind: ScheduleKind;
  klass: ScheduleClass;
  /**
   * Prepaid: the whole amount, released evenly over `months`. Accrued:
   * the amount accrued at each period end, for `months` periods.
   */
  amount: bigint;
  startPeriod: string;
  months: number;
}

const PERIOD = /^\d{4}-(0[1-9]|1[0-2])$/;

export function checkSchedule(s: Schedule): void {
  if (!PERIOD.test(s.startPeriod) || !Number.isSafeInteger(s.months) ||
    s.months < 1 || s.months > 120 || s.amount <= 0n ||
    !(SCHEDULE_CLASSES as readonly string[]).includes(s.klass)) {
    throw new EngineError("INVALID_SCHEDULE",
      "A schedule has a class, a positive amount, a start month and " +
      "one to 120 months");
  }
}

/** Whole months from one "YYYY-MM" to another (negative: before). */
export function monthsBetween(from: string, to: string): number {
  return (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 +
    Number(to.slice(5, 7)) - Number(from.slice(5, 7));
}

/**
 * What one period takes. A prepaid amount splits evenly; the odd fils
 * go one each to the first months, so the months add up to the amount
 * exactly. An accrued schedule takes its amount in each of its months.
 */
export function scheduleAmount(s: Schedule, period: string): bigint {
  checkSchedule(s);
  const k = monthsBetween(s.startPeriod, period);
  if (k < 0 || k >= s.months) return 0n;
  if (s.kind === "accrued") return s.amount;
  const n = BigInt(s.months);
  const base = s.amount / n;
  return base + (BigInt(k) < s.amount % n ? 1n : 0n);
}

const termOfClass = (c: ScheduleClass): PostingTerm =>
  `schedule.${c}` as PostingTerm;

/** One company group: the amount by class and the total they add to. */
export function scheduleGroups(items: readonly { klass: ScheduleClass;
  amount: bigint }[]): PostingGroup[] {
  const terms: Partial<Record<PostingTerm, bigint>> = {};
  let total = 0n;
  for (const i of items) {
    if (i.amount <= 0n) continue;
    const t = termOfClass(i.klass);
    terms[t] = (terms[t] ?? 0n) + i.amount;
    total += i.amount;
  }
  if (total === 0n) return [];
  terms["schedule.total"] = total;
  return [{ department: null, headcount: 0, terms }];
}

export interface PayrollAccrualPerson {
  ref: string;
  department: string | null;
  joiningDate: string;
  lastWorkingDate: string | null;
  /** The monthly recurring pay, by posting term. */
  components: readonly { term: PostingTerm; amount: bigint }[];
}

export interface PayrollAccrual {
  groups: PostingGroup[];
  total: bigint;
  skipped: AccrualFlag[];
}

/**
 * Salary earned in the month and not yet in a pay run: each person
 * employed the whole month, by department, at the recurring monthly
 * pay. A person who joined or left inside the month needs a pro-rated
 * figure this does not compute: named, left out, never guessed.
 */
export function payrollAccrual(people: readonly PayrollAccrualPerson[],
  period: string, periodStart: string, periodEndDate: string)
  : PayrollAccrual {
  const by = new Map<string | null, { n: number;
    t: Partial<Record<PostingTerm, bigint>> }>();
  const skipped: AccrualFlag[] = [];
  let total = 0n;
  for (const p of [...people].sort((a, b) => a.ref < b.ref ? -1
    : a.ref > b.ref ? 1 : 0)) {
    if (p.joiningDate > periodEndDate || (p.lastWorkingDate !== null &&
      p.lastWorkingDate < periodStart)) continue;
    if (p.joiningDate > periodStart || (p.lastWorkingDate !== null &&
      p.lastWorkingDate < periodEndDate)) {
      skipped.push({ ref: p.ref, code: "PART_MONTH",
        reason: `Joined or left inside ${period}: accrue by hand` });
      continue;
    }
    const g = by.get(p.department) ?? { n: 0, t: {} };
    g.n += 1;
    for (const c of p.components) {
      if (c.amount <= 0n) continue;
      g.t[c.term] = (g.t[c.term] ?? 0n) + c.amount;
      total += c.amount;
    }
    by.set(p.department, g);
  }
  const groups: PostingGroup[] = [...by.entries()].map(([department,
    g]) => ({ department, headcount: g.n, terms: g.t }));
  if (total === 0n) return { groups: [], total, skipped };
  groups.push({ department: null, headcount: 0,
    terms: { "accrual.payroll": total } });
  return { groups, total, skipped };
}
