import { parseAmountInput } from "../i18n/amount-input";
import type { AtTerms } from "./state";

/** What the Setup form holds as text, and how it becomes terms. */
export interface TermsDraft {
  everyMonths: string;
  cabin: AtTerms["cabin"];
  route: string;
  allowance: string;
  self: boolean;
  spouse: boolean;
  children: string;
  forfeit: string;
  cashInLieu: boolean;
}

export const DEFAULT_DRAFT: TermsDraft = { everyMonths: "12",
  cabin: "economy", route: "", allowance: "", self: true, spouse: false,
  children: "0", forfeit: "", cashInLieu: false };

export const draftOf = (t: AtTerms): TermsDraft => ({
  everyMonths: String(t.everyMonths), cabin: t.cabin, route: t.route,
  allowance: (t.allowance / 100).toFixed(2), self: t.self,
  spouse: t.spouse, children: String(t.children),
  forfeit: t.forfeitAfterMonths === null ? ""
    : String(t.forfeitAfterMonths), cashInLieu: t.cashInLieu });

const whole = (x: string): number | null =>
  /^\d{1,3}$/.test(x.trim()) ? Number(x.trim()) : null;

/** Terms from a draft, or null when a figure is not usable. */
export function termsOf(d: TermsDraft): AtTerms | null {
  const every = whole(d.everyMonths);
  const kids = whole(d.children);
  const lapse = d.forfeit.trim() === "" ? null : whole(d.forfeit);
  let allowance = 0n;
  try { allowance = parseAmountInput(d.allowance); } catch { /* bad */ }
  if (every === null || every < 1 || kids === null || allowance <= 0n ||
    d.route.trim() === "" || (d.forfeit.trim() !== "" &&
      (lapse === null || lapse < 1))) return null;
  return { everyMonths: every, cabin: d.cabin, route: d.route.trim(),
    allowance: Number(allowance), self: d.self, spouse: d.spouse,
    children: kids, forfeitAfterMonths: lapse, cashInLieu: d.cashInLieu };
}
