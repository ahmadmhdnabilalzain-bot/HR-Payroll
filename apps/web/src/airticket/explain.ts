import { fils, type Fils } from "@payroll/engine";
import { count, money, text, type Explanation, type ExplainRule }
  from "../components/explain";
import type { AtPosition } from "./logic";
import type { W } from "./words";

const OUR = (w: W): ExplainRule => ({ text: w("exRuleAccr"),
  status: "convention", statusLabel: null, citation: w("exOur") });

/** The working of the accrued allowance: allowance x months / cycle. */
export function accruedExplain(w: W, name: string, employeeId: string,
  p: AtPosition): Explanation {
  const b = p.balance;
  return { id: `airticket:accrued:${employeeId}`,
    title: w("exAccrTitle"), subject: w("exSubject", { name }),
    summary: w("exAccrSummary", { months: b.accrual.months,
      every: p.terms.everyMonths }),
    result: { label: w("exStepAccrued"), value: money(b.accrual.accrued) },
    inputs: [
      { label: w("exAllowance"), value: money(p.terms.allowance),
        from: w("exFromContract") },
      { label: w("exCycle"), value: count(p.terms.everyMonths,
        w("exMonths", { n: p.terms.everyMonths })),
      from: w("exFromContract") },
      { label: w("exStart"), value: text(p.entitlement.start),
        from: w("exFromRecord") },
      { label: w("exMonthsIn"), value: count(b.accrual.months,
        w("exMonths", { n: b.accrual.months })),
      from: w("exFromRecord") }],
    rules: [OUR(w)],
    steps: [{ text: w("exStepAccr"), value: money(b.accrual.accrued) }],
    notComputed: [w("exNotLaw")], scope: w("exScope") };
}

/** The working of the balance: accrued less lapsed, booked and held. */
export function availableExplain(w: W, name: string, employeeId: string,
  p: AtPosition): Explanation {
  const b = p.balance;
  const left = b.accrual.accrued - b.forfeited - b.claimed - b.pending;
  const sum = left >= 0n;
  const less = (t: Parameters<W>[0], v: Fils) => ({ text: w(t),
    value: money(v), ...(sum ? { op: "less" as const } : {}) });
  const rules: ExplainRule[] = [OUR(w)];
  if (p.terms.forfeitAfterMonths !== null) rules.push({ text:
    w("exRuleLapse", { n: p.terms.forfeitAfterMonths }),
  status: "convention", statusLabel: w("exClient"),
  citation: w("exClient") });
  return { id: `airticket:available:${employeeId}`,
    title: w("exAvailTitle"), subject: w("exSubject", { name }),
    summary: w("exAvailSummary"),
    result: { label: w("exStepAvail"), value: money(b.available) },
    inputs: [{ label: w("exStepAccrued"), value: money(b.accrual.accrued),
      from: w("exFromContract") },
    { label: w("exStepBooked"), value: money(b.claimed),
      from: w("exFromClaims") },
    { label: w("exStepHeld"), value: money(b.pending),
      from: w("exFromClaims") }],
    rules,
    steps: [
      { text: w("exStepAccrued"), value: money(b.accrual.accrued),
        ...(sum ? { op: "add" as const } : {}) },
      less("exStepLapsed", b.forfeited),
      less("exStepBooked", b.claimed),
      less("exStepHeld", b.pending),
      { text: w("exStepAvail"), value: money(sum ? b.available
        : fils(0n)), ...(sum ? { op: "total" as const } : {}) }],
    notComputed: p.terms.cashInLieu ? [w("exNotLaw")]
      : [w("exNotCash"), w("exNotLaw")],
    scope: w("exScope") };
}
