import type { Fils } from "@payroll/engine";
import { cleanReason, isDeclineReason } from "./decline-reason";

/**
 * Intelligence features for pay (docs/specs/2026-11-29-intel-pay.md).
 * One append-only log of what people did, like OKRs: a setting, an
 * earmark proposal and its decision, a fix applied to the file copy, a
 * client payment, a release, a finding's task, a slider proposal, a
 * claim, a travel settlement. Everything shown is worked out from the
 * seed and this log (src/intel/pay/store.ts), so an undo is taking the
 * entry off again. Nothing here is an approval, so HR's "Waiting for a
 * decision" never moves, and the pay run is never written.
 */

interface Base {
  seq: number;
  by: string;
  /** ISO: the demo's today. */
  on: string;
}

export type AccrualMethod = "statutory-entitlement" |
  "accrue-from-joining" | "actuarial-supplied";
export type WpsApplies = "yes" | "no" | "unconfirmed";
export type DayCount = "inclusive" | "nights";

/** A setting changed (the value's type follows the key). */
export type IpSettingChange =
  | { key: "accrualMethod"; value: AccrualMethod | null }
  | { key: "actuarialFigure"; value: Fils | null }
  | { key: "earmarkProposals"; value: boolean }
  | { key: "wpsApplies"; value: WpsApplies; evidence: string }
  | { key: "holdBack"; value: { bps: number; clause: string;
    acceptedOn: string } | null }
  | { key: "priceJumpBps"; value: number }
  | { key: "renewalLeadDays"; value: number }
  | { key: "perDiemDayCount"; value: DayCount };

export type SliderChoices = Record<string, number>;

export type IpEvent = Base & (
  | { kind: "setting"; change: IpSettingChange }
  | { kind: "leaver"; employeeId: string; lastDay: string; reason: string }
  | { kind: "earmark"; amount: Fils; asOf: string }
  | { kind: "earmark-decision"; earmarkSeq: number; verdict: "signed" }
  | { kind: "earmark-decision"; earmarkSeq: number; verdict: "declined";
    reason: string }
  | { kind: "wps-note"; profileId: string; text: string; source: string;
    check: { type: "iban-bank-id" | "routing-code";
      value: string } | null }
  | { kind: "wps-fix"; fixId: string; choice: string }
  | { kind: "wps-sample"; active: boolean }
  | { kind: "hb-paid"; lineId: string; paidOn: string }
  | { kind: "hb-release"; lineId: string }
  | { kind: "hb-cancel"; lineId: string; cancelledOn: string }
  | { kind: "finding-task"; findingId: string; step: string;
    taskId: string }
  | { kind: "finding-dismiss"; findingId: string; reason: string }
  | { kind: "slider"; personId: string; choices: SliderChoices;
    takeFrom: "allowances" | "basic" }
  | { kind: "slider-agree"; sliderSeq: number; agreedOn: string }
  | { kind: "slider-sign"; sliderSeq: number; verdict: "signed" }
  | { kind: "slider-sign"; sliderSeq: number; verdict: "declined";
    reason: string }
  | { kind: "dep-claim"; sponsorId: string; depId: string;
    allowance: "school" | "ticket";
    amount: Fils; note: string }
  | { kind: "dep-renewal"; depId: string; docKind: "visa" | "eid";
    taskId: string }
  | { kind: "rate"; destination: string; perDay: Fils; source: string }
  | { kind: "travel-settle"; requestId: string });

type Drop<E> = E extends IpEvent ? Omit<E, "seq"> : never;
/** An event as the reducer takes it (who and when named, no seq yet). */
export type IpDraftEvent = Drop<IpEvent>;
type Bare<E> = E extends IpEvent ? Omit<E, "seq" | "by" | "on"> : never;
/** An event as a screen makes it: who and when are filled in for it. */
export type IpStep = Bare<IpEvent>;

export interface IpSlice {
  ipLog: IpEvent[];
  /** Counter for seq: made in the reducer (StrictMode stays sound). */
  nextIp: number;
}

export type IpAction =
  | { type: "ip-log"; event: IpDraftEvent }
  | { type: "ip-unlog"; seq: number };

export const IP_INITIAL: IpSlice = { ipLog: [], nextIp: 1 };

/** The seq the next logged event gets (for a toast's undo). */
export const nextIpSeq = (s: IpSlice): number => s.nextIp;

/**
 * A decline of an earmark or a compensation proposal is refused without
 * a valid reason (decline-reason.ts); it is stored trimmed.
 */
function declineChecked(e: IpDraftEvent): IpDraftEvent | null {
  if (e.kind !== "earmark-decision" && e.kind !== "slider-sign") return e;
  if (e.verdict !== "declined") return e;
  return isDeclineReason(e.reason)
    ? { ...e, reason: cleanReason(e.reason) } : null;
}

export function reduceIp<S extends IpSlice>(s: S, a: IpAction): S {
  switch (a.type) {
    case "ip-log": {
      const event = declineChecked(a.event);
      if (event === null) return s;
      return { ...s, ipLog: [...s.ipLog, { ...event,
        seq: s.nextIp } as IpEvent], nextIp: s.nextIp + 1 };
    }
    case "ip-unlog":
      return s.ipLog.some((e) => e.seq === a.seq)
        ? { ...s, ipLog: s.ipLog.filter((e) => e.seq !== a.seq) } : s;
  }
}
