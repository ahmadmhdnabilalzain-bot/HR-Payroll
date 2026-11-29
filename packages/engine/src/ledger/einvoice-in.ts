import { EngineError } from "../errors";
import { flag, type Unverified } from "../vat/unverified";
import type { BillDraft, BillLine } from "./bill";
import { UBL_LIKE_PATHS, type InvoicePaths } from "./einvoice-paths";
import { ledgerFils, type LedgerFils } from "./money";
import { child, childrenNamed, parseXmlStrict, type XmlNode }
  from "./xml-strict";

/**
 * Inbound electronic invoice, conservative ingestion (spec 3.16, slice
 * B2), pure. A received XML is transcribed into fields by the paths of
 * a data map; every transcribed field has confidence 1 and source
 * `xml`, which means only that it was copied from the file, not that
 * the file is right. The document stays `unvalidated`: the field list
 * of the data dictionary was not found, so nothing is checked against
 * it, and the reading says so in `unverified`.
 */
export interface XmlField {
  name: string;
  value: string;
  confidence: 1;
  source: "xml";
  /** Element path inside the file, for the reviewer. */
  path: string;
}

export interface XmlLineReading {
  fields: XmlField[];
}

export interface InvoiceXmlReading {
  status: "unvalidated";
  dictionaryVersion: string;
  unverified: readonly Unverified[];
  kind: "bill" | "credit-note";
  head: XmlField[];
  supplier: XmlField[];
  buyer: XmlField[];
  totals: XmlField[];
  lines: XmlLineReading[];
  /** Names a path of the map did not find (a blank is not guessed). */
  absent: string[];
}

function pick(node: XmlNode, path: readonly string[]): string | null {
  const n = child(node, ...path);
  if (n === null) return null;
  const t = n.text.trim();
  return t === "" ? null : t;
}

function collect(node: XmlNode, map: Readonly<Record<string,
  readonly string[]>>, prefix: string, absent: string[],
skip: readonly string[] = []): XmlField[] {
  const out: XmlField[] = [];
  for (const [name, path] of Object.entries(map)) {
    if (skip.includes(name)) continue;
    const v = pick(node, path);
    if (v === null) absent.push(`${prefix}${name}`);
    else out.push({ name, value: v, confidence: 1, source: "xml",
      path: path.join("/") });
  }
  return out;
}

/** Reads one received invoice or credit note. Throws on refusal. */
export function readInvoiceXml(xml: string,
  paths: InvoicePaths = UBL_LIKE_PATHS): InvoiceXmlReading {
  const root = parseXmlStrict(xml);
  const kind = root.name === paths.roots.bill ? "bill"
    : root.name === paths.roots.creditNote ? "credit-note" : null;
  if (kind === null) {
    throw new EngineError("XML_NOT_AN_INVOICE",
      "The root element is not an invoice or a credit note");
  }
  const absent: string[] = [];
  const lineName = kind === "bill" ? paths.lineElement.bill
    : paths.lineElement.creditNote;
  const lines = childrenNamed(root, lineName).map((l, i) => {
    const fields = collect(l, paths.line, `lines[${i}].`, absent,
      ["quantityCredit"]);
    if (!fields.some((f) => f.name === "quantity")) {
      const q = pick(l, paths.line.quantityCredit ?? []);
      if (q !== null) {
        fields.push({ name: "quantity", value: q, confidence: 1,
          source: "xml", path: (paths.line.quantityCredit ?? []).join("/") });
        absent.splice(absent.indexOf(`lines[${i}].quantity`), 1);
      }
    }
    return { fields };
  });
  return { status: "unvalidated", dictionaryVersion:
    paths.dictionaryVersion,
  unverified: [flag("EINVOICE_FIELD_LIST_NOT_APPLIED")], kind,
  head: collect(root, paths.head, "", absent),
  supplier: collect(root, paths.supplier, "supplier.", absent),
  buyer: collect(root, paths.buyer, "buyer.", absent),
  totals: collect(root, paths.totals, "totals.", absent), lines, absent };
}

const AMOUNT = /^(\d{1,16})(?:\.(\d{1,2}))?$/;

/** "123.4" to fils; null when it is not a plain amount of two places. */
export function amountOf(text: string | undefined): LedgerFils | null {
  if (text === undefined) return null;
  const m = AMOUNT.exec(text.trim());
  if (m === null) return null;
  return ledgerFils(BigInt(m[1]!) * 100n + BigInt((m[2] ?? "")
    .padEnd(2, "0")));
}

const val = (f: readonly XmlField[], name: string): string | undefined =>
  f.find((x) => x.name === name)?.value;

/**
 * A draft bill from a reading. No tax treatment is inferred: every line
 * carries `UND` and no account, so the draft cannot post until a person
 * codes it. A document-level VAT figure is not shared out to lines;
 * only a line's own VAT is used, and a difference then shows as a
 * finding for the reviewer.
 */
export function draftFromReading(r: InvoiceXmlReading): BillDraft {
  const lines: BillLine[] = r.lines.map((l) => ({
    description: val(l.fields, "description") ?? "",
    quantity: val(l.fields, "quantity") ?? null,
    unitPrice: amountOf(val(l.fields, "unitPrice")),
    net: amountOf(val(l.fields, "net")) ?? ledgerFils(0n),
    vat: amountOf(val(l.fields, "vat")) ?? ledgerFils(0n),
    accountCode: null, taxCode: "UND", treatment: "undetermined" }));
  const zero = ledgerFils(0n);
  const unread: string[] = [];
  const amt = (f: readonly XmlField[], n: string, path: string) => {
    const v = val(f, n);
    const a = amountOf(v);
    if (v !== undefined && a === null) unread.push(path);
    return a;
  };
  r.lines.forEach((l, i) => {
    for (const n of ["net", "vat", "unitPrice"]) {
      amt(l.fields, n, `lines[${i}].${n}`);
    }
  });
  for (const n of ["net", "vat", "gross"]) amt(r.totals, n, `stated.${n}`);
  return { kind: r.kind, unreadFields: unread,
    supplier: { name: val(r.supplier, "name") ?? null,
      address: val(r.supplier, "address") ?? null,
      trn: val(r.supplier, "trn") ?? null },
    number: val(r.head, "number") ?? null,
    issueDate: val(r.head, "issueDate") ?? null,
    supplyDate: val(r.head, "supplyDate") ?? null,
    dueDate: val(r.head, "dueDate") ?? null,
    currency: val(r.head, "currency") ?? "AED", exchangeRate: null, lines,
    stated: { net: amountOf(val(r.totals, "net")) ?? zero,
      vat: amountOf(val(r.totals, "vat")) ?? zero,
      gross: amountOf(val(r.totals, "gross")) ?? zero } };
}
