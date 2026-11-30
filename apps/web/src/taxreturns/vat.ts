import {
  computeVat201,
  EMIRATES,
  fils,
  vatReturnDue,
  type Emirate,
  type FtaBoxInput,
  type TraceLine,
  type Vat201,
  type Vat201Doc,
  type VatPeriod,
  type VatReturnDue,
  type VatTreatment,
} from "@payroll/engine";
import type { PayablesState, TaxCode } from "../payables/model";
import { supplierOf, world } from "../payables/world";
import {
  keyOf,
  PORTAL_BOXES,
  portalKey,
  vatPeriodOf,
  type Claim,
  type PortalBox,
  type PortalEntry,
  type TaxState,
} from "./model";
import { salesIn, type Sale } from "./sales";

/**
 * The VAT return's workings, worked out: the period's sales from the
 * sales register and its booked supplier bills from payables, put
 * through the engine's computeVat201 with the input tax each purchase
 * claims (a person's decision, never the product's) and boxes 2, 6
 * and 7 as entered from the authority's portal. Pure: a test feeds it
 * any state.
 */
export interface VatDoc {
  id: string;
  direction: "sale" | "purchase";
  /** Sale kind word key, or the supplier and bill number. */
  what: string;
  /** Sale or bill id, for a link. */
  ref: string;
  date: string;
  credit: boolean;
  treatment: VatTreatment | "undecided";
  emirate: Emirate | null;
  net: number;
  vat: number;
  claim: Claim | null;
}

export interface VatView {
  key: string;
  period: VatPeriod;
  due: VatReturnDue;
  dueTrace: TraceLine;
  docs: VatDoc[];
  portal: Record<PortalBox, PortalEntry>;
  result: Vat201;
  trace: TraceLine[];
}

const TREATMENT: Record<TaxCode, VatTreatment | "undecided"> = {
  SR: "standard", ZR: "zero-rated", EX: "exempt", OOS: "out-of-scope",
  UND: "undecided",
};

const saleDoc = (x: Sale): VatDoc => ({ id: x.id, direction: "sale",
  what: x.what, ref: x.id, date: x.date, credit: x.kind === "credit-note",
  treatment: x.treatment, emirate: x.emirate, net: x.net, vat: x.vat,
  claim: null });

/** Booked and paid bills dated in the period, one document a line. */
export function purchaseDocs(p: PayablesState, t: TaxState,
  period: VatPeriod): VatDoc[] {
  const w = world(p);
  return w.bills.filter((b) => (b.state === "booked" ||
    b.state === "paid") && b.issueDate >= period.start &&
    b.issueDate <= period.end).flatMap((b) => b.lines.map((l): VatDoc => {
    const id = `${b.id}:${l.id}`;
    const name = supplierOf(w, b.supplierId)?.name ?? "";
    return { id, direction: "purchase", what: `${name}, ${b.number}`,
      ref: b.id, date: b.issueDate, credit: false,
      treatment: TREATMENT[l.taxCode], emirate: null, net: l.net,
      vat: l.vat ?? 0, claim: t.claims[id] ?? null };
  }));
}

/** Every document of the period, sales first. */
export function docsOf(p: PayablesState, t: TaxState,
  period: VatPeriod): VatDoc[] {
  return [...salesIn(period.start, period.end).map(saleDoc),
    ...purchaseDocs(p, t, period)];
}

const claimedOf = (d: VatDoc): bigint | null => d.claim === null ? null
  : d.claim === "full" ? BigInt(d.vat) : 0n;

/** An undecided tax code goes in as standard with no claim decided, so
 * the engine reports it rather than the screen hiding it. */
export function engineDoc(d: VatDoc): Vat201Doc {
  const claimed = d.direction === "sale" || d.treatment === "undecided"
    ? null : claimedOf(d);
  return { id: d.id, direction: d.direction,
    kind: d.credit ? "credit-note" : "tax-invoice",
    treatment: d.treatment === "undecided" ? "standard" : d.treatment,
    emirate: d.emirate, net: fils(BigInt(d.net)), vat: fils(BigInt(d.vat)),
    claimedVat: claimed === null ? null : fils(claimed),
    correctsPeriodStart: null };
}

export function boxInput(e: PortalEntry): FtaBoxInput {
  if (e.kind === "entered") {
    return { kind: "entered", amount: fils(BigInt(e.amount)),
      vat: fils(BigInt(e.vat)) };
  }
  return e.kind === "none" ? { kind: "none" } : { kind: "not-entered" };
}

export function portalOf(t: TaxState, start: string)
  : Record<PortalBox, PortalEntry> {
  const out = {} as Record<PortalBox, PortalEntry>;
  for (const b of PORTAL_BOXES) {
    out[b] = t.portal[portalKey(start, b)] ?? { kind: "not-entered" };
  }
  return out;
}

/** The whole VAT return for the period before `asOf`. */
export function vatView(p: PayablesState, t: TaxState, asOf: string)
  : VatView {
  const period = vatPeriodOf(asOf);
  const docs = docsOf(p, t, period);
  const portal = portalOf(t, period.start);
  const r = computeVat201({ periodStart: period.start,
    periodEnd: period.end, documents: docs.map(engineDoc),
    box2: boxInput(portal["2"]), box6: boxInput(portal["6"]),
    box7: boxInput(portal["7"]), adjustments: {},
    refundRequested: false });
  const due = vatReturnDue(period.end, []);
  return { key: keyOf("vat", period.start), period, due: due.value,
    dueTrace: due.trace[0]!, docs, portal, result: r.value,
    trace: r.trace };
}

/** True when the engine says the return is complete. */
export const vatReady = (v: VatView): boolean =>
  v.result.status === "complete";

/** The trace line of a box ("1", "14", ...). */
export const traceOfBox = (v: VatView, box: string)
  : TraceLine | undefined => v.trace.find((x) =>
  x.id === `vat201.box.${box}`);

/** The documents that went into a box, as the engine places them. */
export function docsInBox(v: VatView, box: string,
  emirate?: Emirate): VatDoc[] {
  const sale = v.docs.filter((d) => d.direction === "sale");
  const buy = v.docs.filter((d) => d.direction === "purchase");
  switch (box) {
    case "1": return sale.filter((d) => d.treatment === "standard" &&
      (emirate === undefined || d.emirate === emirate));
    case "3": return buy.filter((d) => d.treatment === "reverse-charge");
    case "4": return sale.filter((d) => d.treatment === "zero-rated");
    case "5": return sale.filter((d) => d.treatment === "exempt");
    case "9": return buy.filter((d) => d.treatment === "standard" ||
      d.treatment === "undecided");
    case "10": return buy.filter((d) => d.treatment === "reverse-charge");
    default: return [];
  }
}

/** The emirates with a figure in Box 1 (the others are all zero). */
export const usedEmirates = (v: VatView): Emirate[] =>
  EMIRATES.filter((e) => v.docs.some((d) => d.direction === "sale" &&
    d.treatment === "standard" && d.emirate === e));
