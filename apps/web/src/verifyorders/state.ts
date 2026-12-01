import { hireplusOn } from "../hireplus/mirror";
import type { Role } from "../demo/state";
import { applyEvent, foldOrders, liveOf, type CheckId, type DocStep,
  type Op, type OrderEvent, type Stamp, type Subject } from "./model";

/**
 * The orders as one append-only log. A refused step returns the same
 * state object, so no audit line is written for it. Every step is HR's:
 * any other role's step is refused here as well as on the screen.
 */
export interface VerifyLinkSlice {
  verifyLinkLog: OrderEvent[];
  verifyLinkNext: number;
}

export const VERIFYLINK_INITIAL: VerifyLinkSlice = {
  verifyLinkLog: [], verifyLinkNext: 1,
};

type St = Stamp;
export type VerifyLinkAction =
  | { type: "verifyorders-open"; subject: Subject; st: St }
  | { type: "verifyorders-consent"; orderId: string; date: string;
    note: string; st: St }
  | { type: "verifyorders-checks"; orderId: string; checks: CheckId[];
    st: St }
  | { type: "verifyorders-doc"; orderId: string; check: CheckId;
    step: DocStep; st: St }
  | { type: "verifyorders-send"; orderId: string; st: St }
  | { type: "verifyorders-collect"; orderId: string; st: St }
  | { type: "verifyorders-decide"; orderId: string;
    verdict: "clear" | "hold"; reason: string; st: St }
  | { type: "verifyorders-undo"; orderId: string; st: St };

export const VERIFYLINK_TYPES = {
  "verifyorders-open": true, "verifyorders-consent": true,
  "verifyorders-checks": true, "verifyorders-doc": true,
  "verifyorders-send": true, "verifyorders-collect": true,
  "verifyorders-decide": true, "verifyorders-undo": true,
} as const;

function opOf(a: Exclude<VerifyLinkAction, { type: "verifyorders-undo" }>)
  : Op {
  switch (a.type) {
    case "verifyorders-open": return { k: "open", subject: a.subject };
    case "verifyorders-consent": return { k: "consent", date: a.date,
      note: a.note };
    case "verifyorders-checks": return { k: "checks", checks: a.checks };
    case "verifyorders-doc": return { k: "doc", check: a.check,
      step: a.step };
    case "verifyorders-send": return { k: "send" };
    case "verifyorders-collect": return { k: "collect" };
    case "verifyorders-decide": return { k: "decide", verdict: a.verdict,
      reason: a.reason };
  }
}

export function reduceVerifyLink<S extends VerifyLinkSlice>(s: S,
  a: VerifyLinkAction): S {
  if (!hireplusOn("verifylink")) return s;
  if (a.st.role !== "hr") return s;
  const seq = s.verifyLinkNext;
  const log = s.verifyLinkLog;
  if (a.type === "verifyorders-undo") {
    const mine = liveOf(log).filter((e) => e.orderId === a.orderId);
    const last = mine.at(-1);
    if (last === undefined) return s;
    const ev: OrderEvent = { seq, orderId: a.orderId, by: a.st.by,
      role: a.st.role, on: a.st.on, op: { k: "undo", of: last.seq } };
    return { ...s, verifyLinkLog: [...log, ev], verifyLinkNext: seq + 1 };
  }
  const orderId = a.type === "verifyorders-open" ? `vo-${seq}` : a.orderId;
  const ev: OrderEvent = { seq, orderId, by: a.st.by, role: a.st.role,
    on: a.st.on, op: opOf(a) };
  if (applyEvent(foldOrders(log), ev) === null) return s;
  return { ...s, verifyLinkLog: [...log, ev], verifyLinkNext: seq + 1 };
}
