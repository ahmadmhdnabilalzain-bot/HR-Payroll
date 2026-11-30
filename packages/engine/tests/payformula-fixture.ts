import { fils } from "../src/money";
import type {
  AssignmentRow, AttendanceDay, ElementDef,
} from "../src/payformula";

export const MAX = 300;

export function element(code: string,
  patch: Partial<ElementDef> = {}): ElementDef {
  return { id: code, code, kind: "EARNING", recurrence: "RECURRING",
    calc: "FIXED", percentBps: null, baseCodes: [], formula: null,
    proration: "CALENDAR_DAYS", unpaidLeaveReduces: true,
    employerCost: false, quantitySource: null, retroEligible: true,
    standardField: null, consentOnFile: false, sortOrder: 100, ...patch };
}

export function row(elementId: string, aed: number, from = "2020-01-01",
  to: string | null = null): AssignmentRow {
  return { elementId, amount: fils(BigInt(Math.round(aed * 100))),
    quantity: null, from, to };
}

export const standard: ElementDef[] = [
  element("BASIC", { standardField: "BASIC", sortOrder: 10 }),
  element("HOUSING", { standardField: "HOUSING", sortOrder: 20 }),
  element("TRANSPORT", { standardField: "TRANSPORT", sortOrder: 30 }),
  element("OTHER", { standardField: "OTHER", sortOrder: 40 }),
];

export const pay = { BASIC: 3170, HOUSING: 1335, TRANSPORT: 415,
  OTHER: 133.33 };
export const payRows: AssignmentRow[] = Object.entries(pay)
  .map(([code, aed]) => row(code, aed));

/** Every day of October 2026, with a rest day every 7th from the 5th. */
export function october(): AttendanceDay[] {
  return Array.from({ length: 31 }, (_, i) => ({
    date: `2026-10-${String(i + 1).padStart(2, "0")}`,
    worked: i % 7 !== 4, paid: i % 7 !== 4, hoursX100: 800n }));
}

/** Half-up integer division, written without the engine's helpers. */
export function roundDiv(n: bigint, d: bigint): bigint {
  const q = (2n * (n < 0n ? -n : n) + d) / (2n * d);
  return n < 0n ? -q : q;
}
