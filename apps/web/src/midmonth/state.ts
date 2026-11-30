import type { Fils } from "@payroll/engine";

/**
 * A mid-month salary change (PAY-031). One company policy, versioned
 * like the other pay settings (newest last, nothing edited in place),
 * and the changes HR enters.
 *
 * - `pay.midMonthChange`: "flag" (default) keeps a change dated inside
 *   the run month a flag for HR, so the story and the headline figures
 *   are as before; "prorate" re-runs that person's run-month payslip
 *   through the engine with the month split by days between the old
 *   and the new basic and allowances (`payfx/midmonth.ts`).
 * - A change is entered by HR and signed off by the General manager;
 *   only a signed-off change can reach pay.
 */
export type MidPolicy = "flag" | "prorate";

export interface MidPolicyVersion {
  version: number;
  by: string;
  on: string;
  value: MidPolicy;
}

export interface MidChange {
  id: string;
  employeeId: string;
  newBasic: Fils;
  /** The new allowances of the month, added. */
  newAllowances: Fils;
  effective: string;
  reason: string;
  enteredBy: string;
  enteredOn: string;
  signedBy: string | null;
  signedOn: string | null;
}

export interface MidMonthSlice {
  midPolicy: MidPolicyVersion[];
  midChanges: MidChange[];
}

export type MidMonthAction =
  | { type: "midmonth-policy"; by: string; on: string; value: MidPolicy }
  | { type: "midmonth-add"; employeeId: string; newBasic: Fils;
      newAllowances: Fils; effective: string; reason: string;
      by: string; on: string }
  | { type: "midmonth-signoff"; id: string; by: string; on: string };

export const MIDMONTH_INITIAL: MidMonthSlice = { midPolicy: [],
  midChanges: [] };

export const MID_DEFAULT: MidPolicy = "flag";

export const midPolicyOf = (s: Pick<MidMonthSlice, "midPolicy">)
  : MidPolicy => s.midPolicy.at(-1)?.value ?? MID_DEFAULT;

export const midIdOf = (n: number): string =>
  `mid-${String(n).padStart(3, "0")}`;

export function reduceMidMonth<S extends MidMonthSlice>(s: S,
  a: MidMonthAction): S {
  switch (a.type) {
    case "midmonth-policy":
      return { ...s, midPolicy: [...s.midPolicy, { version:
        s.midPolicy.length + 1, by: a.by, on: a.on, value: a.value }] };
    case "midmonth-add":
      return { ...s, midChanges: [...s.midChanges, {
        id: midIdOf(s.midChanges.length + 1), employeeId: a.employeeId,
        newBasic: a.newBasic, newAllowances: a.newAllowances,
        effective: a.effective, reason: a.reason, enteredBy: a.by,
        enteredOn: a.on, signedBy: null, signedOn: null }] };
    case "midmonth-signoff":
      return { ...s, midChanges: s.midChanges.map((c) =>
        c.id !== a.id || c.signedBy !== null ? c
          : { ...c, signedBy: a.by, signedOn: a.on }) };
  }
}
