import { fivePercent, parseFils, showFils } from "./money";
import type { DocClass, FieldKey, ReadLine, Target } from "./types";

/**
 * Checks that never use the reader: they run on the values as they now
 * stand (read or corrected). A finding is a flag for a person; nothing
 * here rules on anything. The VAT check compares with 5 percent only.
 */
export interface Finding {
  id: string;
  /** Fields it concerns (shown with them). */
  keys: FieldKey[];
  text: string;
}

export interface MoneyInput {
  lines: readonly ReadLine[];
  subtotal: string;
  vat: string;
  total: string;
}

export interface MoneyChecks {
  linesMismatch: boolean;
  sumMismatch: boolean;
  vatNotFivePercent: boolean;
  linesSum: bigint | null;
}

/** 5 fils of rounding room on the VAT line. */
const VAT_ROOM = 5n;

export function checkMoney(m: MoneyInput): MoneyChecks {
  const sub = parseFils(m.subtotal);
  const vat = parseFils(m.vat);
  const tot = parseFils(m.total);
  const amounts = m.lines.map((l) => parseFils(l.amount));
  const linesSum = m.lines.length > 0 && amounts.every((a) => a !== null)
    ? amounts.reduce<bigint>((a, b) => a + (b ?? 0n), 0n) : null;
  const diff = (a: bigint, b: bigint): bigint => a > b ? a - b : b - a;
  return {
    linesSum,
    linesMismatch: linesSum !== null && sub !== null && linesSum !== sub,
    sumMismatch: sub !== null && vat !== null && tot !== null &&
      sub + vat !== tot,
    vatNotFivePercent: sub !== null && vat !== null &&
      diff(vat, fivePercent(sub)) > VAT_ROOM,
  };
}

export type Values = Partial<Record<FieldKey, string>>;

const need: Partial<Record<DocClass, FieldKey[]>> = {
  invoice: ["supplier", "number", "issueDate", "total"],
  receipt: ["supplier", "issueDate", "total"],
  quotation: ["supplier", "number", "total"],
  "fine-notice": ["noticeNumber", "offenceDate", "amount"],
  "identity-document": ["holder", "idExpires"],
};

const NAME: Record<FieldKey, string> = {
  supplier: "supplier", trn: "TRN", address: "address",
  number: "invoice number", issueDate: "date", dueDate: "due date",
  currency: "currency", subtotal: "subtotal", vat: "VAT", total: "total",
  iban: "IBAN", po: "PO reference", noticeNumber: "notice number",
  plate: "plate", place: "place", offenceDate: "date", amount: "amount",
  holder: "name", docType: "document type", idNumber: "number",
  idIssued: "date of issue", idExpires: "date of expiry",
};
export const fieldName = (k: FieldKey): string => NAME[k];

export function findings(docClass: DocClass, v: Values,
  lines: readonly ReadLine[]): Finding[] {
  const out: Finding[] = [];
  const m = checkMoney({ lines, subtotal: v.subtotal ?? "",
    vat: v.vat ?? "", total: v.total ?? "" });
  if (m.linesMismatch) {
    out.push({ id: "lines", keys: ["subtotal"], text: "The lines add up " +
      `to ${showFils(m.linesSum ?? 0n)}, but the subtotal says ` +
      `${v.subtotal}.` });
  }
  if (m.sumMismatch) {
    const t = (parseFils(v.subtotal ?? "") ?? 0n) +
      (parseFils(v.vat ?? "") ?? 0n);
    out.push({ id: "sum", keys: ["subtotal", "vat", "total"],
      text: `Subtotal plus VAT is ${showFils(t)}, but the total says ` +
        `${v.total}.` });
  }
  if (m.vatNotFivePercent) {
    out.push({ id: "vat5", keys: ["vat"], text: "The VAT line is not 5 " +
      "percent of the net amount. This is a check, not a ruling." });
  }
  if (v.trn !== undefined && v.trn !== "" && !/^\d{15}$/.test(v.trn)) {
    out.push({ id: "trn", keys: ["trn"], text: "A TRN has 15 digits; " +
      `this has ${v.trn.replace(/\D/g, "").length}.` });
  }
  if (v.iban !== undefined && v.iban !== "" &&
    !/^AE\d{21}$/.test(v.iban.replace(/\s/g, ""))) {
    out.push({ id: "iban", keys: ["iban"], text: "An AE IBAN has 23 " +
      "characters; this one does not match that shape." });
  }
  for (const k of need[docClass] ?? []) {
    if ((v[k] ?? "") === "") {
      out.push({ id: `missing-${k}`, keys: [k],
        text: `The ${NAME[k]} was not found. Enter it.` });
    }
  }
  return out;
}

/** The class a target expects, for the mismatch warning. */
const EXPECTS: Record<Target, DocClass[]> = {
  expense: ["receipt", "invoice"], payable: ["invoice"],
  "pro-quote": ["quotation", "invoice"], fine: ["fine-notice"],
  "it-cost": ["invoice", "quotation"],
  "employee-doc": ["identity-document"],
};

export function classMismatch(target: Target, docClass: DocClass)
  : string | null {
  if (docClass === "unknown") return null;
  return EXPECTS[target].includes(docClass) ? null : `This looks like ` +
    `${CLASS_WORD[docClass]}, which does not usually go to ` +
    `${TARGET_WORD[target]}. Check the target before you go on.`;
}

export const CLASS_WORD: Record<DocClass, string> = {
  invoice: "an invoice", quotation: "a quotation", receipt: "a receipt",
  "fine-notice": "a fine notice", "identity-document":
    "an identity document", unknown: "a document I could not name",
};

export const TARGET_WORD: Record<Target, string> = {
  expense: "an expense claim", payable: "a supplier invoice draft",
  "pro-quote": "a PRO quotation", fine: "a fine",
  "it-cost": "an IT request cost", "employee-doc": "an employee document",
};
