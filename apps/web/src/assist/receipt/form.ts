import { amountToFils, showFils } from "./amount";
import type { FieldName, Parsed } from "./types";

/**
 * The scanner's editable draft: what the person sees and changes before
 * saving. Text in, text out; the amounts become fils only in `check`.
 */
export interface Form {
  merchant: string;
  date: string;
  currency: string;
  total: string;
  vat: string;
  category: string;
}

export const formFrom = (p: Parsed): Form => ({
  merchant: p.merchant.value ?? "", date: p.date.value ?? "",
  currency: p.currency.value ?? "AED",
  total: p.total.value === null ? "" : showFils(p.total.value),
  vat: p.vat.value === null ? "" : showFils(p.vat.value),
  category: p.category.value ?? "" });

/** True when the person has changed a field from what was read. */
export const edited = (f: Form, from: Form, k: FieldName): boolean =>
  f[k] !== from[k];

export type FormError = "merchant" | "date" | "total" | "vat" | "currency";

export interface Checked { errors: FormError[]; total: bigint | null;
  vat: bigint | null }

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** What stops the draft being saved; none means it can be. */
export function check(f: Form): Checked {
  const errors: FormError[] = [];
  const total = f.total.trim() === "" ? null : amountToFils(f.total);
  const vat = f.vat.trim() === "" ? null : amountToFils(f.vat);
  if (f.merchant.trim() === "") errors.push("merchant");
  if (!ISO.test(f.date)) errors.push("date");
  if (total === null || total <= 0n) errors.push("total");
  if (f.vat.trim() !== "" && (vat === null || (total !== null &&
    vat >= total))) errors.push("vat");
  if (f.currency.trim().toUpperCase() !== "AED") errors.push("currency");
  return { errors, total, vat };
}
