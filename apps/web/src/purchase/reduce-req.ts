import { signOffRoute } from "@payroll/engine";
import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import { mayRaise, seatOfState, signRole } from "./access";
import { clean, numberOf, swap, withPurchase, type Host }
  from "./helpers";
import {
  centreOk,
  dateOk,
  estimateOf,
  linesOk,
  NOTE_MAX,
  TITLE_MAX,
  type LineInput,
} from "./lines-req";
import type { PurchaseState, Requisition, Signature } from "./model";
import { reduceRfq, RFQ_TYPES, type RfqAction } from "./rfq-reduce";

/**
 * Requisitions (area 2): a department head or a purchase seat asks to
 * buy; the route of roles that sign it off is fixed when it is sent,
 * by amount and cost centre (settings). Each step is signed by a seat
 * holding that role, in order, never by the maker or by someone who
 * signed an earlier step. Every decision can be taken back by the
 * person who made it while nothing later depends on it. Quotes (RFQ)
 * are in rfq-reduce.ts and dispatched from here.
 */
export interface ReqInput {
  /** "" for a new requisition. */
  id: string;
  title: string;
  costCentre: string;
  neededBy: string;
  note: string;
  lines: LineInput[];
}

export type ReqOnly =
  | { type: "pur-req-save"; req: ReqInput; by: string; on: string }
  | { type: "pur-req-delete"; id: string; by: string }
  | { type: "pur-req-submit"; id: string; by: string; on: string }
  | { type: "pur-req-takeback"; id: string; by: string }
  | { type: "pur-req-decide"; id: string; by: string; on: string }
    & ({ verdict: "sign-off" } | { verdict: "decline"; reason: string })
  | { type: "pur-req-undo"; id: string; by: string };

export type ReqAction = ReqOnly | RfqAction;

export const REQ_ONLY = ["pur-req-save", "pur-req-delete",
  "pur-req-submit", "pur-req-takeback", "pur-req-decide",
  "pur-req-undo"] as const;

export const REQ_TYPES = [...REQ_ONLY, ...RFQ_TYPES] as const;

/** Is a requisition taken further (an RFQ or an order that stands)? */
export function reqUsed(p: PurchaseState, id: string): boolean {
  return p.rfqs.some((x) => x.reqId === id && x.state !== "cancelled") ||
    p.orders.some((x) => x.reqId === id && x.state !== "cancelled");
}

/** The route step waiting for a signature, or null. */
export const nextStep = (r: Requisition): Requisition["route"][number] |
  null => r.state === "waiting" ? r.route[r.signs.length] ?? null : null;

/** May this person sign the next step (seat, and not their own)? */
export function maySignReq(r: Requisition, role: string | null,
  by: string): boolean {
  const step = nextStep(r);
  return step !== null && role === step && by !== r.by &&
    by !== r.submittedBy && !r.signs.some((x) => x.by === by);
}

function saveReq<S extends Host>(s: S, a: Extract<ReqOnly,
  { type: "pur-req-save" }>): S {
  const p = s.purchase;
  const i = a.req;
  const base = i.id === "" ? undefined :
    p.requisitions.find((x) => x.id === i.id);
  if (i.id !== "" && (base === undefined || base.state !== "draft" ||
    base.by !== a.by)) return s;
  const title = clean(String(i.title ?? ""), TITLE_MAX);
  const lines = linesOk(i.lines, p.next.line);
  if (title === "" || !centreOk(i.costCentre) || !dateOk(i.neededBy) ||
    lines === null || !Number.isSafeInteger(estimateOf(lines))) return s;
  const next = { ...p.next, line: p.next.line + lines.length };
  const fields = { title, costCentre: i.costCentre, neededBy: i.neededBy,
    note: clean(String(i.note ?? ""), NOTE_MAX), lines };
  if (base !== undefined) {
    return withPurchase(s, { requisitions: swap(p.requisitions, base.id,
      (x) => ({ ...x, ...fields })), next });
  }
  const r: Requisition = { id: `req-${p.next.req}`,
    number: numberOf("REQ", p.next.req), ...fields, state: "draft",
    route: [], signs: [], by: a.by, on: a.on, submittedBy: null };
  return withPurchase(s, { requisitions: [...p.requisitions, r],
    next: { ...next, req: p.next.req + 1 } });
}

export function reduceReq<S extends Host>(s: S, a: ReqAction): S {
  if ((RFQ_TYPES as readonly string[]).includes(a.type)) {
    return reduceRfq(s, a as RfqAction);
  }
  const p = s.purchase;
  const seat = seatOfState(s);
  const a2 = a as ReqOnly;
  if (typeof a2.by !== "string" || a2.by === "") return s;
  if ("on" in a2 && !dateOk(a2.on)) return s;
  if (a2.type === "pur-req-save") {
    return mayRaise(seat) ? saveReq(s, a2) : s;
  }
  const r = p.requisitions.find((x) => x.id === a2.id);
  if (r === undefined) return s;
  const put = (f: (x: Requisition) => Requisition): S =>
    withPurchase(s, { requisitions: swap(p.requisitions, r.id, f) });
  switch (a2.type) {
    case "pur-req-delete":
      if (r.state !== "draft" || r.by !== a2.by) return s;
      return withPurchase(s, { requisitions: p.requisitions.filter((x) =>
        x.id !== r.id) });
    case "pur-req-submit": {
      if (r.state !== "draft" || r.by !== a2.by || !mayRaise(seat)) {
        return s;
      }
      const route = signOffRoute(estimateOf(r.lines), r.costCentre,
        p.settings.routes);
      if (route.length === 0) return s;
      return put((x) => ({ ...x, state: "waiting", route: [...route],
        signs: [], submittedBy: a2.by }));
    }
    case "pur-req-takeback":
      if (r.state !== "waiting" || r.submittedBy !== a2.by ||
        r.signs.length > 0) return s;
      return put((x) => ({ ...x, state: "draft", route: [], signs: [],
        submittedBy: null }));
    case "pur-req-decide": {
      const step = nextStep(r);
      if (step === null || !maySignReq(r, signRole(seat), a2.by)) return s;
      // The one rule for every decline: no valid reason, no decline.
      if (a2.verdict === "decline" && !isDeclineReason(a2.reason)) return s;
      const signs = [...r.signs, { role: step, by: a2.by, on: a2.on,
        verdict: a2.verdict, reason: a2.verdict === "decline"
          ? cleanReason(a2.reason) : "" }];
      return put((x) => ({ ...x, signs, state: a2.verdict === "decline"
        ? "declined" : signs.length === r.route.length ? "signed-off"
          : "waiting" }));
    }
    case "pur-req-undo": {
      const last = r.signs[r.signs.length - 1];
      if (last === undefined || last.by !== a2.by ||
        r.state === "draft" || reqUsed(p, r.id)) return s;
      return put((x) => ({ ...x, signs: x.signs.slice(0, -1),
        state: "waiting" }));
    }
  }
  return s;
}
