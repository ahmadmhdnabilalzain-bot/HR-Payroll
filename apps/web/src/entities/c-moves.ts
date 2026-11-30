import { ENTITIES, GROUP_EMPLOYEES } from "./data";
import { members, movedOutOfBank } from "./pay";
import {
  MAIN_ENTITY,
  type EntitiesState,
  type MonthlyPay,
  type StaffMove,
} from "./types";

/**
 * Pure helpers of the Moves screen: the status of a move against the
 * demo's today, and where everyone is on a date. Nothing here reads a
 * clock or a screen; the bank's own roster is only a number (the
 * headline headcount), exactly as consolidate.ts takes it.
 */
export type MoveStatus = "scheduled" | "inEffect";

/** A move is Scheduled while its effective date is after today. */
export const moveStatus = (m: Pick<StaffMove, "effective">, today: string)
  : MoveStatus => m.effective > today ? "scheduled" : "inEffect";

/** Newest recorded first (the log itself is append only). */
export const newestFirst = (moves: readonly StaffMove[]): StaffMove[] =>
  [...moves].reverse();

export interface Where {
  entityId: string;
  count: number;
  /** The head count with no move recorded. */
  baseline: number;
  /** Count less baseline: what the recorded moves changed. */
  change: number;
  /** Group people (and bank people moved in) listed for the drawer. */
  people: string[];
  /** Bank people who have moved out by the date. */
  movedOut: string[];
}

/** Headcount per entity on a date, and what recorded moves changed. */
export function whereEveryone(e: EntitiesState, bankCount: number,
  date: string): Where[] {
  const none: EntitiesState = { ...e, moves: [], payChanges: [] };
  return ENTITIES.map((ent): Where => {
    if (ent.id === MAIN_ENTITY) {
      const out = movedOutOfBank(e, date);
      return { entityId: ent.id, count: bankCount - out.length,
        baseline: bankCount, change: -out.length, people: [],
        movedOut: out };
    }
    const now = members(e, ent.id, date).map((m) => m.personId);
    const was = members(none, ent.id, date).length;
    return { entityId: ent.id, count: now.length, baseline: was,
      change: now.length - was, people: now, movedOut: [] };
  });
}

/** The explain sentence of the bank's number. */
export const bankLine = (w: Where): { n: number; m: number } =>
  ({ n: w.baseline, m: w.movedOut.length });

/** A signed whole number with the typographic minus. */
export const signed = (n: number): string =>
  n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0";

export const isGroupPerson = (id: string): boolean =>
  GROUP_EMPLOYEES.some((g) => g.id === id);

/** Pay lines typed as text ("18000.50") into minor units, or null. */
export function parseMinor(text: string): bigint | null {
  const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (m === null) return null;
  return BigInt(m[1] ?? "0") * 100n + BigInt((m[2] ?? "").padEnd(2, "0")
    || "0");
}

/** The pay of the form, or null when a line is not a number. */
export function parsePay(ccy: string, basic: string, housing: string,
  transport: string): MonthlyPay | null {
  const b = parseMinor(basic);
  const h = parseMinor(housing === "" ? "0" : housing);
  const t = parseMinor(transport === "" ? "0" : transport);
  if (b === null || h === null || t === null) return null;
  return { ccy: ccy as MonthlyPay["ccy"], basic: b, housing: h,
    transport: t };
}
