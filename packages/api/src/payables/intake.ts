import type { BillContent, BillLineWire } from "@payroll/contract";
import { DocumentReading } from "@payroll/contract";
import {
  amountOf,
  draftFromReading,
  EngineError,
  formatLedgerMoney,
  readInvoiceXml,
  type BillDraft,
} from "@payroll/engine";
import type { z } from "zod";
import { appendAudit } from "../audit/audit";
import { sha256Hex } from "../audit/canonical";
import { CodedError } from "../coded-error";
import type { CompanyKey } from "../crypto/keyring";
import type { Db } from "../db/db";
import type { Stamp } from "../ledger/grants";
import { assertGrant, type Principal } from "../ledger/principal";
import { createBill, NO_FACTS } from "./bills";
import { supplierByTrn, type SupplierRow } from "./suppliers";

type Reading = z.infer<typeof DocumentReading>;

const xmlAad = (companyId: string, id: string) =>
  `${companyId}:document_reads:xml_enc:${id}`;

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Text from a received file is data: control characters and bidi
 * overrides are dropped (the same set the contract refuses on input),
 * so a stored description cannot reorder or hide what a reviewer reads.
 */
const clean = (s: string): string => s.replace(
  /[\u0000-\u001f\u007f-\u009f‪-‮⁦-⁩]/g, " ").trim();

/** Reader text is untrusted: a date only when it is a calendar date. */
function dateOf(v: string | undefined): string | null {
  if (v === undefined || !ISO.test(v)) return null;
  const d = new Date(`${v}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v
    ? null : v;
}

const wireOf = (v: string | undefined): string | null => {
  const f = amountOf(v);
  return f === null ? null : formatLedgerMoney(f);
};

const val = (r: Reading, k: keyof Reading["fields"]): string | undefined =>
  r.fields[k]?.value;

/**
 * The coding last used for this supplier: the first line of its latest
 * booked or signed-off bill. A suggestion with its basis, never a
 * model's guess; the person confirms it on the review.
 */
async function lastCoding(tx: Db, p: Principal, supplierId: string)
  : Promise<{ line: Pick<BillLineWire, "accountCode">; basis: string } | null> {
  const [b] = await tx.query<{ number: string | null;
    lines: BillLineWire[] }>(
    `SELECT number, lines FROM bills WHERE company_id = $1
       AND entity_id = $2 AND supplier_id = $3
       AND status IN ('signed-off', 'booked') AND kind = 'bill'
     ORDER BY decided_at DESC, id LIMIT 1`,
    [p.companyId, p.entityId, supplierId]);
  const l = b?.lines[0];
  if (b === undefined || l === undefined || l.accountCode === null) {
    return null;
  }
  return { line: { accountCode: l.accountCode },
    basis: `Account last used for this supplier${b.number === null ? ""
      : `, bill ${b.number}`}` };
}

async function withCoding(tx: Db, p: Principal, c: BillContent)
  : Promise<BillContent> {
  const last = await lastCoding(tx, p, c.supplierId);
  if (last === null) return c;
  return { ...c, lines: c.lines.map((l) => ({ ...l, ...last.line })),
    facts: { ...c.facts, codingBasis: last.basis } };
}

async function insertRead(tx: Db, key: CompanyKey, p: Principal, s: Stamp,
  r: { source: "xml" | "text-layer" | "ocr" | "manual";
    readerId: string; readerKind: "demo" | "service" | "xml";
    fileId: string | null; sha256: string; fields: unknown;
    xml?: string; dictionaryVersion?: string }): Promise<string> {
  const id = s.newId();
  await tx.query(
    `INSERT INTO document_reads (id, company_id, entity_id, source,
       reader_id, reader_kind, file_id, sha256, fields, xml_enc,
       dictionary_version, created_by, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
    [id, p.companyId, p.entityId, r.source, r.readerId, r.readerKind,
      r.fileId, r.sha256, JSON.stringify(r.fields),
      r.xml === undefined ? null : key.encrypt(xmlAad(p.companyId, id),
        r.xml), r.dictionaryVersion ?? null, p.userId, s.at]);
  return id;
}

async function supplierFor(tx: Db, p: Principal, given: string | null |
  undefined, trn: string | undefined): Promise<SupplierRow> {
  if (given !== undefined && given !== null) {
    const [r] = await tx.query<{ id: string }>(
      `SELECT id FROM suppliers WHERE company_id = $1 AND entity_id = $2
         AND id = $3`, [p.companyId, p.entityId, given]);
    if (r === undefined) {
      throw new CodedError("SUPPLIER_NOT_FOUND", "No such supplier");
    }
    return (await tx.query<SupplierRow>(
      `SELECT id, entity_id, name, name_ar, kind, trn, country,
         licence_no, licence_authority, address, bank_kind, bank_enc,
         bank_version, active FROM suppliers WHERE company_id = $1
         AND id = $2`, [p.companyId, given]))[0]!;
  }
  const found = trn === undefined ? null : await supplierByTrn(tx,
    p.companyId, p.entityId, trn);
  if (found === null) {
    throw new CodedError("READING_SUPPLIER_UNKNOWN",
      "No supplier matches the TRN on the document; create the supplier");
  }
  return found;
}

/**
 * A reading from a document reader becomes a draft bill (spec 3.15).
 * The reading is untrusted: every value is parsed again, the file hash
 * comes from the files service when a file is named, and every doubt
 * stays a finding for the review. Nothing is submitted and nothing is
 * coded beyond the supplier's last coding, shown with its basis.
 */
export async function billFromReading(tx: Db, key: CompanyKey,
  p: Principal, s: Stamp, supplierId: string | null | undefined,
  rd: Reading): Promise<string> {
  assertGrant(p, "prepare");
  let sha = rd.sha256;
  const billId = s.newId();
  if (rd.fileId !== null) {
    // Claimed first, by its uploader only, once: nothing is inserted
    // for a file that is not the caller's or is already attached.
    const [f] = await tx.query<{ sha256: string }>(
      `UPDATE files SET attached_to = $3 WHERE company_id = $1
         AND id = $2 AND attached_to IS NULL AND uploaded_by = $4
       RETURNING sha256`,
      [p.companyId, rd.fileId, `bill:${billId}`, p.userId]);
    if (f === undefined) {
      throw new CodedError("READING_REFUSED",
        "The file is missing, not yours, or already attached");
    }
    if (f.sha256 !== rd.sha256) {
      throw new CodedError("READING_REFUSED",
        "The file hash does not match the file");
    }
    sha = f.sha256;
  }
  const sup = await supplierFor(tx, p, supplierId, val(rd, "trn"));
  const lines: BillLineWire[] = rd.lines.map((l) => ({
    description: l.description, quantity: /^[0-9]{1,12}(\.[0-9]{1,6})?$/
      .test(l.quantity ?? "") ? l.quantity : null,
    unitPrice: wireOf(l.unitPrice ?? undefined),
    net: wireOf(l.net) ?? "0.00", vat: wireOf(l.vat ?? undefined) ??
      "0.00", accountCode: null, taxCode: "UND",
    treatment: "undetermined" }));
  const currency = /^[A-Z]{3}$/.test(val(rd, "currency") ?? "")
    ? val(rd, "currency")! : "AED";
  const unread: string[] = [];
  for (const k of ["subtotal", "vat", "total"] as const) {
    if (val(rd, k) !== undefined && wireOf(val(rd, k)) === null) {
      unread.push(`stated.${k}`);
    }
  }
  rd.lines.forEach((l, i) => {
    for (const [n, v] of [["net", l.net], ["vat", l.vat],
      ["unitPrice", l.unitPrice]] as const) {
      if (v !== null && v !== "" && wireOf(v) === null) {
        unread.push(`lines[${i}].${n}`);
      }
    }
  });
  const content: BillContent = { supplierId: sup.id, kind: "bill",
    number: val(rd, "number")?.slice(0, 80) || null,
    issueDate: dateOf(val(rd, "issueDate")), supplyDate: null,
    dueDate: dateOf(val(rd, "dueDate")), currency, exchangeRate: null,
    lines, stated: { net: wireOf(val(rd, "subtotal")) ?? "0.00",
      vat: wireOf(val(rd, "vat")) ?? "0.00",
      gross: wireOf(val(rd, "total")) ?? "0.00" },
    facts: { ...NO_FACTS, ...(unread.length > 0 ? { unread } : {}) },
    poReference: val(rd, "po")?.slice(0, 80) || null,
    precedingBillId: null };
  const sources = Object.values(rd.fields).map((f) => f!.source);
  const source = sources.includes("ocr") ? "ocr"
    : sources.includes("manual") ? "manual" : "text-layer";
  const readId = await insertRead(tx, key, p, s, { source,
    readerId: rd.readerId, readerKind: rd.readerKind, fileId: rd.fileId,
    sha256: sha, fields: { fields: rd.fields, lines: rd.lines } });
  const id = await createBill(tx, p, s, await withCoding(tx, p, content),
    { source: "reading", readId, fileId: rd.fileId, fileSha256: sha,
      id: billId });
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "payables.document-read",
    entityType: "bill", entityId: id,
    data: { readSource: source, fileSha256: sha } });
  return id;
}

/**
 * A received electronic invoice becomes a draft bill. The XML is kept
 * as it came (sealed, write-once, with its SHA-256); the reading is
 * `unvalidated` and every field is a transcription at confidence 1.
 */
export async function billFromXml(tx: Db, key: CompanyKey, p: Principal,
  s: Stamp, supplierId: string | null | undefined, xml: string)
  : Promise<string> {
  assertGrant(p, "prepare");
  let reading;
  try {
    reading = readInvoiceXml(xml);
  } catch (e) {
    if (e instanceof EngineError) {
      throw new CodedError("XML_REFUSED", "The XML cannot be read",
        { reason: e.code });
    }
    throw e;
  }
  const d: BillDraft = draftFromReading(reading);
  const sup = await supplierFor(tx, p, supplierId, d.supplier.trn ??
    undefined);
  const sha = sha256Hex(xml);
  const money = (f: bigint) => formatLedgerMoney(f as never);
  const content: BillContent = { supplierId: sup.id, kind: d.kind,
    number: d.number === null ? null : clean(d.number).slice(0, 80) || null,
    issueDate: dateOf(d.issueDate ?? undefined),
    supplyDate: dateOf(d.supplyDate ?? undefined),
    dueDate: dateOf(d.dueDate ?? undefined), currency: /^[A-Z]{3}$/
      .test(d.currency) ? d.currency : "AED", exchangeRate: null,
    lines: d.lines.map((l) => ({
      description: clean(l.description).slice(0, 300),
      quantity: l.quantity !== null && /^[0-9]{1,12}(\.[0-9]{1,6})?$/
        .test(l.quantity) ? l.quantity : null,
      unitPrice: l.unitPrice === null ? null : money(l.unitPrice),
      net: money(l.net), vat: money(l.vat), accountCode: null,
      taxCode: "UND", treatment: "undetermined" as const })),
    stated: { net: money(d.stated.net), vat: money(d.stated.vat),
      gross: money(d.stated.gross) },
    facts: { ...NO_FACTS, eInvoiceKept: true,
      ...(d.unreadFields !== undefined && d.unreadFields.length > 0
        ? { unread: [...d.unreadFields] } : {}) }, poReference: null,
    precedingBillId: null };
  const readId = await insertRead(tx, key, p, s, { source: "xml",
    readerId: "xml-ubl-like", readerKind: "xml", fileId: null, sha256: sha,
    fields: { dictionaryVersion: reading.dictionaryVersion,
      status: reading.status, head: reading.head,
      supplier: reading.supplier, totals: reading.totals,
      absent: reading.absent },
    xml, dictionaryVersion: reading.dictionaryVersion });
  const id = await createBill(tx, p, s, await withCoding(tx, p, content),
    { source: "xml", readId, fileId: null, fileSha256: sha });
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "payables.document-read",
    entityType: "bill", entityId: id,
    data: { readSource: "xml", fileSha256: sha } });
  return id;
}
