import { MONEY_MASK } from "../ui/mask";
import type { FieldKey } from "./types";

/**
 * Hide amounts and the IT role: money is masked by what a field IS, not
 * by a pattern over free text. Page text, which has no field type, is
 * masked by a pattern that also catches small amounts ("45.00") that the
 * general one lets through.
 */
export const MONEY_KEYS: ReadonlySet<FieldKey> = new Set<FieldKey>([
  "subtotal", "vat", "total", "amount"]);

export const isMoneyKey = (k: FieldKey): boolean => MONEY_KEYS.has(k);

const AMOUNT = /(?:AED\s*)?\d[\d,]*\.\d{1,2}\b|AED\s*\d[\d,]*\b/g;

export const maskAmounts = (t: string): string =>
  t.replace(AMOUNT, MONEY_MASK);

/** A value as this viewer may see it. */
export const shown = (k: FieldKey, v: string, canSee: boolean): string =>
  canSee || !isMoneyKey(k) ? v : MONEY_MASK;
