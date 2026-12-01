import type { PayablesSlice } from "../payables/model";
import type { SalesHost } from "./vat";
import { seatOfSession } from "../payrun/flow/model";
import { whyNotDecline, whyNotStep, whyNotUndo, lastStep } from "./chain";
import { ctReadyFor } from "./ct";
import { whyNotPlace, type LedgerEvent } from "../ledger/state";
import {
  blankSign,
  cleanText,
  ctPeriodOf,
  isFils,
  keyOf,
  locked,
  MAX_LABEL,
  MAX_REASON,
  portalKey,
  signOf,
  vatPeriodOf,
  type Claim,
  type Effect,
  type PortalBox,
  type RetKind,
  type Sbr,
  type TaxSlice,
  type TaxState,
} from "./model";
import { purchaseDocs, vatReady, vatView } from "./vat";

/**
 * The reducer of the tax returns. A refusal returns the state as it
 * was, so no audit line is written for it. Every action carries the
 * demo clock's day (`asOf`), which picks the period, and who and when.
 * Workings change only while the return is not yet prepared; the
 * readiness to prepare is worked out here from the same sources the
 * screen reads, never taken from the screen.
 */
export type PortalIn =
  | { kind: "not-entered" }
  | { kind: "none" }
  | { kind: "entered"; amount: number; vat: number };

interface At { asOf: string; by: string; on: string }

export type TaxAction =
  | ({ type: "tax-claim"; docId: string; claim: Claim | null } & At)
  | ({ type: "tax-portal"; box: PortalBox; entry: PortalIn } & At)
  | ({ type: "tax-adj-add"; label: string; note: string; source: string;
    amount: number; effect: Effect } & At)
  | ({ type: "tax-adj-remove"; id: string } & At)
  | ({ type: "tax-sbr"; sbr: Sbr } & At)
  /** `revenue`: the ledger's revenue to date in fils, for the CT gate. */
  | ({ type: "tax-step"; ret: RetKind; revenue?: number } & At)
  | ({ type: "tax-undo"; ret: RetKind } & At)
  | ({ type: "tax-decline"; ret: RetKind; reason: string } & At)
  | ({ type: "tax-pdf"; ret: RetKind; lang: "en" | "ar" } & At);

export const TAX_ACTIONS = ["tax-claim", "tax-portal", "tax-adj-add",
  "tax-adj-remove", "tax-sbr", "tax-step", "tax-undo", "tax-decline",
  "tax-pdf"] as const;

type Host = TaxSlice & PayablesSlice & SalesHost & { role: string;
  readOnly: boolean;
  seatGrants: readonly string[];
  /** The ledger's log: a month that is closed takes no workings. */
  ledgerLog?: readonly LedgerEvent[];
};

const put = <S extends Host>(s: S, t: Partial<TaxState>): S =>
  ({ ...s, taxReturns: { ...s.taxReturns, ...t } });

export const retKey = (ret: RetKind, asOf: string): string =>
  ret === "vat" ? keyOf("vat", vatPeriodOf(asOf).start)
    : keyOf("ct", ctPeriodOf(asOf).start);

/** HR or the Finance officer, not read only: the preparing seats. */
const mayWork = (s: Host): boolean => {
  const seat = seatOfSession(s);
  return seat === "hr" || seat === "finance";
};

function readyOf(s: Host, ret: RetKind, asOf: string,
  revenue: number): boolean {
  return ret === "vat" ? vatReady(vatView(s.payables, s.taxReturns, asOf,
    s))
    : ctReadyFor(s.taxReturns, asOf, BigInt(revenue));
}

function claim<S extends Host>(s: S, a: Extract<TaxAction,
  { type: "tax-claim" }>): S {
  const t = s.taxReturns;
  const period = vatPeriodOf(a.asOf);
  const docs = purchaseDocs(s.payables, t, period);
  const doc = docs.find((d) => d.id === a.docId);
  if (doc === undefined || doc.treatment !== "standard" &&
    doc.treatment !== "reverse-charge") return s;
  const claims = { ...t.claims };
  if (a.claim === null) delete claims[a.docId];
  else claims[a.docId] = a.claim;
  return put(s, { claims });
}

function portal<S extends Host>(s: S, a: Extract<TaxAction,
  { type: "tax-portal" }>): S {
  const e = a.entry;
  if (e.kind === "entered" && (!isFils(e.amount) || !isFils(e.vat))) {
    return s;
  }
  const k = portalKey(vatPeriodOf(a.asOf).start, a.box);
  const entry = e.kind === "not-entered" ? e : e.kind === "none"
    ? { kind: "none" as const, by: a.by, on: a.on }
    : { ...e, by: a.by, on: a.on };
  return put(s, { portal: { ...s.taxReturns.portal, [k]: entry } });
}

function adjAdd<S extends Host>(s: S, a: Extract<TaxAction,
  { type: "tax-adj-add" }>, key: string): S {
  const label = cleanText(a.label, MAX_LABEL);
  const note = cleanText(a.note, MAX_REASON);
  const source = cleanText(a.source, MAX_LABEL);
  if (label.length < 3 || note.length < 3 || source.length < 3 ||
    !isFils(a.amount) || a.amount === 0 ||
    (a.effect !== "add" && a.effect !== "deduct")) return s;
  const t = s.taxReturns;
  const adj = { id: `ADJ-${String(t.seq).padStart(3, "0")}`, label, note,
    source, amount: a.amount, effect: a.effect, by: a.by, on: a.on };
  return put(s, { adjs: { ...t.adjs, [key]: [...t.adjs[key] ?? [], adj] },
    seq: t.seq + 1 });
}

function workings<S extends Host>(s: S, a: TaxAction): S {
  const ret: RetKind = a.type === "tax-claim" || a.type === "tax-portal"
    ? "vat" : "ct";
  const key = retKey(ret, a.asOf);
  if (!mayWork(s) || locked(signOf(s.taxReturns, key))) return s;
  if (s.ledgerLog !== undefined && whyNotPlace(s.ledgerLog, a.asOf) !==
    null) return s;
  const t = s.taxReturns;
  switch (a.type) {
    case "tax-claim": return claim(s, a);
    case "tax-portal": return portal(s, a);
    case "tax-adj-add": return adjAdd(s, a, key);
    case "tax-adj-remove": {
      const list = t.adjs[key] ?? [];
      if (!list.some((x) => x.id === a.id)) return s;
      return put(s, { adjs: { ...t.adjs, [key]: list.filter((x) =>
        x.id !== a.id) } });
    }
    case "tax-sbr": {
      const b = a.sbr;
      const ok = (v: unknown) => v === null || typeof v === "boolean";
      if (typeof b.elected !== "boolean" || !ok(b.priorWithin) ||
        !ok(b.freeZoneOrMne)) return s;
      return put(s, { sbr: { ...t.sbr, [key]: { ...b } } });
    }
    default: return s;
  }
}

function chainStep<S extends Host>(s: S, a: TaxAction): S {
  if (a.type !== "tax-step" && a.type !== "tax-undo" &&
    a.type !== "tax-decline") return s;
  const t = s.taxReturns;
  const key = retKey(a.ret, a.asOf);
  const r = signOf(t, key);
  const seat = seatOfSession(s);
  const save = (signs: typeof r.signs, declined = r.declined): S =>
    put(s, { signs: { ...t.signs, [key]: { signs, declined } } });
  if (a.type === "tax-step") {
    // A corporate tax step must say the ledger's revenue (fils).
    if (a.ret === "ct" && !isFils(a.revenue)) return s;
    const n = r.signs.findIndex((x) => x === null);
    if (whyNotStep(r.signs, a.by, seat, n !== 0 ||
      readyOf(s, a.ret, a.asOf, a.revenue ?? 0)) !== null) return s;
    return save(r.signs.map((x, i) => i === n ? { by: a.by, on: a.on }
      : x), n === 0 ? null : r.declined);
  }
  if (a.type === "tax-undo") {
    if (whyNotUndo(r.signs, a.by) !== null) return s;
    const last = lastStep(r.signs);
    return save(r.signs.map((x, i) => i === last ? null : x));
  }
  const reason = cleanText(a.reason, MAX_REASON);
  const n = r.signs.findIndex((x) => x === null);
  if (reason.length < 3 || whyNotDecline(r.signs, a.by, seat) !== null) {
    return s;
  }
  return save(blankSign().signs, { by: a.by, on: a.on, reason, step: n });
}

export function reduceTax<S extends Host>(s: S, a: TaxAction): S {
  if (s.readOnly || s.role === "it") return s;
  switch (a.type) {
    case "tax-step":
    case "tax-undo":
    case "tax-decline": return chainStep(s, a);
    case "tax-pdf": {
      const t = s.taxReturns;
      if (a.lang !== "en" && a.lang !== "ar") return s;
      return put(s, { pdfs: [...t.pdfs, { ret: a.ret,
        key: retKey(a.ret, a.asOf), lang: a.lang, by: a.by, on: a.on }] });
    }
    default: return workings(s, a);
  }
}
