import { isValidIsoDate } from "@payroll/engine";
import { whyNotPlace, type LedgerEvent } from "../ledger/state";
import type { Why } from "../ledger/periods";
import {
  isFils,
  MAX_QTY,
  MAX_TERMS,
  TAX_CODES,
  type Alloc,
  type CustomerFields,
  type DocLine,
  type World,
} from "./model";
import { lineNet, lineVatsOf } from "./vat";

/**
 * The checks every step passes before it changes anything, pure and
 * shared by the reducer and the screens, so a screen says in words what
 * the reducer would refuse.
 */
/* eslint-disable no-control-regex */
const CLEAN = /[\u0000-\u001f\u007f‪-‮⁦-⁩]/g;
export const clean = (t: string, max: number): string =>
  t.replace(CLEAN, " ").trim().slice(0, max);

export const reasonOk = (r: string): boolean => clean(r, 300).length >= 3;

const TRN = /^\d{15}$/;
export const MAX_LINES = 50;

export type CustomerWhy = "name" | "trn" | "trn-taken" | "terms";

/** Why a customer's fields are refused, or null. */
export function whyNotCustomer(w: World, f: CustomerFields, except: string)
  : CustomerWhy | null {
  if (clean(f.name, 200) === "") return "name";
  const trn = f.trn.replace(/\s+/g, "");
  if (trn !== "" && !TRN.test(trn)) return "trn";
  if (trn !== "" && w.customers.some((c) => c.trn === trn &&
    c.id !== except)) return "trn-taken";
  if (!Number.isSafeInteger(f.terms) || f.terms < 0 ||
    f.terms > MAX_TERMS) return "terms";
  return null;
}

export const cleanCustomer = (f: CustomerFields): CustomerFields => ({
  name: clean(f.name, 200), nameAr: clean(f.nameAr, 200),
  trn: f.trn.replace(/\s+/g, ""), terms: f.terms,
  contact: clean(f.contact, 200) });

export type LineInput = Omit<DocLine, "id">;

export type DocWhy = "no-customer" | "bad-date" | "no-lines" | "line" |
  "vat";

/** Why a quote's or invoice's content is refused, or null. The VAT must
 * be worked out: a date no rule pack covers refuses the document. */
export function whyNotDoc(w: World, customerId: string, date: string,
  lines: readonly LineInput[]): DocWhy | null {
  if (!w.customers.some((c) => c.id === customerId)) return "no-customer";
  if (!isValidIsoDate(date)) return "bad-date";
  if (lines.length === 0 || lines.length > MAX_LINES) return "no-lines";
  const bad = lines.some((l) => clean(l.description, 200) === "" ||
    !Number.isSafeInteger(l.qty) || l.qty < 1 || l.qty > MAX_QTY ||
    !isFils(l.unitPrice) || l.unitPrice === 0 ||
    !isFils(lineNet(l)) ||
    !(TAX_CODES as readonly string[]).includes(l.taxCode));
  if (bad) return "line";
  const vat = lineVatsOf(lines.map((l, k) => ({ ...l, id: `l${k}` })), date);
  return vat.ok ? null : "vat";
}

export const linesOf = (id: string, lines: readonly LineInput[])
  : DocLine[] => lines.map((l, k) => ({ id: `${id}-l${k + 1}`,
  description: clean(l.description, 200), qty: l.qty,
  unitPrice: l.unitPrice, taxCode: l.taxCode }));

/** The ledger's own lock: may a step be dated on this day? */
export function whyNotDated(log: readonly LedgerEvent[], date: string)
  : Why | null {
  if (!isValidIsoDate(date)) return "bad-date";
  return whyNotPlace(log, date);
}

export type AllocWhy = "none" | "not-open" | "over" | "bad-amount";

/** Why a receipt's split is refused: each part is an open invoice and
 * takes no more than is still owed on it. */
export function whyNotAllocs(w: World, allocs: readonly Alloc[])
  : AllocWhy | null {
  const live = allocs.filter((a) => a.amount !== 0);
  if (live.length === 0) return "none";
  if (new Set(live.map((a) => a.invoiceId)).size !== live.length) {
    return "bad-amount";
  }
  for (const a of live) {
    if (!isFils(a.amount)) return "bad-amount";
    const i = w.invoices.find((x) => x.id === a.invoiceId);
    if (i === undefined || i.owed === 0 ||
      i.pendingVoid?.state === "waiting") return "not-open";
    if (a.amount > i.owed) return "over";
  }
  return null;
}
