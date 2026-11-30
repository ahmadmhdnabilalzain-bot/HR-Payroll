/**
 * E-invoicing readiness (Finance). Plain data and pure functions, so
 * every rule is tested without a screen.
 *
 * Money is whole fils in an integer (never a float): amounts are
 * safe integers and every sum is a sum of integers. Nothing here sends
 * anything anywhere: the module checks invoices the demo already holds
 * and writes a generic structured file the person keeps.
 */
export type Fils = number;

export const TAX_CODES = ["SR", "ZR", "EX", "OOS", "UND"] as const;
export type TaxCode = (typeof TAX_CODES)[number];

export interface Party {
  name: string;
  /** 15 digits when valid; "" when none is held. */
  trn: string;
}

export interface DocLine {
  description: string;
  /** Net of the line, in fils. */
  net: Fils;
  /** The tax shown on the document; null when it is not entered. */
  vat: Fils | null;
  taxCode: TaxCode;
}

/** Sales invoice (we issued it) or supplier bill (we received it). */
export type DocKind = "sales" | "supplier";

export interface Doc {
  id: string;
  kind: DocKind;
  number: string;
  issueDate: string;
  dueDate: string;
  seller: Party;
  buyer: Party;
  currency: "AED";
  lines: DocLine[];
  /** The total printed on the document, when it carries one. */
  statedTotal: Fils | null;
  /** The page of this invoice. */
  href: string;
}

export const CHECK_IDS = ["fields", "trn", "vat", "numbering", "dates"] as
  const;
export type CheckId = (typeof CHECK_IDS)[number];

/** One thing that failed. `n` is a line number (from 1) or 0. */
export interface Finding {
  check: CheckId;
  code: string;
  docId: string;
  n: number;
  /** For the VAT check: the stated and the expected tax, in fils. */
  stated?: Fils;
  expected?: Fils;
  /** For numbering: the number the finding speaks of. */
  other?: string;
}

export type ExportFormat = "json" | "xml" | "pdf";
export type ExportScope = "all" | "sales" | "supplier";

interface Base {
  seq: number;
  /** The person's employee id. */
  by: string;
  /** ISO: the demo's today. */
  on: string;
}

/** What an export or a verification wrote down. Never an amount. */
export type EinvEntry = Base & (
  | { kind: "export"; format: ExportFormat; scope: ExportScope;
    onlyPassing: boolean; invoices: number; file: string;
    /** SHA-256 of the exact bytes handed over; "" for a PDF. */
    checksum: string; bytes: number }
  | { kind: "verify"; file: string; matched: boolean;
    checksum: string });

type Drop<E> = E extends EinvEntry ? Omit<E, "seq"> : never;
export type EinvDraft = Drop<EinvEntry>;
type Bare<E> = E extends EinvEntry ? Omit<E, keyof Base> : never;
/** A step as a screen makes it: who and when are filled in. */
export type EinvStep = Bare<EinvEntry>;

export interface EinvSlice {
  einvoice: { log: EinvEntry[]; next: number };
}

export const EINV_INITIAL: EinvSlice["einvoice"] = { log: [], next: 1 };

export const HEX64 = /^[0-9a-f]{64}$/;

/** Why a log step may not be written, or null when it may. */
export function whyNotLog(e: EinvDraft): "bad-file" | "bad-checksum" |
  "bad-count" | null {
  if (!/^[A-Za-z0-9._-]{1,120}$/.test(e.file)) return "bad-file";
  if (e.kind === "verify") {
    return HEX64.test(e.checksum) ? null : "bad-checksum";
  }
  if (e.format === "pdf" ? e.checksum !== "" : !HEX64.test(e.checksum)) {
    return "bad-checksum";
  }
  return Number.isSafeInteger(e.invoices) && e.invoices >= 0 &&
    Number.isSafeInteger(e.bytes) && e.bytes >= 0 ? null : "bad-count";
}
