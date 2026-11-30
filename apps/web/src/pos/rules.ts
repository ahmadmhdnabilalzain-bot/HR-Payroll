import { isValidIsoDate } from "@payroll/engine";
import { whyNotPlace, type LedgerEvent } from "../ledger/state";
import {
  CATEGORY_IDS,
  DENOMS,
  LIMIT_ROLES,
  MAX_COUNT,
  TAX_CODES,
  isFils,
  type Counts,
  type Limit,
  type LimitRole,
  type PosSetup,
  type ProductFields,
} from "./model";
import type { World } from "./world";

/** Why a step is refused, as a code; the words are in words-en.ts. */
export type Why =
  | "seat" | "no-shift" | "shift-open" | "bad-lines" | "bad-product"
  | "bad-qty" | "bad-pct" | "need-reason" | "over-limit" | "signoff"
  | "pay-sum" | "pay-method" | "short-cash" | "declined" | "offline-card"
  | "stock" | "locked" | "too-big" | "zero-total" | "not-found"
  | "voided" | "returned" | "bad-return" | "bad-count" | "queued"
  | "not-open" | "bad-sku" | "sku-taken" | "bad-barcode"
  | "barcode-taken" | "bad-name" | "bad-price" | "bad-tax" | "bad-cat"
  | "stock-code" | "bad-limit" | "no-method" | "drawer" | "own-signoff"
  | "within-limit" | "not-waiting" | "signer-limit" | "has-returns"
  | "bad-date" | "closed-shift";

/* eslint-disable no-control-regex */
const CLEAN = /[\u0000-\u001f\u007f‪-‮⁦-⁩]/g;
export const clean = (t: string, max: number): string =>
  t.replace(CLEAN, " ").trim().slice(0, max);

export const reasonOk = (r: string): boolean => clean(r, 300).length >= 3;

export const isPct = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 100;

/** The ledger's own lock: may a step be dated on this day? */
export function whyNotDated(log: readonly LedgerEvent[], date: string)
  : Why | null {
  if (!isValidIsoDate(date)) return "bad-date";
  return whyNotPlace(log, date) === null ? null : "locked";
}

/** The discount limits for a seat's role; null for a seat with none. */
export function limitOf(setup: PosSetup, role: string): Limit | null {
  return (LIMIT_ROLES as readonly string[]).includes(role)
    ? setup.limits[role as LimitRole] : null;
}

/** Is a discount of `pct` within the role's limit of this kind? */
export function withinLimit(setup: PosSetup, role: string,
  kind: "line" | "sale", pct: number): boolean {
  const l = limitOf(setup, role);
  return l !== null && pct <= l[kind];
}

/** A cash count is sound: known denominations, whole counts. */
export function countsOk(c: Counts): boolean {
  const known = new Set(DENOMS.map(String));
  return Object.entries(c).every(([k, n]) => known.has(k) &&
    Number.isSafeInteger(n) && n >= 0 && n <= MAX_COUNT);
}

/** A count with the zero entries dropped, so equal counts are equal. */
export const tidyCount = (c: Counts): Counts => Object.fromEntries(
  Object.entries(c).filter(([, n]) => n > 0));

const SKU = /^[A-Z0-9][A-Z0-9._-]{1,19}$/;
const BARCODE = /^\d{6,18}$/;

/** Why a product's fields are refused, or null. */
export function whyNotProduct(w: World, f: ProductFields, except: string)
  : Why | null {
  if (!SKU.test(f.sku)) return "bad-sku";
  if (w.products.some((p) => p.sku === f.sku && p.id !== except)) {
    return "sku-taken";
  }
  if (!BARCODE.test(f.barcode)) return "bad-barcode";
  if (w.products.some((p) => p.barcode === f.barcode &&
    p.id !== except)) return "barcode-taken";
  if (clean(f.name, 120) === "") return "bad-name";
  if (!isFils(f.unitPrice) || f.unitPrice < 1) return "bad-price";
  if (!(TAX_CODES as readonly string[]).includes(f.vat)) return "bad-tax";
  if (!CATEGORY_IDS.includes(f.category)) return "bad-cat";
  return null;
}

export const cleanProduct = (f: ProductFields): ProductFields => ({
  sku: f.sku.trim().toUpperCase(), barcode: f.barcode.trim(),
  name: clean(f.name, 120), nameAr: clean(f.nameAr, 120),
  unitPrice: f.unitPrice, vat: f.vat,
  stockCode: f.stockCode.trim().toUpperCase().slice(0, 30),
  active: f.active, category: f.category });

/** Why Setup's values are refused, or null. */
export function whyNotSetup(s: PosSetup): Why | null {
  for (const r of LIMIT_ROLES) {
    const l = s.limits[r];
    if (!isPct(l.line) || !isPct(l.sale)) return "bad-limit";
  }
  return s.cash || s.card ? null : "no-method";
}

export const cleanSetup = (s: PosSetup): PosSetup => ({ ...s,
  footer: clean(s.footer, 200), footerAr: clean(s.footerAr, 200) });
