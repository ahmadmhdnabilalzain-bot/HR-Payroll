/**
 * What the receipt reader returns. Every field says how sure the reader
 * is: found (read from a labelled line or an unambiguous shape), guessed
 * (picked by a documented rule, to be checked) or missing (nothing to
 * pick; the person types it). Money is integer fils.
 */
export type Confidence = "found" | "guessed" | "missing";

/** A reading of one field: the value, how sure, and a basis code. */
export interface Found<T> {
  value: T;
  confidence: Confidence;
  /** A code the screen words ("labelled", "first-line", ...). */
  basis: string;
  /** What the code names (the label or keyword that was matched). */
  what?: string;
}

export interface Field<T> {
  value: T | null;
  confidence: Confidence;
  basis: string;
  what?: string;
}

export interface Parsed {
  merchant: Field<string>;
  date: Field<string>;
  currency: Field<string>;
  total: Field<bigint>;
  vat: Field<bigint>;
  category: Field<string>;
}

export type FieldName = keyof Parsed;

export const FIELD_NAMES: readonly FieldName[] = ["merchant", "date",
  "currency", "total", "vat", "category"];

export const missing = <T>(basis = "none"): Field<T> => ({ value: null,
  confidence: "missing", basis });
