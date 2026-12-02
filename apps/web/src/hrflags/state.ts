import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import type { Role } from "../demo/state";

/**
 * Company pay settings and the notes on short days (24bk). One slice in
 * the demo store. Nothing here reads a clock or a random source: every
 * action carries its own date and author. A setting is versioned, newest
 * last, like the absence policy; nothing is ever edited in place.
 */

/** What the pay run does with a person who has no usable payment
 * account. Only "hold" is applied in full; the other two change the
 * wording of the pay run in the demo. */
export type NoAccountPolicy = "hold" | "manual" | "pay-next-month";

export const NO_ACCOUNT_POLICIES: readonly NoAccountPolicy[] =
  ["hold", "manual", "pay-next-month"];

export interface PayPolicyVersion {
  version: number;
  by: string;
  on: string;
  /** `payroll.noAccountPolicy`. */
  noAccountPolicy: NoAccountPolicy;
  /** `payroll.cutoffDay`: day of the month, or null (after the pay
   * is calculated). */
  cutoffDay: number | null;
  /** `payroll.payUnjustifiedAbsence` (24cg). Off by default: an
   * unjustified absence is a flag for HR and costs no pay until a
   * client's policy says so. */
  payUnjustified: boolean;
}

/** HR's answer to a short day. */
export type ShortStatus = "justified" | "not-justified";

export interface ShortDecision {
  status: ShortStatus;
  by: string;
  on: string;
  role: Role;
  /** Why it is not justified (needed for that answer; "" otherwise). */
  reason: string;
}

/** What a person wrote about one short day, and HR's answer. The free
 * text and the file name stay with the day. */
export interface ShortNote {
  key: string;
  employeeId: string;
  date: string;
  reason: string;
  fileName: string | null;
  sentOn: string;
  decision: ShortDecision | null;
}

export interface FlagsSlice {
  /** Newest last; the last entry is the setting in force. */
  payPolicy: PayPolicyVersion[];
  shortNotes: Record<string, ShortNote>;
}

export type FlagsAction =
  | { type: "hrf-paypolicy"; by: string; on: string;
    noAccountPolicy: NoAccountPolicy; cutoffDay: number | null;
    /** Absent in an older caller: off. */
    payUnjustified?: boolean }
  | { type: "hrf-short-reason"; employeeId: string; date: string;
    reason: string; fileName: string | null; on: string }
  | { type: "hrf-short-decide"; employeeId: string; date: string;
    /** Needed for "not-justified" (a decline); "" for "justified". */
    status: ShortStatus; reason: string; by: string; on: string;
    role: Role };

export const FLAGS_INITIAL: FlagsSlice = { payPolicy: [], shortNotes: {} };

export const shortKey = (employeeId: string, date: string): string =>
  `${employeeId}|${date}`;

/** The default setting (no version saved yet). */
type Setting = Pick<PayPolicyVersion, "noAccountPolicy" | "cutoffDay" |
  "payUnjustified">;

export const DEFAULT_PAY_POLICY: Setting = { noAccountPolicy: "hold",
  cutoffDay: null, payUnjustified: false };

export const payPolicyOf = (s: Pick<FlagsSlice, "payPolicy">): Setting => {
  const v = s.payPolicy.at(-1);
  return v === undefined ? DEFAULT_PAY_POLICY : { noAccountPolicy:
    v.noAccountPolicy, cutoffDay: v.cutoffDay,
  payUnjustified: v.payUnjustified === true };
};

export function reduceFlags<S extends FlagsSlice>(s: S, a: FlagsAction): S {
  switch (a.type) {
    case "hrf-paypolicy":
      return { ...s, payPolicy: [...s.payPolicy, { version:
        s.payPolicy.length + 1, by: a.by, on: a.on,
      noAccountPolicy: a.noAccountPolicy, cutoffDay: a.cutoffDay,
      payUnjustified: a.payUnjustified === true }] };
    case "hrf-short-reason": {
      const key = shortKey(a.employeeId, a.date);
      const old = s.shortNotes[key];
      // A decided day keeps its answer; a late reason changes nothing.
      if (old?.decision != null) return s;
      return { ...s, shortNotes: { ...s.shortNotes, [key]: { key,
        employeeId: a.employeeId, date: a.date, reason: a.reason.trim(),
        fileName: a.fileName, sentOn: a.on, decision: null } } };
    }
    case "hrf-short-decide": {
      // The one rule for every decline: not justified needs its reason.
      const declined = a.status === "not-justified";
      if (declined && !isDeclineReason(a.reason)) return s;
      const key = shortKey(a.employeeId, a.date);
      const old = s.shortNotes[key] ?? { key, employeeId: a.employeeId,
        date: a.date, reason: "", fileName: null, sentOn: a.on,
        decision: null };
      return { ...s, shortNotes: { ...s.shortNotes, [key]: { ...old,
        decision: { status: a.status, by: a.by, on: a.on, role: a.role,
          reason: declined ? cleanReason(a.reason) : "" } } } };
    }
  }
}
