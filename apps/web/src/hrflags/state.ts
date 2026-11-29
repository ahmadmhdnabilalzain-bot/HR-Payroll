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
}

/** HR's answer to a short day. */
export type ShortStatus = "justified" | "not-justified";

export interface ShortDecision {
  status: ShortStatus;
  by: string;
  on: string;
  role: Role;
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
    noAccountPolicy: NoAccountPolicy; cutoffDay: number | null }
  | { type: "hrf-short-reason"; employeeId: string; date: string;
    reason: string; fileName: string | null; on: string }
  | { type: "hrf-short-decide"; employeeId: string; date: string;
    status: ShortStatus; by: string; on: string; role: Role };

export const FLAGS_INITIAL: FlagsSlice = { payPolicy: [], shortNotes: {} };

export const shortKey = (employeeId: string, date: string): string =>
  `${employeeId}|${date}`;

/** The default setting (no version saved yet). */
export const DEFAULT_PAY_POLICY: Pick<PayPolicyVersion,
  "noAccountPolicy" | "cutoffDay"> = { noAccountPolicy: "hold",
  cutoffDay: null };

export const payPolicyOf = (s: Pick<FlagsSlice, "payPolicy">):
  Pick<PayPolicyVersion, "noAccountPolicy" | "cutoffDay"> =>
  s.payPolicy.at(-1) ?? DEFAULT_PAY_POLICY;

export function reduceFlags<S extends FlagsSlice>(s: S, a: FlagsAction): S {
  switch (a.type) {
    case "hrf-paypolicy":
      return { ...s, payPolicy: [...s.payPolicy, { version:
        s.payPolicy.length + 1, by: a.by, on: a.on,
      noAccountPolicy: a.noAccountPolicy, cutoffDay: a.cutoffDay }] };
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
      const key = shortKey(a.employeeId, a.date);
      const old = s.shortNotes[key] ?? { key, employeeId: a.employeeId,
        date: a.date, reason: "", fileName: null, sentOn: a.on,
        decision: null };
      return { ...s, shortNotes: { ...s.shortNotes, [key]: { ...old,
        decision: { status: a.status, by: a.by, on: a.on,
          role: a.role } } } };
    }
  }
}
