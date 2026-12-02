/**
 * Pure rules for employee terms, pay terms, the company payroll policy
 * and employee categories (PEO-004, PEO-028). No clock, no store: every
 * function takes what it needs. Values are the shapes of the contract
 * (`TermsPut`, `PayTermsUpdate`, `PayrollPolicy`); a version is never
 * edited in place, a change is a new version with its own date.
 */
export type Iso = string;

export const ISO = /^\d{4}-\d{2}-\d{2}$/;
const MONEY = /^\d{1,9}\.\d{2}$/;

export function isIso(v: string): boolean {
  if (!ISO.test(v)) return false;
  const y = Number(v.slice(0, 4));
  const m = Number(v.slice(5, 7));
  const d = Number(v.slice(8, 10));
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30,
    31][m - 1];
  return days !== undefined && d >= 1 && d <= days;
}

/* ---- the company payroll policy (defaults) ---- */

/** The settings this page edits. The payment-account policy and the
 * cut-off day are the company's Pay settings and are only read here. */
export interface PolicyEdit {
  overtimeMinMinutes: number;
  overtimeRoundMinutes: number;
  overtimeRounding: "down" | "nearest" | "up";
  /** AED with two decimals, or null: no cap set. */
  oneOffCap: string | null;
  unjustifiedDeductionDays: number;
  accountsPolicy: "uae" | "any";
}

/** The contract's defaults (a test holds them equal). */
export const DEFAULT_POLICY: PolicyEdit = { overtimeMinMinutes: 0,
  overtimeRoundMinutes: 1, overtimeRounding: "nearest", oneOffCap: null,
  unjustifiedDeductionDays: 1, accountsPolicy: "uae" };

export interface PolicyVersion extends PolicyEdit {
  version: number;
  effectiveOn: Iso;
  by: string;
  on: Iso;
}

export type PolicyError = "overtimeMin" | "overtimeRound" | "rounding" |
  "cap" | "deduction" | "accounts" | "effective";

export function validatePolicy(p: PolicyEdit, effectiveOn: string,
  lastOn: Iso | null): PolicyError[] {
  const out: PolicyError[] = [];
  const int = (n: number, lo: number, hi: number): boolean =>
    Number.isInteger(n) && n >= lo && n <= hi;
  if (!int(p.overtimeMinMinutes, 0, 240)) out.push("overtimeMin");
  if (!int(p.overtimeRoundMinutes, 1, 60)) out.push("overtimeRound");
  if (!["down", "nearest", "up"].includes(p.overtimeRounding)) {
    out.push("rounding");
  }
  if (p.oneOffCap !== null && !MONEY.test(p.oneOffCap)) out.push("cap");
  if (!int(p.unjustifiedDeductionDays, 1, 5)) out.push("deduction");
  if (p.accountsPolicy !== "uae" && p.accountsPolicy !== "any") {
    out.push("accounts");
  }
  if (!isIso(effectiveOn) || (lastOn !== null && effectiveOn < lastOn)) {
    out.push("effective");
  }
  return out;
}

export interface PolicyInForce { values: PolicyEdit;
  version: PolicyVersion | null }

/** The version in force on a date: the newest whose date has come; with
 * none, the defaults. */
export function policyOn(list: readonly PolicyVersion[], date: Iso)
  : PolicyInForce {
  let hit: PolicyVersion | null = null;
  for (const v of list) {
    if (v.effectiveOn <= date && (hit === null ||
      v.effectiveOn >= hit.effectiveOn)) hit = v;
  }
  return hit === null ? { values: DEFAULT_POLICY, version: null }
    : { values: hit, version: hit };
}

/* ---- employee terms and pay terms ---- */

/** Employment terms and pay terms of one person at one time. */
export interface Terms {
  probationMonths: number;
  contractNoticeDays: number;
  probationEndDate: Iso | null;
  normalHoursPerDay: number;
  shiftWorker: boolean;
}

export type ChangeStatus = "proposed" | "signed" | "declined" |
  "taken-back";

/** One proposed or decided version of a person's terms. */
export interface TermsChange {
  id: string;
  employeeId: string;
  effectiveOn: Iso;
  terms: Terms;
  /** HR's reason, kept with the version and shown in the explain
   * drawer; never in an audit line. */
  reason: string;
  proposedBy: string;
  proposedOn: Iso;
  status: ChangeStatus;
  decidedBy: string | null;
  decidedOn: Iso | null;
  /** The reason a change was declined with (a decline only). */
  declineReason?: string;
}

export type TermsError = "hours" | "months" | "notice" | "probationEnd" |
  "effective" | "backdated" | "reason" | "open";

export function validateTerms(t: Terms, effectiveOn: string,
  reason: string, lastSigned: Iso | null, hasOpen: boolean): TermsError[] {
  const out: TermsError[] = [];
  const int = (n: number, lo: number, hi: number): boolean =>
    Number.isInteger(n) && n >= lo && n <= hi;
  if (!int(t.normalHoursPerDay, 1, 24)) out.push("hours");
  if (!int(t.probationMonths, 0, 24)) out.push("months");
  if (!int(t.contractNoticeDays, 1, 365)) out.push("notice");
  if (t.probationEndDate !== null && !isIso(t.probationEndDate)) {
    out.push("probationEnd");
  }
  if (!isIso(effectiveOn)) out.push("effective");
  else if (lastSigned !== null && effectiveOn < lastSigned) {
    out.push("backdated");
  }
  if (reason.trim() === "") out.push("reason");
  if (hasOpen) out.push("open");
  return out;
}

/** What the file holds before any change: the probation end on the
 * person's record and the company's starting values. */
export function baseTerms(p: { joinedOn: string;
  probationEndsOn: string | null }): Terms {
  const months = p.probationEndsOn === null ? 0 : Math.max(0,
    (Number(p.probationEndsOn.slice(0, 4)) - Number(p.joinedOn.slice(0, 4)))
    * 12 + Number(p.probationEndsOn.slice(5, 7)) -
    Number(p.joinedOn.slice(5, 7)));
  return { probationMonths: months, contractNoticeDays: 30,
    probationEndDate: p.probationEndsOn, normalHoursPerDay: 8,
    shiftWorker: false };
}

export interface TermsInForce {
  terms: Terms;
  /** The signed version in force; null: the file's own values. */
  change: TermsChange | null;
  /** 0 for the file's values, then 1, 2 ... in the order signed. */
  number: number;
}

/** Signed versions of a person, in the order they were signed. */
export const signedOf = (all: readonly TermsChange[], id: string)
  : TermsChange[] => all.filter((c) => c.employeeId === id &&
  c.status === "signed");

/** The terms in force on a date: the signed version with the latest
 * effective date on or before it (a later signing wins a tie). */
export function termsOn(base: Terms, all: readonly TermsChange[],
  employeeId: string, date: Iso): TermsInForce {
  let hit: TermsChange | null = null;
  let n = 0;
  let at = 0;
  for (const c of signedOf(all, employeeId)) {
    n += 1;
    if (c.effectiveOn <= date && (hit === null ||
      c.effectiveOn >= hit.effectiveOn)) { hit = c; at = n; }
  }
  return hit === null ? { terms: base, change: null, number: 0 }
    : { terms: hit.terms, change: hit, number: at };
}

/** The latest effective date among a person's signed versions. */
export const lastSignedOn = (all: readonly TermsChange[], id: string)
  : Iso | null => signedOf(all, id).reduce<Iso | null>((m, c) =>
  m === null || c.effectiveOn > m ? c.effectiveOn : m, null);

export const openChange = (all: readonly TermsChange[], id: string)
  : TermsChange | null => all.find((c) => c.employeeId === id &&
  c.status === "proposed") ?? null;

export const sameTerms = (a: Terms, b: Terms): boolean =>
  a.probationMonths === b.probationMonths &&
  a.contractNoticeDays === b.contractNoticeDays &&
  a.probationEndDate === b.probationEndDate &&
  a.normalHoursPerDay === b.normalHoursPerDay &&
  a.shiftWorker === b.shiftWorker;

/* ---- employee categories ---- */

export interface Category {
  id: string;
  en: string;
  ar: string;
  /** Counts in the headcount reports shown on these pages only. */
  countsInHeadcount: boolean;
  receivesLeave: boolean;
  /** Receives gratuity accrual, as the client's own policy says. */
  receivesGratuity: boolean;
  paidThroughPayroll: boolean;
  /** Marked on the person list (agency or contractor staff). */
  contingent: boolean;
}

const cat = (id: string, en: string, ar: string, flags: boolean[],
  contingent: boolean): Category => ({ id, en, ar,
  countsInHeadcount: flags[0] === true, receivesLeave: flags[1] === true,
  receivesGratuity: flags[2] === true,
  paidThroughPayroll: flags[3] === true, contingent });

/** Starting values; the client's own policy sets every flag. */
export const DEFAULT_CATEGORIES: readonly Category[] = [
  cat("permanent", "Permanent", "دائم", [true, true, true, true], false),
  cat("fixed-term", "Fixed-term", "محدد المدة", [true, true, true, true],
    false),
  cat("part-time", "Part-time", "دوام جزئي", [true, true, true, true],
    false),
  cat("intern", "Intern", "متدرب", [true, true, false, true], false),
  cat("contingent", "Contingent: agency or contractor",
    "عمالة طارئة: وكالة أو مقاول", [false, false, false, false], true),
];

export interface CategoryVersion { version: number; by: string;
  on: Iso; list: Category[] }

export const categoriesOf = (v: readonly CategoryVersion[])
  : readonly Category[] => v.at(-1)?.list ?? DEFAULT_CATEGORIES;

export const MAX_CATEGORIES = 12;

export const nextCategoryId = (list: readonly Category[]): string => {
  let n = list.length + 1;
  while (list.some((c) => c.id === `cat-${n}`)) n += 1;
  return `cat-${n}`;
};

/** A new list keeps every earlier id (nothing is dropped), every name
 * in both languages, no id twice, and stays within the limit. */
export function validCategoryList(next: readonly Category[],
  before: readonly Category[]): boolean {
  const ids = new Set(next.map((c) => c.id));
  return ids.size === next.length && next.length <= MAX_CATEGORIES &&
    before.every((c) => ids.has(c.id)) &&
    next.every((c) => /^[a-z0-9-]{1,24}$/.test(c.id) &&
      c.en.trim() !== "" && c.ar.trim() !== "");
}

export interface Assignment {
  id: string;
  employeeId: string;
  categoryId: string;
  effectiveOn: Iso;
  by: string;
  on: Iso;
  status: "in" | "taken-back";
}

/** The assignment in force on a date, or null (none made yet). */
export function assignmentOn(all: readonly Assignment[], id: string,
  date: Iso): Assignment | null {
  let hit: Assignment | null = null;
  for (const a of all) {
    if (a.employeeId === id && a.status === "in" &&
      a.effectiveOn <= date && (hit === null ||
      a.effectiveOn >= hit.effectiveOn)) hit = a;
  }
  return hit;
}

export interface ReportRow { category: Category; ids: string[] }
export interface Report {
  rows: ReportRow[];
  unassigned: string[];
  total: number;
  /** People in categories that count in the headcount reports shown
   * here (a figure of these pages only). */
  counted: number;
}

/** Counts per category for the people given, on a date. */
export function reportOf(list: readonly Category[],
  all: readonly Assignment[], people: readonly string[], date: Iso)
  : Report {
  const rows: ReportRow[] = list.map((category) => ({ category,
    ids: [] }));
  const unassigned: string[] = [];
  for (const id of people) {
    const a = assignmentOn(all, id, date);
    const row = a === null ? undefined : rows.find((r) =>
      r.category.id === a.categoryId);
    if (row === undefined) unassigned.push(id);
    else row.ids.push(id);
  }
  return { rows, unassigned, total: people.length,
    counted: rows.filter((r) => r.category.countsInHeadcount)
      .reduce((n, r) => n + r.ids.length, 0) };
}
