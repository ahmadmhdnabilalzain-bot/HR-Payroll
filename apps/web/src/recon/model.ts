import { useMemo } from "react";
import { personOf } from "../demo/derive";
import { RUN } from "../demo/run";
import type {
  LearnedRule,
  ReconException,
  ReconPeriod,
  ReconResult,
  Resolution,
} from "../demo/data/recon-types";
import { resKey, type Who } from "../demo/recon-state";
import { useDemo, type DemoState } from "../demo/state";
import { asSeat, worksRecon, type Viewer } from "../nav/seats";
import { payrollBank } from "../tenant/say";

/** The period the pay run is on; the closed month is September. */
export const CURRENT: ReconPeriod = RUN;

export const parsePeriod = (x: string | undefined): ReconPeriod | null =>
  x === "2026-09" || x === "2026-10" ? x : null;

export type ReconStatus = "waiting" | "open" | "ready" | "sent" | "signed";

/** Where a period stands, from four facts (pure, so tests can walk it). */
export function statusOf(f: { loaded: boolean; open: number;
  sent: boolean; signed: boolean }): ReconStatus {
  if (f.signed) return "signed";
  if (!f.loaded) return "waiting";
  if (f.open > 0) return "open";
  return f.sent ? "sent" : "ready";
}

export function statusWord(s: ReconStatus, open: number): string {
  switch (s) {
    case "waiting": return `Waiting for ${payrollBank()} statement`;
    case "open": return open === 1 ? "1 exception"
      : `${String(open)} exceptions`;
    case "ready": return "Ready to send for sign off";
    case "sent": return "Waiting for the General manager";
    case "signed": return "Signed off";
  }
}

/** HR prepares (so do the finance seats); the General manager signs
 * off. Never the chairman. */
export const mayPrepare = (s: Pick<DemoState, "role" | "readOnly" |
  "seatGrants">)
  : boolean => (s.role === "hr" || worksRecon(s.seatGrants)) &&
    !s.readOnly;
export const maySign = (s: Pick<DemoState, "role" | "readOnly">)
  : boolean => s.role === "gm" && !s.readOnly;
/** IT sees no one's pay, so no reconciliation. */
export const maySee = (who: Viewer): boolean => {
  const seat = asSeat(who);
  return seat.role === "hr" || seat.role === "gm" ||
    worksRecon(seat.grants);
};

/** The resolutions of one period, by exception id. */
export function resolutionsOf(s: DemoState, p: ReconPeriod)
  : Record<string, Resolution> {
  const out: Record<string, Resolution> = {};
  for (const [k, v] of Object.entries(s.recon.resolutions)) {
    if (k.startsWith(`${p}|`)) out[k.slice(p.length + 1)] = v;
  }
  return out;
}

/** The one place a period is worked out for a screen. */
export function useRecon(period: ReconPeriod) {
  const { data, state } = useDemo();
  const r = state.recon;
  const mine = useMemo(() => resolutionsOf(state, period),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [r.resolutions, period]);
  const result: ReconResult = useMemo(() => data.recon.reconcile(period,
    { resolutions: mine, manual: r.manual, rules: r.rules }),
  [data, period, mine, r.manual, r.rules]);
  const loaded = r.loaded[period] ?? null;
  const sent = r.ready[period] ?? null;
  const signed = r.signed[period] ?? null;
  const status = statusOf({ loaded: loaded !== null,
    open: result.counts.open, sent: sent !== null, signed: signed !== null });
  return { data, state, result, loaded, sent, signed, status,
    locked: signed !== null, statement: data.recon.statement(period),
    label: data.recon.label(period) };
}

/** Who is acting and on which demo date. */
export function useWho(): Who {
  const { data, state } = useDemo();
  return { by: personOf(data, state.role), role: state.role,
    on: data.payCalendar().asOf };
}

export const exHref = (p: ReconPeriod, id: string): string =>
  `#/pay-run/recon/${p}/${encodeURIComponent(id)}`;
export const periodHref = (p: ReconPeriod): string =>
  p === CURRENT ? "#/pay-run/recon" : `#/pay-run/recon/${p}`;

/** A resolution entry for the proposal of an exception. */
export function acceptProposal(e: ReconException, who: Who)
  : { id: string; res: Resolution } {
  const kind = e.proposal.kind;
  return { id: e.id, res: { kind, ...who,
    ...(kind === "raised" ? { message: e.draft } : {}) } };
}

/** The proposals one tap may accept at once (not a re-issue). */
export const bulkable = (e: ReconException): boolean =>
  e.resolution === null && e.proposal.kind !== "reissue";

/** The rule a proposal would teach, ready to dispatch. */
export function ruleOf(e: ReconException, who: Who)
  : Omit<LearnedRule, "id"> | null {
  const l = e.proposal.learn;
  return l === null ? null : { ...l, by: who.by, on: who.on };
}

export { resKey };
