import { fils, type Fils } from "../money";

/**
 * Expense policy check (EXP-011). Pure: integer fils, ISO dates as
 * text, no clock. A rule is per category and, optionally, per grade
 * (grade null = every grade); a rule for the person's own grade beats
 * the all-grades rule for the same category.
 */
export type ExppolicyCode = "OVER_ITEM_LIMIT" | "OVER_MONTH_LIMIT" |
  "RECEIPT_MISSING" | "DUPLICATE_SUSPECT";

export type ExppolicyOverLimit = "block" | "flag";

export interface ExppolicyRule {
  category: string;
  /** A grade number, or null for every grade. */
  grade: number | null;
  perItemMax: Fils | null;
  monthlyMax: Fils | null;
  receiptAbove: Fils | null;
  overLimit: ExppolicyOverLimit;
}

export interface ExppolicyLine {
  id: string;
  category: string;
  /** ISO date, `YYYY-MM-DD`. */
  date: string;
  amount: Fils;
  receipt: boolean;
}

export interface ExppolicyClaim {
  id: string;
  employeeId: string;
  grade: number | null;
  lines: readonly ExppolicyLine[];
}

/** A line already booked or sent, from the same or another claim. */
export interface ExppolicyPast {
  claimId: string;
  lineId: string;
  employeeId: string;
  category: string;
  date: string;
  amount: Fils;
}

/** The working behind one breach, as plain numbers for the drawer. */
export interface ExppolicyWorking {
  /** The limit that applied (null for a duplicate). */
  limit: Fils | null;
  /** The rule's grade (null: all grades). */
  ruleGrade: number | null;
  /** The month, `YYYY-MM`, for a monthly limit. */
  month: string | null;
  /** Already counted before this line (history and earlier lines). */
  before: Fils;
  /** This line's amount. */
  amount: Fils;
  /** before + amount. */
  total: Fils;
  /** total minus limit, when over; zero otherwise. */
  over: Fils;
  /** The other line this one repeats (a duplicate), or null. */
  twin: string | null;
}

export interface ExppolicyBreach {
  code: ExppolicyCode;
  claimId: string;
  /** The line it is on. */
  lineId: string;
  category: string;
  /** What the rule does about it. A duplicate or a missing receipt
   * follows the category's rule, else flags. */
  action: ExppolicyOverLimit;
  working: ExppolicyWorking;
}

export interface ExppolicyResult {
  breaches: ExppolicyBreach[];
  /** True when at least one breach blocks. */
  blocked: boolean;
}

const ZERO = fils(0n);

/** The rule for a category and grade: the grade's own, else all. */
export function exppolicyRuleFor(rules: readonly ExppolicyRule[],
  category: string, grade: number | null): ExppolicyRule | null {
  const mine = rules.filter((r) => r.category === category);
  return mine.find((r) => r.grade !== null && r.grade === grade) ??
    mine.find((r) => r.grade === null) ?? null;
}

const monthOf = (iso: string): string => iso.slice(0, 7);

export function exppolicyCheck(claim: ExppolicyClaim,
  history: readonly ExppolicyPast[],
  rules: readonly ExppolicyRule[]): ExppolicyResult {
  const past = history.filter((h) => h.claimId !== claim.id &&
    h.employeeId === claim.employeeId);
  const out: ExppolicyBreach[] = [];
  const seen = new Set<string>();
  // Running total per category and month, history first.
  const run = new Map<string, bigint>();
  const key = (c: string, m: string): string => `${c}|${m}`;
  for (const h of past) {
    const k = key(h.category, monthOf(h.date));
    run.set(k, (run.get(k) ?? 0n) + h.amount);
  }
  const lines = [...claim.lines].sort((a, b) =>
    a.date === b.date ? (a.id < b.id ? -1 : 1) : a.date < b.date ? -1 : 1);
  const same: { id: string; category: string; date: string; amount: Fils }[]
    = [...past.map((h) => ({ id: `${h.claimId}/${h.lineId}`,
      category: h.category, date: h.date, amount: h.amount }))];
  for (const l of lines) {
    const rule = exppolicyRuleFor(rules, l.category, claim.grade);
    const act: ExppolicyOverLimit = rule?.overLimit ?? "flag";
    const base = { claimId: claim.id, lineId: l.id, category: l.category };
    const w = (x: Partial<ExppolicyWorking>): ExppolicyWorking => ({
      limit: null, ruleGrade: rule?.grade ?? null, month: null,
      before: ZERO, amount: l.amount, total: l.amount, over: ZERO,
      twin: null, ...x });
    if (rule?.perItemMax != null && l.amount > rule.perItemMax) {
      out.push({ ...base, code: "OVER_ITEM_LIMIT", action: act,
        working: w({ limit: rule.perItemMax,
          over: fils(l.amount - rule.perItemMax) }) });
    }
    const m = monthOf(l.date);
    const before = run.get(key(l.category, m)) ?? 0n;
    const total = before + l.amount;
    run.set(key(l.category, m), total);
    if (rule?.monthlyMax != null && total > rule.monthlyMax) {
      // Every line that leaves the month over its limit.
      out.push({ ...base, code: "OVER_MONTH_LIMIT", action: act,
        working: w({ limit: rule.monthlyMax, month: m,
          before: fils(before), total: fils(total),
          over: fils(total - rule.monthlyMax) }) });
    }
    if (rule?.receiptAbove != null && l.amount > rule.receiptAbove &&
      !l.receipt) {
      out.push({ ...base, code: "RECEIPT_MISSING", action: act,
        working: w({ limit: rule.receiptAbove,
          over: fils(l.amount - rule.receiptAbove) }) });
    }
    const twin = same.find((x) => x.category === l.category &&
      x.date === l.date && x.amount === l.amount);
    if (twin !== undefined && !seen.has(l.id)) {
      seen.add(l.id);
      out.push({ ...base, code: "DUPLICATE_SUSPECT", action: "flag",
        working: w({ twin: twin.id }) });
    }
    same.push({ id: `${claim.id}/${l.id}`, category: l.category,
      date: l.date, amount: l.amount });
  }
  return { breaches: out, blocked: out.some((b) => b.action === "block") };
}
