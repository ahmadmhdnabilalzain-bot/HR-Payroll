import type { Fils } from "@payroll/engine";
import { effectiveMonthOk, SETTING_DEFAULT, splitProblems,
  type SplitInput } from "./rules";

/**
 * Pay to several accounts (ROW 3): one slice in the demo store. A
 * request walks through three steps and never skips one:
 *
 *   waiting-hr      the employee asked; HR signs off and picks the pay
 *                   month the split takes effect from
 *   waiting-second  HR signed off; a change of bank details is HELD until a
 *                   second person, not the requester and not HR, signs
 *                   it off (the second-person rule for bank changes)
 *   in-force        it applies to the file and the payslip from the
 *                   chosen pay month on
 *   declined        someone other than the requester declined it
 *
 * The whole feature is behind `enabled`, OFF by default. Nothing here
 * reads the real clock: the caller passes the demo clock's pay month.
 */
export type RequestStatus = "waiting-hr" | "waiting-second" | "in-force" |
  "declined";

export interface AcctRequest {
  readonly id: number;
  readonly employeeId: string;
  readonly input: SplitInput;
  readonly status: RequestStatus;
  readonly requestedBy: string;
  readonly requestedOn: string;
  readonly hrBy: string | null;
  readonly hrOn: string | null;
  /** YYYY-MM, chosen by HR at sign-off. */
  readonly effectiveMonth: string | null;
  readonly secondBy: string | null;
  readonly secondOn: string | null;
  readonly declinedBy: string | null;
  readonly declinedOn: string | null;
}

export interface AcctSplit {
  readonly enabled: boolean;
  readonly requests: readonly AcctRequest[];
}

export interface AcctSplitSlice { acctSplit: AcctSplit }

export type AcctSplitAction =
  | { type: "acct-split-setting"; enabled: boolean; by: string; on: string }
  | { type: "acct-split-request"; id: number; employeeId: string;
    input: SplitInput; net: Fils; by: string; on: string }
  | { type: "acct-split-hr"; id: number; by: string; on: string;
    effectiveMonth: string; current: string }
  | { type: "acct-split-second"; id: number; by: string; on: string }
  | { type: "acct-split-decline"; id: number; by: string; on: string };

export const ACCT_SPLIT_INITIAL: AcctSplitSlice = {
  acctSplit: { enabled: SETTING_DEFAULT, requests: [] },
};

const put = (s: AcctSplit, r: AcctRequest): AcctSplit => ({ ...s,
  requests: s.requests.map((x) => x.id === r.id ? r : x) });

const find = (s: AcctSplit, id: number): AcctRequest | undefined =>
  s.requests.find((x) => x.id === id);

/**
 * Reduce one action. Every refusal returns the state unchanged: a
 * second sign-off by the requester or by HR is ignored, a request with
 * a fault is ignored, and nothing runs while the setting is off.
 */
export function reduceAcctSplit<S extends AcctSplitSlice>(s: S,
  a: AcctSplitAction): S {
  const p = s.acctSplit;
  switch (a.type) {
    case "acct-split-setting":
      return { ...s, acctSplit: { ...p, enabled: a.enabled } };
    case "acct-split-request": {
      if (!p.enabled) return s;
      if (splitProblems(a.input, a.net).length > 0) return s;
      const r: AcctRequest = { id: a.id, employeeId: a.employeeId,
        input: a.input, status: "waiting-hr", requestedBy: a.by,
        requestedOn: a.on, hrBy: null, hrOn: null, effectiveMonth: null,
        secondBy: null, secondOn: null, declinedBy: null,
        declinedOn: null };
      return { ...s, acctSplit: { ...p, requests: [...p.requests, r] } };
    }
    case "acct-split-hr": {
      const r = find(p, a.id);
      if (r === undefined || r.status !== "waiting-hr") return s;
      if (r.requestedBy === a.by) return s;
      if (!effectiveMonthOk(a.effectiveMonth, a.current)) return s;
      return { ...s, acctSplit: put(p, { ...r, status: "waiting-second",
        hrBy: a.by, hrOn: a.on, effectiveMonth: a.effectiveMonth }) };
    }
    case "acct-split-second": {
      const r = find(p, a.id);
      if (r === undefined || r.status !== "waiting-second") return s;
      if (a.by === r.requestedBy || a.by === r.hrBy) return s;
      return { ...s, acctSplit: put(p, { ...r, status: "in-force",
        secondBy: a.by, secondOn: a.on }) };
    }
    case "acct-split-decline": {
      const r = find(p, a.id);
      if (r === undefined) return s;
      if (r.status !== "waiting-hr" && r.status !== "waiting-second") {
        return s;
      }
      if (a.by === r.requestedBy) return s;
      return { ...s, acctSplit: put(p, { ...r, status: "declined",
        declinedBy: a.by, declinedOn: a.on }) };
    }
  }
}
