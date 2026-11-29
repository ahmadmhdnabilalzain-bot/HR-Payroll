import {
  BILL_STATUS_WORDS,
  type BillContent,
  type BillFacts,
  type BillLineWire,
  type BillStatus,
} from "@payroll/contract";
import {
  billEvent,
  checkBill,
  findDuplicates,
  flag,
  ledgerFils,
  submittable,
  threeWayMatch,
  type BillDraft,
  type BillKey,
  type BillLine,
} from "@payroll/engine";
import type { z } from "zod";
import { appendAudit } from "../audit/audit";
import { canonicalJson, sha256Hex } from "../audit/canonical";
import { CodedError } from "../coded-error";
import type { CompanyKey } from "../crypto/keyring";
import type { Db } from "../db/db";
import { logAction } from "../ledger/actions";
import type { Stamp } from "../ledger/grants";
import { payloadOf, writePostingEvent } from "../ledger/outbox";
import { assertGrant, type Principal } from "../ledger/principal";
import { fromWire, wire } from "./support";
import { latestVerifications, loadSupplier } from "./suppliers";
import type { BillView } from "@payroll/contract";

export type BillViewOut = z.infer<typeof BillView>;

const SUBJECT = "bill";

export interface BillRow {
  id: string;
  entity_id: string;
  supplier_id: string;
  kind: "bill" | "credit-note";
  status: BillStatus;
  source: "manual" | "reading" | "xml";
  number: string | null;
  issue_date: string | null;
  supply_date: string | null;
  due_date: string | null;
  currency: string;
  exchange_rate: string | null;
  net_total: bigint;
  vat_total: bigint;
  gross_total: bigint;
  facts: BillFacts;
  lines: BillLineWire[];
  po_reference: string | null;
  file_id: string | null;
  file_sha256: string | null;
  read_id: string | null;
  preceding_bill_id: string | null;
  content_hash: string | null;
  dup_override_reason: string | null;
  created_by: string;
  created_at: string;
  submitted_by: string | null;
}

const COLS = `id, entity_id, supplier_id, kind, status, source, number,
  issue_date, supply_date, due_date, currency, exchange_rate, net_total,
  vat_total, gross_total, facts, lines, po_reference, file_id,
  file_sha256, read_id, preceding_bill_id, content_hash,
  dup_override_reason, created_by, created_at, submitted_by`;

export async function loadBill(tx: Db, companyId: string, id: string,
  lock = false): Promise<BillRow> {
  const [r] = await tx.query<BillRow>(
    `SELECT ${COLS} FROM bills WHERE company_id = $1 AND id = $2
     ${lock ? "FOR UPDATE" : ""}`, [companyId, id]);
  if (r === undefined) {
    throw new CodedError("BILL_NOT_FOUND", "No such bill");
  }
  return r;
}

export const NO_FACTS: BillFacts = { taxInvoiceHeld: null,
  paymentMethod: null, eInvoiceKept: null };

/** The content a sign-off binds to (everything a person could change). */
export function contentHashOf(r: Pick<BillRow, "supplier_id" | "kind" |
  "number" | "issue_date" | "supply_date" | "due_date" | "currency" |
  "exchange_rate" | "lines" | "net_total" | "vat_total" | "gross_total" |
  "facts" | "po_reference" | "preceding_bill_id" | "file_sha256">): string {
  return sha256Hex(canonicalJson({ supplier: r.supplier_id, kind: r.kind,
    number: r.number, issue: r.issue_date, supply: r.supply_date,
    due: r.due_date, currency: r.currency, rate: r.exchange_rate,
    lines: r.lines, net: r.net_total, vat: r.vat_total,
    gross: r.gross_total, facts: r.facts, po: r.po_reference,
    preceding: r.preceding_bill_id, file: r.file_sha256 }));
}

const lineOf = (l: BillLineWire): BillLine => ({
  description: l.description, quantity: l.quantity,
  unitPrice: l.unitPrice === null ? null : ledgerFils(fromWire(l.unitPrice)),
  net: ledgerFils(fromWire(l.net)), vat: ledgerFils(fromWire(l.vat)),
  accountCode: l.accountCode, taxCode: l.taxCode, treatment: l.treatment });

/** The pure draft the engine checks, from a stored bill. */
export function toDraft(r: BillRow, s: { name: string; address: string |
  null; trn: string | null }): BillDraft {
  return { kind: r.kind, supplier: { name: s.name, address: s.address,
    trn: s.trn }, number: r.number, issueDate: r.issue_date,
  supplyDate: r.supply_date, dueDate: r.due_date, currency: r.currency,
  exchangeRate: r.exchange_rate, lines: r.lines.map(lineOf),
  unreadFields: r.facts.unread ?? [],
  stated: { net: ledgerFils(r.net_total), vat: ledgerFils(r.vat_total),
    gross: ledgerFils(r.gross_total) } };
}

/** The code table says `zero`, a bill line says `zero-rated`. */
function treatmentMatches(code: string, line: string): boolean {
  return (code === "zero" ? "zero-rated" : code) === line;
}

/** What a save needs to be true before it is stored. */
async function validate(tx: Db, p: Principal, c: BillContent)
  : Promise<void> {
  const sup = await loadSupplier(tx, p.companyId, c.supplierId);
  if (sup.entity_id !== p.entityId) {
    throw new CodedError("SUPPLIER_NOT_FOUND", "No such supplier");
  }
  const codes = [...new Set(c.lines.map((l) => l.taxCode))];
  if (codes.length > 0) {
    const have = await tx.query<{ code: string; active: boolean;
      direction: string; treatment: string }>(
      `SELECT code, active, direction, treatment FROM tax_codes
       WHERE company_id = $1 AND code = ANY($2::text[])`,
      [p.companyId, `{${codes.join(",")}}`]);
    if (have.length !== codes.length) {
      throw new CodedError("TAX_CODE_UNKNOWN",
        "A line names a tax code the company does not have");
    }
    // A code must be open, usable on a purchase, and say what the line
    // says: a zero-rated code on a standard line is a mismatch.
    const byCode = new Map(have.map((h) => [h.code, h]));
    for (const l of c.lines) {
      const h = byCode.get(l.taxCode)!;
      if (!h.active || h.direction === "output" ||
        !treatmentMatches(h.treatment, l.treatment)) {
        throw new CodedError("TAX_CODE_MISMATCH",
          "A line's tax code does not fit its treatment or a purchase");
      }
    }
  }
  const accounts = [...new Set(c.lines.flatMap((l) =>
    l.accountCode === null ? [] : [l.accountCode]))];
  if (accounts.length > 0) {
    const have = await tx.query<{ code: string; class: string;
      active: boolean }>(
      `SELECT code, class, active FROM ledger_accounts
       WHERE company_id = $1 AND entity_id = $2
         AND code = ANY($3::text[])`,
      [p.companyId, p.entityId, `{${accounts.join(",")}}`]);
    if (have.length !== accounts.length || have.some((a) => !a.active)) {
      throw new CodedError("ACCOUNT_NOT_OPEN",
        "A line is coded to an account that is not open");
    }
    if (have.some((a) => a.class === "pay-confidential")) {
      throw new CodedError("BILL_ON_PAY_ACCOUNT",
        "A supplier bill cannot be coded to a pay account");
    }
  }
  if (c.precedingBillId !== null) {
    const [b] = await tx.query<{ supplier_id: string; kind: string }>(
      `SELECT supplier_id, kind FROM bills WHERE company_id = $1
         AND entity_id = $2 AND id = $3`,
      [p.companyId, p.entityId, c.precedingBillId]);
    if (b === undefined || b.supplier_id !== c.supplierId ||
      b.kind !== "bill" || c.kind !== "credit-note") {
      throw new CodedError("PRECEDING_BILL_INVALID",
        "A credit note refers to an earlier bill of the same supplier");
    }
  }
}

export interface BillSource {
  source: "manual" | "reading" | "xml";
  readId: string | null;
  fileId: string | null;
  fileSha256: string | null;
  /** A pre-allocated id (a claimed file names it). */
  id?: string;
}

const sums = (c: BillContent) => ({ net: fromWire(c.stated.net),
  vat: fromWire(c.stated.vat), gross: fromWire(c.stated.gross) });

/** A new draft. The maker is logged, so the maker never approves. */
export async function createBill(tx: Db, p: Principal, s: Stamp,
  c: BillContent, src: BillSource): Promise<string> {
  assertGrant(p, "prepare");
  await validate(tx, p, c);
  const id = src.id ?? s.newId();
  const t = sums(c);
  await tx.query(
    `INSERT INTO bills (id, company_id, entity_id, supplier_id, kind,
       source, number, issue_date, supply_date, due_date, currency,
       exchange_rate, net_total, vat_total, gross_total, facts, lines,
       po_reference, file_id, file_sha256, read_id, preceding_bill_id,
       created_by, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,
       $15, $16, $17, $18, $19, $20, $21, $22, $23, $24)`,
    [id, p.companyId, p.entityId, c.supplierId, c.kind, src.source,
      c.number, c.issueDate, c.supplyDate, c.dueDate, c.currency,
      c.exchangeRate, t.net, t.vat, t.gross, JSON.stringify(c.facts),
      JSON.stringify(c.lines), c.poReference, src.fileId, src.fileSha256,
      src.readId, c.precedingBillId, p.userId, s.at]);
  const row = await loadBill(tx, p.companyId, id);
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: id, action: "prepare",
    userId: p.userId, contentHash: contentHashOf(row), at: s.at,
    newId: s.newId });
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "payables.bill-drafted",
    entityType: "bill", entityId: id,
    data: { billKind: c.kind, readSource: src.source,
      ...(src.fileSha256 === null ? {} : { fileSha256: src.fileSha256 }) } });
  return id;
}

/** An edit of a draft (a returned bill is a draft again). */
export async function updateBill(tx: Db, p: Principal, s: Stamp, id: string,
  c: Omit<BillContent, "kind">): Promise<void> {
  assertGrant(p, "prepare");
  const row = await loadBill(tx, p.companyId, id, true);
  if (row.entity_id !== p.entityId) {
    throw new CodedError("BILL_NOT_FOUND", "No such bill");
  }
  if (row.status !== "draft") {
    throw new CodedError("BILL_NOT_DRAFT", "Only a draft can be edited");
  }
  const full = { ...c, kind: row.kind };
  await validate(tx, p, full);
  const t = sums(full);
  await tx.query(
    `UPDATE bills SET supplier_id = $3, number = $4, issue_date = $5,
       supply_date = $6, due_date = $7, currency = $8, exchange_rate = $9,
       net_total = $10, vat_total = $11, gross_total = $12, facts = $13,
       lines = $14, po_reference = $15, preceding_bill_id = $16
     WHERE company_id = $1 AND id = $2`,
    [p.companyId, id, c.supplierId, c.number, c.issueDate, c.supplyDate,
      c.dueDate, c.currency, c.exchangeRate, t.net, t.vat, t.gross,
      JSON.stringify(c.facts), JSON.stringify(c.lines), c.poReference,
      c.precedingBillId]);
  const after = await loadBill(tx, p.companyId, id);
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: id, action: "prepare",
    userId: p.userId, contentHash: contentHashOf(after), at: s.at,
    newId: s.newId });
}

async function keysOfEntity(tx: Db, p: Principal, skip: string,
  kind: string)
  : Promise<BillKey[]> {
  const rows = await tx.query<{ id: string; supplier_id: string;
    number: string | null; gross_total: bigint; issue_date: string | null;
    file_sha256: string | null; status: string }>(
    `SELECT id, supplier_id, number, gross_total, issue_date, file_sha256,
       status FROM bills WHERE company_id = $1 AND entity_id = $2
       AND id <> $3 AND status <> 'declined' AND kind = $4`,
    [p.companyId, p.entityId, skip, kind]);
  return rows.map((r) => ({ id: r.id, supplierId: r.supplier_id,
    number: r.number, total: r.gross_total, issueDate: r.issue_date,
    fileSha256: r.file_sha256, committed: r.status !== "draft" }));
}

export const keyOf = (r: BillRow): BillKey => ({ id: r.id,
  supplierId: r.supplier_id, number: r.number, total: r.gross_total,
  issueDate: r.issue_date, fileSha256: r.file_sha256 });

/**
 * Submit: the maker step. The checks that never use a reader run
 * again, a duplicate needs a reason, and the content is frozen with its
 * hash. Nothing is booked: the spine decides, then the posting run.
 */
export async function submitBill(tx: Db, p: Principal, s: Stamp, id: string,
  override: string | null): Promise<void> {
  assertGrant(p, "prepare");
  const row = await loadBill(tx, p.companyId, id, true);
  if (row.entity_id !== p.entityId) {
    throw new CodedError("BILL_NOT_FOUND", "No such bill");
  }
  if (row.status !== "draft") {
    throw new CodedError("BILL_NOT_DRAFT", "Only a draft can be submitted");
  }
  if (row.currency !== "AED") {
    throw new CodedError("BILL_CURRENCY_NOT_BUILT",
      "Only bills in AED can be submitted in this version");
  }
  if (row.lines.length === 0 || row.lines.some((l) =>
    l.accountCode === null)) {
    throw new CodedError("BILL_UNCODED",
      "Every line needs an account before it is submitted");
  }
  const sup = await loadSupplier(tx, p.companyId, row.supplier_id);
  const reasoned = override !== null && override.trim().length >= 3;
  const check = checkBill(toDraft(row, { name: sup.name, address:
    sup.address, trn: sup.trn }), { reason: reasoned });
  if (!submittable(check)) {
    throw new CodedError("BILL_HAS_ERRORS", "The bill has errors to fix",
      { codes: [...new Set(check.findings.filter((f) =>
        f.severity === "error").map((f) => f.code))].join(",") });
  }
  const dups = findDuplicates(keyOf(row),
    await keysOfEntity(tx, p, id, row.kind));
  if (dups.length > 0 && (override === null || override.trim() === "")) {
    throw new CodedError("DUPLICATE_NEEDS_REASON",
      "This looks like a bill already on file; give a reason to go on",
      { kinds: dups.map((d) => d.kind).join(",") });
  }
  const hash = contentHashOf(row);
  await tx.query(
    `UPDATE bills SET status = 'submitted', content_hash = $3,
       submitted_by = $4, submitted_at = $5, dup_override_reason = $6
     WHERE company_id = $1 AND id = $2`,
    [p.companyId, id, hash, p.userId, s.at,
      dups.length > 0 || check.findings.some((f) =>
        f.code === "VAT_OFF_RATE") ? override : null]);
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: id, action: "prepare",
    userId: p.userId, contentHash: hash, at: s.at, newId: s.newId });
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "payables.bill-submitted",
    entityType: "bill", entityId: id,
    data: { billKind: row.kind, findingCount: check.findings.length,
      ...(row.file_sha256 === null ? {} : { fileSha256: row.file_sha256 }) } });
}

/**
 * The spine's decision on a submitted bill. Signed off: the sign-off
 * is logged against the content hash and the posting event is written
 * in this same transaction (the posting run books it). Declined: the
 * bill stays as it was, closed. Returned: it is a draft again.
 */
export async function decideBill(tx: Db, key: CompanyKey, p: Principal,
  s: Stamp, id: string, outcome: "approved" | "rejected" | "returned")
  : Promise<void> {
  const row = await loadBill(tx, p.companyId, id, true);
  if (row.status !== "submitted") {
    throw new CodedError("DRAFT_NOT_WAITING", "This bill is not waiting");
  }
  if (outcome === "returned") {
    await tx.query(
      `UPDATE bills SET status = 'draft', content_hash = NULL,
         submitted_by = NULL, submitted_at = NULL,
         dup_override_reason = NULL
       WHERE company_id = $1 AND id = $2`, [p.companyId, id]);
    return;
  }
  if (outcome === "rejected") {
    await tx.query(
      `UPDATE bills SET status = 'declined', decided_by = $3,
         decided_at = $4 WHERE company_id = $1 AND id = $2`,
      [p.companyId, id, p.userId, s.at]);
    await logAction(tx, { companyId: p.companyId, entityId: row.entity_id,
      subjectType: SUBJECT, subjectId: id, action: "decline",
      userId: p.userId, at: s.at, newId: s.newId });
    return;
  }
  // The sign-off reads the bill again: an undecided tax or an unreasoned
  // VAT difference is refused here as well as at submit.
  const signSup = await loadSupplier(tx, p.companyId, row.supplier_id);
  const signCheck = checkBill(toDraft(row, { name: signSup.name,
    address: signSup.address, trn: signSup.trn }),
  { reason: row.dup_override_reason !== null });
  if (!submittable(signCheck)) {
    throw new CodedError("BILL_HAS_ERRORS", "The bill has errors to fix",
      { codes: [...new Set(signCheck.findings.filter((f) =>
        f.severity === "error").map((f) => f.code))].join(",") });
  }
  await logAction(tx, { companyId: p.companyId, entityId: row.entity_id,
    subjectType: SUBJECT, subjectId: id, action: "sign-off",
    userId: p.userId, contentHash: row.content_hash, at: s.at,
    newId: s.newId });
  await tx.query(
    `UPDATE bills SET status = 'signed-off', decided_by = $3,
       decided_at = $4 WHERE company_id = $1 AND id = $2`,
    [p.companyId, id, p.userId, s.at]);
  const sup = await loadSupplier(tx, p.companyId, row.supplier_id);
  const draft = toDraft(row, { name: sup.name, address: sup.address,
    trn: sup.trn });
  const event = billEvent(draft);
  await writePostingEvent(tx, key, { companyId: p.companyId,
    entityId: row.entity_id, sourceType: "bill", sourceId: id, revision: 1,
    event: event.event, entryDate: row.issue_date!,
    payload: payloadOf(event.groups), preparedBy: row.submitted_by!,
    signedOffBy: p.userId, at: s.at, newId: s.newId });
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "payables.bill-signed-off",
    entityType: "bill", entityId: id, data: { billKind: row.kind } });
}

/** Everyone who made or edited the bill: never its approver. */
export async function makersOf(tx: Db, companyId: string, id: string)
  : Promise<string[]> {
  const rows = await tx.query<{ user_id: string }>(
    `SELECT DISTINCT user_id FROM finance_actions
     WHERE company_id = $1 AND subject_type = 'bill' AND subject_id = $2
       AND action IN ('prepare', 'request')`, [companyId, id]);
  return rows.map((r) => r.user_id);
}

/** The view of one stored bill: findings, open items, duplicates. */
export async function billView(tx: Db, p: Principal, row: BillRow)
  : Promise<BillViewOut> {
  const sup = await loadSupplier(tx, p.companyId, row.supplier_id);
  const ver = (await latestVerifications(tx, p.companyId, [sup.id]))
    .get(sup.id);
  const check = checkBill(toDraft(row, { name: sup.name, address:
    sup.address, trn: sup.trn }));
  const open = [...check.unverified];
  if (row.source === "xml") {
    open.push(flag("EINVOICE_FIELD_LIST_NOT_APPLIED"));
  }
  const live = row.status === "draft" || row.status === "submitted";
  const dups = live
    ? findDuplicates(keyOf(row),
      await keysOfEntity(tx, p, row.id, row.kind)) : [];
  const [ap] = await tx.query<{ id: string }>(
    `SELECT id FROM approval_requests WHERE company_id = $1
       AND subject_type = 'bill' AND subject_id = $2
     ORDER BY created_at DESC LIMIT 1`, [p.companyId, row.id]);
  const [post] = await tx.query<{ journal_id: string }>(
    `SELECT journal_id FROM bill_postings WHERE company_id = $1
       AND bill_id = $2`, [p.companyId, row.id]);
  const m = threeWayMatch([], null, null);
  return { id: row.id, entityId: row.entity_id, supplierId: sup.id,
    supplierName: sup.name, kind: row.kind, status: row.status,
    statusWord: BILL_STATUS_WORDS[row.status], source: row.source,
    number: row.number, issueDate: row.issue_date,
    supplyDate: row.supply_date, dueDate: row.due_date,
    currency: row.currency, exchangeRate: row.exchange_rate,
    lines: row.lines, stated: { net: wire(row.net_total),
      vat: wire(row.vat_total), gross: wire(row.gross_total) },
    facts: row.facts, poReference: row.po_reference, readId: row.read_id,
    precedingBillId: row.preceding_bill_id, findings: check.findings,
    unverified: open.map((u) => ({ code: u.code, basis: u.basis,
      ref: u.ref })), duplicates: dups.map((d) => ({ kind: d.kind,
      of: d.of })), dupOverridden: row.dup_override_reason !== null,
    match: { status: m.status },
    supplierVerified: ver?.outcome ?? "never-checked",
    approvalId: ap?.id ?? null, journalId: post?.journal_id ?? null,
    createdAt: row.created_at };
}

export async function listBillRows(tx: Db, companyId: string,
  entityId: string): Promise<BillRow[]> {
  return tx.query<BillRow>(
    `SELECT ${COLS} FROM bills WHERE company_id = $1 AND entity_id = $2
     ORDER BY created_at DESC, id LIMIT 200`, [companyId, entityId]);
}
