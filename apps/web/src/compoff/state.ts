import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import { DEFAULT_VALID_DAYS, minutesOf, type Use } from "./earn";

/**
 * The comp-off slice: work on a rest day or holiday that HR adds from
 * the punches, the requests to take a day off against the earned
 * balance, and the number of days a grant can be taken within. Every
 * action carries its own date; nothing reads a clock. A refusal returns
 * the state as it was, so no audit line is written for it. The person
 * who asks never signs their own request. Comp-off moves no money and
 * no leave balance: it is a register of days off.
 */
export interface CoWork {
  id: string;
  employeeId: string;
  date: string;
  inTime: string;
  outTime: string;
  /** The rule's days at the time it was recorded. */
  validDays: number;
  by: string;
  on: string;
}

export interface CoRequest {
  id: string;
  employeeId: string;
  /** The day off asked for. */
  date: string;
  halves: number;
  reason: string;
  by: string;
  on: string;
  /** Who is asked to sign it off. */
  approverId: string;
  decision: { by: string; on: string; verdict: "signed" | "declined";
    reason: string } | null;
  withdrawn: { by: string; on: string } | null;
}

export interface CompOffSlice {
  compOff: {
    work: CoWork[];
    requests: CoRequest[];
    validDays: number;
    log: { by: string; on: string; validDays: number }[];
    seq: number;
  };
}

export const COMPOFF_INITIAL: CompOffSlice = { compOff: { work: [],
  requests: [], validDays: DEFAULT_VALID_DAYS, log: [], seq: 1 } };

export const MAX_TEXT = 200;
export const MIN_VALID = 7;
export const MAX_VALID = 365;

export type CompOffAction =
  | { type: "co-work"; employeeId: string; date: string; inTime: string;
    outTime: string; by: string; on: string }
  | { type: "co-ask"; employeeId: string; date: string; halves: number;
    reason: string; approverId: string; fits: boolean; by: string;
    on: string }
  | { type: "co-sign"; id: string; by: string; on: string }
  | { type: "co-decline"; id: string; by: string; on: string;
    reason: string }
  | { type: "co-undo"; id: string; by: string }
  | { type: "co-withdraw"; id: string; by: string; on: string }
  | { type: "co-rule"; validDays: number; by: string; on: string };

export const COMPOFF_ACTIONS = ["co-work", "co-ask", "co-sign",
  "co-decline", "co-undo", "co-withdraw", "co-rule"] as const;

type Host = CompOffSlice & { role: string; readOnly: boolean };

export const idOf = (n: number): string =>
  `CO-${String(n).padStart(4, "0")}`;

export const clean = (text: string, max = MAX_TEXT): string =>
  text.replace(/\s+/g, " ").trim().slice(0, max);

/** A request's state, as the screens word it. */
export type CoState = "waiting" | "signed" | "declined" | "withdrawn";

export const stateOf = (r: CoRequest): CoState => r.withdrawn !== null
  ? "withdrawn" : r.decision === null ? "waiting" : r.decision.verdict;

/** The requests as ledger uses: signed ones take, waiting ones hold. */
export const usesOf = (xs: readonly CoRequest[]): Use[] => xs
  .filter((r) => stateOf(r) === "signed" || stateOf(r) === "waiting")
  .map((r) => ({ id: r.id, employeeId: r.employeeId, date: r.date,
    halves: r.halves, state: stateOf(r) === "signed" ? "signed"
      : "waiting" }));

const isDate = (t: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(t);
const isTime = (t: string): boolean => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);

/** HR and the General Manager may sign any request; a line manager the
 * ones addressed to them. Nobody signs their own. */
export const maySign = (s: { role: string }, r: CoRequest, by: string):
  boolean => by !== r.employeeId && (s.role === "hr" || s.role === "gm" ||
  (s.role === "manager" && r.approverId === by));

export function reduceCompOff<S extends Host>(s: S, a: CompOffAction): S {
  const c = s.compOff;
  const put = (next: Partial<CompOffSlice["compOff"]>): S =>
    ({ ...s, compOff: { ...c, ...next } });
  const swap = (id: string, f: (r: CoRequest) => CoRequest): CoRequest[] =>
    c.requests.map((r) => r.id === id ? f(r) : r);
  const mine = "id" in a ? c.requests.find((r) => r.id === a.id)
    : undefined;
  if (s.readOnly || s.role === "it") return s;
  switch (a.type) {
    case "co-work": {
      if (s.role !== "hr" || a.employeeId === "" || !isDate(a.date) ||
        !isTime(a.inTime) || !isTime(a.outTime) ||
        minutesOf(a.inTime, a.outTime) === 0 || a.date > a.on) return s;
      if (c.work.some((w) => w.employeeId === a.employeeId &&
        w.date === a.date)) return s;
      return put({ work: [...c.work, { id: `cw-${c.seq}`,
        employeeId: a.employeeId, date: a.date, inTime: a.inTime,
        outTime: a.outTime, validDays: c.validDays, by: a.by, on: a.on }],
        seq: c.seq + 1 });
    }
    case "co-ask": {
      const reason = clean(a.reason);
      if (a.by !== a.employeeId || !a.fits || !isDate(a.date) ||
        a.date < a.on || (a.halves !== 1 && a.halves !== 2) ||
        reason.length < 3 || a.approverId === a.employeeId) return s;
      if (c.requests.some((r) => r.employeeId === a.employeeId &&
        r.date === a.date && (stateOf(r) === "waiting" ||
          stateOf(r) === "signed"))) return s;
      return put({ requests: [...c.requests, { id: idOf(c.seq),
        employeeId: a.employeeId, date: a.date, halves: a.halves, reason,
        by: a.by, on: a.on, approverId: a.approverId, decision: null,
        withdrawn: null }], seq: c.seq + 1 });
    }
    case "co-sign": {
      if (mine === undefined || stateOf(mine) !== "waiting" ||
        !maySign(s, mine, a.by)) return s;
      return put({ requests: swap(a.id, (r) => ({ ...r, decision: {
        by: a.by, on: a.on, verdict: "signed", reason: "" } })) });
    }
    case "co-decline": {
      // The one rule for a decline: no valid reason, no decline.
      if (!isDeclineReason(a.reason)) return s;
      const reason = cleanReason(a.reason);
      if (mine === undefined || stateOf(mine) !== "waiting" ||
        !maySign(s, mine, a.by)) return s;
      return put({ requests: swap(a.id, (r) => ({ ...r, decision: {
        by: a.by, on: a.on, verdict: "declined", reason } })) });
    }
    case "co-undo": {
      if (mine === undefined || mine.decision === null ||
        mine.decision.by !== a.by || mine.withdrawn !== null) return s;
      return put({ requests: swap(a.id, (r) => ({ ...r,
        decision: null })) });
    }
    case "co-withdraw": {
      if (mine === undefined || mine.employeeId !== a.by ||
        stateOf(mine) !== "waiting") return s;
      return put({ requests: swap(a.id, (r) => ({ ...r,
        withdrawn: { by: a.by, on: a.on } })) });
    }
    case "co-rule": {
      if (s.role !== "hr" || !Number.isInteger(a.validDays) ||
        a.validDays < MIN_VALID || a.validDays > MAX_VALID) return s;
      return put({ validDays: a.validDays, log: [...c.log, { by: a.by,
        on: a.on, validDays: a.validDays }] });
    }
  }
}
