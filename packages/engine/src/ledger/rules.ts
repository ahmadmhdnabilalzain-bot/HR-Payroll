import { LEDGER_ZERO, ledgerFils, ledgerSum, type LedgerFils } from "./money";

/**
 * The posting rules engine, pure (spec 3.6, Appendix B): an event that
 * carries amounts by closed, typed terms goes in; journal lines come
 * out. A rule is data, never code: each line names an account, a side
 * and a term from the list below. No clock, database or randomness.
 */
export const POSTING_TERMS = [
  "earnings.basic", "earnings.housing-transport",
  "earnings.other-allowances", "earnings.overtime", "earnings.other-pay",
  "employer.social", "net.file", "net.held", "social.security",
  "deduction.loan", "deduction.fine", "deduction.other",
  "settlement.gratuity", "settlement.leave", "settlement.net",
  // Slice E: the provision a leaver's settlement clears, and what is
  // left to expense (short) or to give back (over) on each balance.
  "provision.gratuity-held", "provision.leave-held",
  "settlement.gratuity-short", "settlement.gratuity-over",
  "settlement.leave-short", "settlement.leave-over",
  // Slice E: the month-end movement of each provision, up or down.
  "accrual.gratuity-up", "accrual.gratuity-down",
  "accrual.leave-up", "accrual.leave-down",
  "accrual.actuarial-up", "accrual.actuarial-down",
  // Slice E: salary earned and not yet in a pay run, a company total.
  "accrual.payroll",
  // Slice E: prepaid and accrued expense schedules (no pay in them).
  "schedule.software", "schedule.medical-insurance",
  "schedule.vehicle-insurance", "schedule.government-fees",
  "schedule.professional-fees", "schedule.total",
] as const;
export type PostingTerm = (typeof POSTING_TERMS)[number];

/** Events that carry pay: their lines stay on pay-confidential accounts. */
export const POSTING_EVENTS = ["pay-run", "pay-run-correction",
  "final-settlement", "accrual-run", "accrual-adjustment",
  "payroll-accrual", "prepayment-release", "expense-accrual"] as const;
export type PostingEventType = (typeof POSTING_EVENTS)[number];

/**
 * Pay terms that may reach an account outside the pay-confidential
 * class: the social security payable is a run total, not a person's
 * pay (Appendix A names 2140 and 2130 as run totals). Nothing else.
 */
export const OPEN_RUN_TOTAL_TERMS: readonly PostingTerm[] = [
  "social.security"];

/** A term that carries no pay: the dry run does not class its account. */
export const isPayTerm = (t: PostingTerm): boolean =>
  !t.startsWith("schedule.");

/**
 * A held provision must be cleared by the rule that posts it. A rule
 * that leaves such a term out would book the settlement in full and
 * keep the liability, so it is refused, never dropped.
 */
export const MUST_POST_TERMS: readonly PostingTerm[] = [
  "provision.gratuity-held", "provision.leave-held"];

/** A group smaller than this cannot post on its own (spec 3.3). */
export const ROLL_UP_GROUP_SIZE = 3;

export type RuleSide = "debit" | "credit";

export interface RuleLine {
  account: string;
  side: RuleSide;
  term: PostingTerm;
  /** `department`: one line per group; `none`: one line in total. */
  dimension: "department" | "none";
}

export interface PostingRule {
  id: string;
  version: number;
  event: PostingEventType;
  /** The journal series the rule posts to (one to four capitals). */
  series: string;
  /** YYYY-MM-DD: the rule applies to events dated on or after it. */
  effectiveFrom: string;
  lines: readonly RuleLine[];
}

/** One group of people (a department, or the company when rolled up). */
export interface PostingGroup {
  department: string | null;
  headcount: number;
  terms: Readonly<Partial<Record<PostingTerm, bigint>>>;
}

export interface PostingEventInput {
  event: PostingEventType;
  groups: readonly PostingGroup[];
}

export interface RuleLineOut {
  accountCode: string;
  debit: LedgerFils;
  credit: LedgerFils;
  departmentId: string | null;
}

export type EvaluateRefusal = "NO_LINES" | "NEGATIVE_TERM"
  | "UNKNOWN_TERM" | "UNBALANCED" | "WRONG_EVENT" | "BAD_RULE"
  | "UNUSED_TERM";

export type Evaluated =
  | { ok: true; lines: RuleLineOut[]; total: LedgerFils }
  | { ok: false; code: EvaluateRefusal; detail: string };

const isTerm = (t: string): t is PostingTerm =>
  (POSTING_TERMS as readonly string[]).includes(t);

const refuse = (code: EvaluateRefusal, detail: string): Evaluated =>
  ({ ok: false, code, detail });

/**
 * Groups below the roll-up size post inside the company group
 * (department null), as one: the decision is per group, never per
 * account, so 5010 against 5020 cannot split one package.
 */
export function rollUp(groups: readonly PostingGroup[],
  size: number = ROLL_UP_GROUP_SIZE): PostingGroup[] {
  const kept: PostingGroup[] = [];
  const merged: Record<string, bigint> = {};
  let headcount = 0;
  let any = false;
  for (const g of groups) {
    if (g.department !== null && g.headcount >= size) {
      kept.push({ ...g, terms: { ...g.terms } });
      continue;
    }
    any = true;
    headcount += g.headcount;
    for (const [k, v] of Object.entries(g.terms)) {
      merged[k] = (merged[k] ?? 0n) + (v ?? 0n);
    }
  }
  if (any) {
    kept.push({ department: null, headcount,
      terms: merged as Partial<Record<PostingTerm, bigint>> });
  }
  return kept.sort((a, b) => (a.department ?? "\uffff")
    .localeCompare(b.department ?? "\uffff"));
}

function checkShape(rule: PostingRule): Evaluated | null {
  if (rule.lines.length === 0) return refuse("NO_LINES", rule.id);
  for (const l of rule.lines) {
    if (!isTerm(l.term) || !/^[0-9]{4}$/.test(l.account)) {
      return refuse("BAD_RULE", `${l.account} ${l.term}`);
    }
  }
  return null;
}

function termTotal(groups: readonly PostingGroup[], term: PostingTerm)
  : bigint {
  return groups.reduce((n, g) => n + (g.terms[term] ?? 0n), 0n);
}

/**
 * Turns one event into journal lines under one rule. Zero lines are
 * left out, a negative term is refused, the same account, side and
 * group add up to one line, and the result must balance.
 */
export function evaluateRule(rule: PostingRule, event: PostingEventInput,
  rollUpSize: number = ROLL_UP_GROUP_SIZE): Evaluated {
  const bad = checkShape(rule);
  if (bad !== null) return bad;
  if (rule.event !== event.event) {
    return refuse("WRONG_EVENT", `${rule.event} against ${event.event}`);
  }
  const groups = rollUp(event.groups, rollUpSize);
  for (const g of groups) {
    for (const [k, v] of Object.entries(g.terms)) {
      if (!isTerm(k)) return refuse("UNKNOWN_TERM", k);
      if ((v ?? 0n) < 0n) return refuse("NEGATIVE_TERM", k);
    }
  }
  for (const t of MUST_POST_TERMS) {
    if (termTotal(groups, t) > 0n &&
      !rule.lines.some((l) => l.term === t)) {
      return refuse("UNUSED_TERM", t);
    }
  }
  const out = new Map<string, { account: string; side: RuleSide;
    department: string | null; amount: bigint }>();
  const add = (account: string, side: RuleSide, department: string | null,
    amount: bigint) => {
    if (amount === 0n) return;
    const key = `${side}|${account}|${department ?? ""}`;
    const have = out.get(key);
    if (have === undefined) {
      out.set(key, { account, side, department, amount });
    } else have.amount += amount;
  };
  for (const l of rule.lines) {
    if (l.dimension === "none") {
      add(l.account, l.side, null, termTotal(groups, l.term));
    } else {
      for (const g of groups) {
        add(l.account, l.side, g.department, g.terms[l.term] ?? 0n);
      }
    }
  }
  const lines = [...out.values()].map((x): RuleLineOut => ({
    accountCode: x.account, departmentId: x.department,
    debit: x.side === "debit" ? ledgerFils(x.amount) : LEDGER_ZERO,
    credit: x.side === "credit" ? ledgerFils(x.amount) : LEDGER_ZERO }));
  if (lines.length < 2) return refuse("NO_LINES", rule.id);
  const debit = ledgerSum(lines.map((l) => l.debit));
  const credit = ledgerSum(lines.map((l) => l.credit));
  if (debit !== credit) {
    return refuse("UNBALANCED", `${debit} against ${credit}`);
  }
  return { ok: true, lines, total: debit };
}

export interface AccountFacts {
  class: string;
  active: boolean;
}

export interface DryRunIssue {
  code: "ACCOUNT_UNKNOWN" | "ACCOUNT_INACTIVE" | "PAY_ON_OPEN_ACCOUNT"
    | EvaluateRefusal;
  detail: string;
}

/**
 * A rule may be approved only when it balances on a sample event, every
 * account is open in the entity, and no pay term reaches an account
 * outside the pay-confidential class (the run-total terms excepted).
 */
export function dryRun(rule: PostingRule, accounts: ReadonlyMap<string,
  AccountFacts>, sample: PostingEventInput): DryRunIssue[] {
  const issues: DryRunIssue[] = [];
  const r = evaluateRule(rule, sample);
  if (!r.ok) issues.push({ code: r.code, detail: r.detail });
  for (const l of rule.lines) {
    const a = accounts.get(l.account);
    if (a === undefined) {
      issues.push({ code: "ACCOUNT_UNKNOWN", detail: l.account });
    } else if (!a.active) {
      issues.push({ code: "ACCOUNT_INACTIVE", detail: l.account });
    } else if (isPayTerm(l.term) && a.class !== "pay-confidential" &&
      !OPEN_RUN_TOTAL_TERMS.includes(l.term)) {
      issues.push({ code: "PAY_ON_OPEN_ACCOUNT",
        detail: `${l.account} ${l.term}` });
    }
  }
  return issues;
}

/** The rule in force for an event date: the highest version in effect. */
export function ruleInForce<T extends { version: number;
  effectiveFrom: string }>(rules: readonly T[], date: string): T | null {
  const live = rules.filter((r) => r.effectiveFrom <= date);
  return live.reduce<T | null>((best, r) =>
    best === null || r.version > best.version ? r : best, null);
}

/** The built-in payroll rules (Appendix B). Version 1, from 2000. */
export const BUILTIN_RULES: readonly PostingRule[] = [
  { id: "pay-run", version: 1, event: "pay-run", series: "PR",
    effectiveFrom: "2000-01-01", lines: [
      { account: "5010", side: "debit", term: "earnings.basic",
        dimension: "department" },
      { account: "5020", side: "debit",
        term: "earnings.housing-transport", dimension: "department" },
      { account: "5030", side: "debit", term: "earnings.other-allowances",
        dimension: "department" },
      { account: "5040", side: "debit", term: "earnings.overtime",
        dimension: "department" },
      { account: "5090", side: "debit", term: "earnings.other-pay",
        dimension: "department" },
      { account: "5110", side: "debit", term: "employer.social",
        dimension: "department" },
      { account: "2110", side: "credit", term: "net.file",
        dimension: "none" },
      { account: "2115", side: "credit", term: "net.held",
        dimension: "none" },
      { account: "2140", side: "credit", term: "social.security",
        dimension: "none" },
      { account: "1110", side: "credit", term: "deduction.loan",
        dimension: "none" },
      { account: "1130", side: "credit", term: "deduction.fine",
        dimension: "none" },
      { account: "2150", side: "credit", term: "deduction.other",
        dimension: "none" },
    ] },
  { id: "final-settlement", version: 1, event: "final-settlement",
    series: "PR", effectiveFrom: "2000-01-01", lines: [
      { account: "5210", side: "debit", term: "settlement.gratuity",
        dimension: "none" },
      { account: "5220", side: "debit", term: "settlement.leave",
        dimension: "none" },
      { account: "2110", side: "credit", term: "settlement.net",
        dimension: "none" },
    ] },
];
