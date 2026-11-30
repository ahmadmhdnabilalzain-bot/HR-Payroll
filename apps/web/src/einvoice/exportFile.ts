import { sha256Bytes } from "@payroll/tenant";
import type { Checked } from "./checks";
import { CHECK_IDS, type Doc, type ExportScope, type Finding } from "./model";

/**
 * The generic structured export of the checked invoices, in JSON and
 * XML. The schema is this product's own and neutral: it is NOT the format
 * of any authority, service provider or software, and a file in it is
 * not an e-invoice. No accredited service provider is appointed or
 * connected, and nothing is sent to or accepted by any authority.
 *
 * Deterministic: the same invoices and the same day give the same
 * bytes. Order is fixed (kind, issue date, number, id), keys are in a
 * fixed order, there is no clock and no random part, lines end in LF.
 * Money is whole fils as an integer (`netFils`), never a decimal.
 */
export const SCHEMA = "mubinflow.invoice-export";
export const SCHEMA_VERSION = "1.0";
export const XML_NS = "urn:mubinflow:invoice-export:1";

/** What the file says about itself, in one line. */
export const NOTICE = "Generic structured export of checked invoices. " +
  "Not an authority format. No service provider is appointed or " +
  "connected; nothing was sent to or accepted by any authority.";

export interface ExportOptions {
  scope: ExportScope;
  onlyPassing: boolean;
  asOf: string;
}

/** The fields of the file, for the page and the documentation. */
export const SCHEMA_FIELDS: readonly (readonly [string, string])[] = [
  ["schema, schemaVersion", "Fixed: mubinflow.invoice-export and 1.0."],
  ["asOf", "The day the checks ran (the demo date)."],
  ["notice", "The plain statement above."],
  ["invoices[].id, kind", "Our id; sales or supplier."],
  ["invoices[].number, issueDate, dueDate", "As held; dates are ISO."],
  ["invoices[].currency", "AED."],
  ["invoices[].seller, buyer", "name and trn (15 digits or empty)."],
  ["invoices[].lines[]", "n, description, taxCode, netFils, vatFils."],
  ["invoices[].totals", "netFils, vatFils, grossFils (sums of lines)."],
  ["invoices[].checks[]", "id, passed, findings (codes, not words)."],
];

const kindRank = (d: Doc): number => d.kind === "sales" ? 0 : 1;

/** The invoices in the export, in the fixed order. */
export function selectDocs(c: Checked, o: ExportOptions): Doc[] {
  const bad = new Set(c.findings.map((x) => x.docId));
  return c.docs
    .filter((d) => o.scope === "all" || d.kind === o.scope)
    .filter((d) => !o.onlyPassing || !bad.has(d.id))
    .sort((a, b) => kindRank(a) - kindRank(b) ||
      a.issueDate.localeCompare(b.issueDate) ||
      a.number.localeCompare(b.number) || a.id.localeCompare(b.id));
}

interface Row {
  doc: Doc;
  net: number;
  vat: number;
  checks: { id: string; passed: boolean; findings: string[] }[];
}

const sum = (ns: readonly (number | null)[]): number =>
  ns.reduce<number>((a, n) => a + (n ?? 0), 0);

function rowsOf(c: Checked, docs: readonly Doc[]): Row[] {
  const by = new Map<string, Finding[]>();
  for (const x of c.findings) by.set(x.docId, [...(by.get(x.docId) ?? []), x]);
  return docs.map((doc) => ({ doc, net: sum(doc.lines.map((l) => l.net)),
    vat: sum(doc.lines.map((l) => l.vat)),
    checks: CHECK_IDS.map((id) => {
      const codes = (by.get(doc.id) ?? []).filter((x) => x.check === id)
        .map((x) => (x.n > 0 && x.code !== "DUPLICATE_NUMBER"
          && x.code !== "NUMBER_GAP" ? `${x.code}@${x.n}` : x.code));
      return { id, passed: codes.length === 0, findings: codes };
    }) }));
}

/** The JSON file's text. */
export function toJson(c: Checked, o: ExportOptions): string {
  const docs = selectDocs(c, o);
  const body = { schema: SCHEMA, schemaVersion: SCHEMA_VERSION,
    asOf: o.asOf, notice: NOTICE, scope: o.scope,
    onlyPassing: o.onlyPassing,
    invoices: rowsOf(c, docs).map((r) => ({ id: r.doc.id,
      kind: r.doc.kind, number: r.doc.number, issueDate: r.doc.issueDate,
      dueDate: r.doc.dueDate, currency: r.doc.currency,
      seller: { name: r.doc.seller.name, trn: r.doc.seller.trn },
      buyer: { name: r.doc.buyer.name, trn: r.doc.buyer.trn },
      lines: r.doc.lines.map((l, i) => ({ n: i + 1,
        description: l.description, taxCode: l.taxCode, netFils: l.net,
        vatFils: l.vat })),
      totals: { netFils: r.net, vatFils: r.vat, grossFils: r.net + r.vat },
      checks: r.checks })) };
  return `${JSON.stringify(body, null, 2)}\n`;
}

/** Text safe inside XML: the five characters, and no control chars. */
export function esc(t: string): string {
  return t.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

/** The XML file's text. */
export function toXml(c: Checked, o: ExportOptions): string {
  const docs = selectDocs(c, o);
  const out: string[] = ['<?xml version="1.0" encoding="UTF-8"?>',
    `<InvoiceExport xmlns="${XML_NS}" schema="${SCHEMA}" ` +
    `version="${SCHEMA_VERSION}" asOf="${esc(o.asOf)}" ` +
    `scope="${o.scope}" onlyPassing="${o.onlyPassing}">`,
    `  <Notice>${esc(NOTICE)}</Notice>`];
  for (const r of rowsOf(c, docs)) {
    const d = r.doc;
    out.push(`  <Invoice id="${esc(d.id)}" kind="${d.kind}">`,
      `    <Number>${esc(d.number)}</Number>`,
      `    <IssueDate>${esc(d.issueDate)}</IssueDate>`,
      `    <DueDate>${esc(d.dueDate)}</DueDate>`,
      `    <Currency>${d.currency}</Currency>`,
      `    <Seller trn="${esc(d.seller.trn)}">${esc(d.seller.name)}</Seller>`,
      `    <Buyer trn="${esc(d.buyer.trn)}">${esc(d.buyer.name)}</Buyer>`,
      "    <Lines>");
    d.lines.forEach((l, i) => {
      out.push(`      <Line n="${i + 1}" taxCode="${l.taxCode}" ` +
        `netFils="${l.net}" vatFils="${l.vat === null ? "" : l.vat}">` +
        `${esc(l.description)}</Line>`);
    });
    out.push("    </Lines>",
      `    <Totals netFils="${r.net}" vatFils="${r.vat}" ` +
      `grossFils="${r.net + r.vat}"/>`, "    <Checks>");
    for (const k of r.checks) {
      out.push(`      <Check id="${k.id}" passed="${k.passed}">` +
        `${k.findings.map((x) => `<Finding>${esc(x)}</Finding>`).join("")}` +
        "</Check>");
    }
    out.push("    </Checks>", "  </Invoice>");
  }
  out.push("</InvoiceExport>");
  return `${out.join("\n")}\n`;
}

export const bytesOf = (text: string): Uint8Array =>
  new TextEncoder().encode(text);

/** SHA-256 of the exact bytes handed over, as 64 lowercase hex digits. */
export const checksumOf = (bytes: Uint8Array): string => sha256Bytes(bytes);

export interface Made {
  name: string;
  type: string;
  text: string;
  bytes: Uint8Array;
  checksum: string;
  count: number;
}

export function makeFile(c: Checked, format: "json" | "xml",
  o: ExportOptions): Made {
  const text = format === "json" ? toJson(c, o) : toXml(c, o);
  const bytes = bytesOf(text);
  const name = `invoice-export-${o.scope}${o.onlyPassing ? "-passing" : ""}` +
    `-${o.asOf}.${format}`;
  return { name, type: format === "json" ? "application/json"
    : "application/xml", text, bytes, checksum: checksumOf(bytes),
  count: selectDocs(c, o).length };
}

/** Does a file's checksum equal the one written down? Case and
 * spaces in the written one do not matter. */
export function verifies(bytes: Uint8Array, written: string): boolean {
  const w = written.replace(/\s+/g, "").toLowerCase();
  return /^[0-9a-f]{64}$/.test(w) && checksumOf(bytes) === w;
}
