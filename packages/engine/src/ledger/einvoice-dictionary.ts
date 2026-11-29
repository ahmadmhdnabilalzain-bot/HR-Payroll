import { flag, type Unverified } from "../vat/unverified";

/**
 * The e-invoice data dictionary as DATA (spec 3.16, slice F). The UAE
 * data dictionary was not found, so the shipped value holds no field
 * and no rule: nothing about the electronic field list is written in
 * code. A later version is a new value of this type, loaded from a data
 * file, never an edit of the checker.
 */
export interface DictionaryField {
  /** The key the canonical document uses for this field. */
  key: string;
  required: boolean;
}

export interface EInvoiceDictionary {
  /** Names the data; shown with every document and every refusal. */
  version: string;
  status: "none" | "loaded";
  fields: readonly DictionaryField[];
}

export const NO_DICTIONARY: EInvoiceDictionary = {
  version: "none", status: "none", fields: [] };

/** Our canonical document: keys by the dictionary, values as text. */
export interface EInvoiceDocument {
  /** The dictionary version the document was made against. */
  dictionaryVersion: string;
  fields: Readonly<Record<string, string | null>>;
}

export type DocumentCheck =
  | { status: "not-validated"; reason: "NO_DICTIONARY";
    unverified: readonly Unverified[] }
  | { status: "checked"; dictionaryVersion: string;
    /** Required keys that are absent or empty; never a value. */
    missing: string[]; unverified: readonly Unverified[] };

/**
 * With no dictionary there is nothing to check against, and the answer
 * says so. With one, only the presence of the required fields is
 * checked and the answer is `checked`, never a pass: the rules are
 * data and no rule interpreter is built.
 */
export function checkDocument(d: EInvoiceDictionary,
  doc: EInvoiceDocument): DocumentCheck {
  const unverified = [flag("EINVOICE_FIELD_LIST_NOT_APPLIED")];
  if (d.status === "none" || d.fields.length === 0) {
    return { status: "not-validated", reason: "NO_DICTIONARY", unverified };
  }
  const missing = d.fields.filter((f) => f.required &&
    (doc.fields[f.key] ?? "").trim() === "").map((f) => f.key);
  return { status: "checked", dictionaryVersion: d.version, missing,
    unverified };
}
