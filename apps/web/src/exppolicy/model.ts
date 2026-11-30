import {
  exppolicyCheck,
  EXPENSE_MAP_DEFS,
  fils,
  type ExppolicyBreach,
  type ExppolicyRule,
  type Fils,
} from "@payroll/engine";
import { askHref, askRows } from "../asks/model";
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { categoryOfLabel } from "../ledger/claims";
import { policyOf, type PolicyRuleRow } from "./state";

/**
 * Expense claims as the policy sees them, and the check over them.
 * Read only: nothing here changes a claim. A claim is one item (the
 * demo's claims carry one amount); its date is the day it was sent. The
 * demo holds the receipt with the person, so a claim sent is counted as
 * having its receipt unless a later build says otherwise.
 */
export interface PolicyClaim {
  id: string;
  employeeId: string;
  name: string;
  label: string;
  category: string;
  date: string;
  amount: Fils;
  receipt: boolean;
  grade: number | null;
  /** The person's department: the cost centre. */
  centre: string;
  href: string;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function claimsOf(d: DemoData, s: DemoState): PolicyClaim[] {
  const out: PolicyClaim[] = [];
  const base = (id: string, employeeId: string, label: string,
    date: string, amount: bigint, href: string): PolicyClaim => ({ id,
    employeeId, name: d.employee(employeeId).name.en, label,
    category: categoryOfLabel(label),
    date: ISO.test(date) ? date : d.people.asOf, amount: fils(amount),
    receipt: true, grade: d.grades.of(employeeId)?.grade ?? null,
    centre: d.employee(employeeId).department.en, href });
  for (const a of d.approvalsInbox()) {
    if (a.kind !== "expense" || a.employeeId === null ||
      a.amountFils === null || a.amountFils <= 0n) continue;
    out.push(base(a.subjectId ?? a.id, a.employeeId, a.title.en,
      a.requestedOn, a.amountFils,
      hrefOf("pay-run", "expenses", a.subjectId ?? "")));
  }
  for (const a of askRows(s)) {
    if (a.type !== "expense" || a.claim === undefined ||
      a.progress.state === "declined" || a.progress.state === "withdrawn" ||
      a.claim.amount <= 0n) continue;
    out.push(base(a.id, a.employeeId, a.claim.kind, a.claim.date,
      a.claim.amount, askHref(d, s, a)));
  }
  return out;
}

export const rulesF = (rows: readonly PolicyRuleRow[]): ExppolicyRule[] =>
  rows.map((r) => ({ category: r.category, grade: r.grade,
    perItemMax: r.perItemMax === null ? null : fils(BigInt(r.perItemMax)),
    monthlyMax: r.monthlyMax === null ? null : fils(BigInt(r.monthlyMax)),
    receiptAbove: r.receiptAbove === null ? null
      : fils(BigInt(r.receiptAbove)), overLimit: r.overLimit }));

/** A claim's breach, with the claim and its exception key. */
export interface Found {
  key: string;
  claim: PolicyClaim;
  breach: ExppolicyBreach;
}

export const breachKey = (b: ExppolicyBreach): string =>
  `${b.claimId}|${b.code}|${b.lineId}`;

/** Every breach in the claims; empty while the policy is off. */
export function foundOf(d: DemoData, s: DemoState): Found[] {
  const p = policyOf(s);
  if (!p.enabled) return [];
  const rules = rulesF(p.rules);
  const all = claimsOf(d, s);
  const past = all.map((c) => ({ claimId: c.id, lineId: c.id,
    employeeId: c.employeeId, category: c.category, date: c.date,
    amount: c.amount }));
  const out: Found[] = [];
  for (const c of all) {
    const r = exppolicyCheck({ id: c.id, employeeId: c.employeeId,
      grade: c.grade, lines: [{ id: c.id, category: c.category,
        date: c.date, amount: c.amount, receipt: c.receipt }] }, past,
    rules);
    for (const b of r.breaches) {
      out.push({ key: breachKey(b), claim: c, breach: b });
    }
  }
  return out;
}

/**
 * The port for the claim form (later wiring): the breaches of one claim
 * in the policy in force; empty while the policy is off or the claim is
 * not known. `data` is the demo data the claim is read from.
 */
export function exppolicyBreachesFor(state: DemoState, claimId: string,
  data: DemoData): ExppolicyBreach[] {
  return foundOf(data, state).filter((f) => f.claim.id === claimId)
    .map((f) => f.breach);
}

/** The shipped name of a category code, in a language. */
export function categoryLabel(code: string, lang: "en" | "ar",
  fallback: string): string {
  const def = EXPENSE_MAP_DEFS.find((x) => x.code === code);
  return def === undefined ? fallback : lang === "ar" ? def.ar : def.en;
}

export const categoryChoices = (): { code: string; en: string;
  ar: string }[] => EXPENSE_MAP_DEFS.map((x) => ({ code: x.code,
  en: x.en, ar: x.ar }));

/** Who may see these figures: the office, never the IT manager. */
export const mayOffice = (s: Pick<DemoState, "role">): boolean =>
  s.role === "hr" || s.role === "gm";
