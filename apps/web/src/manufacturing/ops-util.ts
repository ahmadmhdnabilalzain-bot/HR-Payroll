import { toDayNumber } from "@payroll/engine";
import { accountOf } from "../ledger/accounts";
import type { Order, OrderState } from "./model";
import type { Mfg } from "./useMfg";

export { plainAmt, tryAmt } from "./amount";

/** A whole number typed; null when it is not one. */
export function tryNum(text: string): number | null {
  const t = text.trim();
  return /^\d{1,7}$/.test(t) ? Number(t) : null;
}

/** Monday to Friday: the UAE working week (an input to the schedule,
 * not a rule of law). Day 0 of the day count is a Thursday. */
export function isWorkDay(iso: string): boolean {
  const dow = (((toDayNumber(iso) % 7) + 7) + 4) % 7;
  return dow >= 1 && dow <= 5;
}

export const isOpen = (o: Order): boolean => o.state === "released" ||
  o.state === "inprogress";

export const isLate = (o: Order, today: string): boolean =>
  isOpen(o) && o.due < today;

export const STATES: readonly OrderState[] = ["draft", "released",
  "inprogress", "done", "cancelled"];

/** The name of a ledger account in the page's language. */
export function acct(st: Mfg, code: string): string {
  const a = accountOf(code);
  if (a === undefined) return code;
  return st.lang === "ar" && a.nameAr !== "" ? a.nameAr : a.name;
}
