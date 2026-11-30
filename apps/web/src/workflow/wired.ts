import type { DemoData, Localized } from "../demo/data/types";
import type { WfRequest } from "./types";

/**
 * The request types a custom route can drive. Each entry is the
 * resolver for one type: it names the type and turns a request of that
 * type into what the engine reads (who sent it, the amount, the
 * department). A type that is not listed here keeps its fixed chain
 * whatever the store holds. To wire another type, add its entry here
 * and, where that type is sent, ask `customRoute` (asks-hook.ts) before
 * the fixed chain, as the expense claim form does.
 */
export interface WiredType {
  type: string;
  label: Localized;
  /** True when the request carries an amount (amount conditions). */
  hasAmount: boolean;
  requestOf(d: DemoData, employeeId: string, amount: bigint | null)
    : WfRequest;
}

const fromPerson = (type: string) => (d: DemoData, employeeId: string,
  amount: bigint | null): WfRequest => ({ type, subjectId: employeeId,
  amount: amount === null ? null : Number(amount),
  departmentId: d.people.person(employeeId)?.departmentId ?? "" });

export const WIRED: readonly WiredType[] = [
  { type: "expense", label: { en: "Expense claim", ar: "مطالبة مصروفات" },
    hasAmount: true, requestOf: fromPerson("expense") },
];

export const wiredType = (type: string): WiredType | null =>
  WIRED.find((w) => w.type === type) ?? null;
