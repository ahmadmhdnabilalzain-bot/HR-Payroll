import { appendAudit } from "../audit/audit";
import { canonicalJson, sha256Hex } from "../audit/canonical";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import { logAction } from "../ledger/actions";
import type { Stamp } from "../ledger/grants";
import { assertGrant, type Principal } from "../ledger/principal";
import { wire } from "./support";

const SUBJECT = "payment-batch";

/**
 * The null exporter: no bank file format is set up or sourced, so a
 * batch has no file and nothing is paid from here. The reason is shown
 * with every batch.
 */
export const NULL_EXPORTER = { available: false as const,
  reason: "No bank file format is set up, so no file is made and nothing " +
    "is paid from here." };

export const BATCH_NOTE = "A proposal only: signing it off records " +
  "the decision and moves no money.";

interface Item {
  bill_id: string;
  supplier_id: string;
  amount: bigint;
  bank_version: number;
  line_no: number;
  live: boolean;
}

export interface BatchRow {
  id: string;
  entity_id: string;
  status: "proposed" | "signed-off" | "declined";
  total: bigint;
  content_hash: string;
  proposed_by: string;
}

export async function loadBatch(tx: Db, companyId: string, id: string,
  lock = false): Promise<BatchRow> {
  const [r] = await tx.query<BatchRow>(
    `SELECT id, entity_id, status, total, content_hash, proposed_by
     FROM payment_batches WHERE company_id = $1 AND id = $2
     ${lock ? "FOR UPDATE" : ""}`, [companyId, id]);
  if (r === undefined) {
    throw new CodedError("BILL_NOT_FOUND", "No such payment batch");
  }
  return r;
}

async function itemsOf(tx: Db, companyId: string, id: string)
  : Promise<Item[]> {
  return tx.query<Item>(
    `SELECT bill_id, supplier_id, amount, bank_version, line_no, live
     FROM payment_batch_items WHERE company_id = $1 AND batch_id = $2
     ORDER BY line_no`, [companyId, id]);
}

/**
 * A proposal to pay booked bills, in full. It records who and what; it
 * posts nothing and writes no file. Each bill may be in one live batch,
 * and the supplier's bank detail must exist; its version is kept so a
 * later change is seen at sign-off.
 */
export async function proposeBatch(tx: Db, p: Principal, s: Stamp,
  billIds: readonly string[]): Promise<string> {
  assertGrant(p, "prepare");
  const ids = [...new Set(billIds)];
  const bills = await tx.query<{ id: string; supplier_id: string;
    status: string; kind: string; gross_total: bigint;
    bank_version: number; bank_kind: string }>(
    `SELECT b.id, b.supplier_id, b.status, b.kind, b.gross_total,
       s.bank_version, s.bank_kind
     FROM bills b JOIN suppliers s ON s.company_id = b.company_id
       AND s.id = b.supplier_id
     WHERE b.company_id = $1 AND b.entity_id = $2 AND b.id = ANY($3::uuid[])
     ORDER BY b.id FOR UPDATE OF b`,
    [p.companyId, p.entityId, `{${ids.join(",")}}`]);
  if (bills.length !== ids.length) {
    throw new CodedError("BILL_NOT_FOUND", "A bill is not on this entity");
  }
  if (bills.some((b) => b.status !== "booked" || b.kind !== "bill")) {
    throw new CodedError("BATCH_BILL_NOT_BOOKED",
      "A payment proposal holds booked bills only");
  }
  if (bills.some((b) => b.bank_kind === "none")) {
    throw new CodedError("BATCH_BANK_MISSING",
      "A supplier in the proposal has no bank detail on file");
  }
  const taken = await tx.query(
    `SELECT 1 FROM payment_batch_items WHERE company_id = $1 AND live
       AND bill_id = ANY($2::uuid[]) LIMIT 1`,
    [p.companyId, `{${ids.join(",")}}`]);
  if (taken.length > 0) {
    throw new CodedError("BATCH_BILL_TAKEN",
      "A bill is already in a payment proposal");
  }
  const id = s.newId();
  const total = bills.reduce((n, b) => n + b.gross_total, 0n);
  const hash = sha256Hex(canonicalJson({ entity: p.entityId,
    items: bills.map((b) => ({ bill: b.id, amount: b.gross_total,
      bank: b.bank_version })) }));
  await tx.query(
    `INSERT INTO payment_batches (id, company_id, entity_id, total,
       content_hash, proposed_by, proposed_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [id, p.companyId, p.entityId, total, hash, p.userId, s.at]);
  let no = 0;
  for (const b of bills) {
    no += 1;
    await tx.query(
      `INSERT INTO payment_batch_items (company_id, batch_id, line_no,
         bill_id, supplier_id, amount, bank_version)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [p.companyId, id, no, b.id, b.supplier_id, b.gross_total,
        b.bank_version]);
  }
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: id, action: "prepare",
    userId: p.userId, contentHash: hash, at: s.at, newId: s.newId });
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "payables.batch-proposed",
    entityType: "payment-batch", entityId: id,
    data: { itemCount: bills.length } });
  return id;
}

/**
 * The spine's decision. A sign-off is refused when a supplier's bank
 * detail has changed since the proposal (the approver sees the reason
 * and the batch is proposed again); nothing else happens.
 */
export async function decideBatch(tx: Db, p: Principal, s: Stamp,
  id: string, approved: boolean): Promise<void> {
  const b = await loadBatch(tx, p.companyId, id, true);
  if (b.status !== "proposed") {
    throw new CodedError("DRAFT_NOT_WAITING", "This proposal is not waiting");
  }
  const items = await itemsOf(tx, p.companyId, id);
  if (approved) {
    const now = await tx.query<{ id: string; bank_version: number }>(
      `SELECT id, bank_version FROM suppliers WHERE company_id = $1
         AND id = ANY($2::uuid[])`, [p.companyId,
        `{${items.map((i) => i.supplier_id).join(",")}}`]);
    const moved = items.some((i) => now.find((n) =>
      n.id === i.supplier_id)?.bank_version !== i.bank_version);
    if (moved) {
      throw new CodedError("BATCH_BANK_CHANGED",
        "A supplier's bank detail changed after this was proposed");
    }
    await logAction(tx, { companyId: p.companyId, entityId: b.entity_id,
      subjectType: SUBJECT, subjectId: id, action: "sign-off",
      userId: p.userId, contentHash: b.content_hash, at: s.at,
      newId: s.newId });
  } else {
    await logAction(tx, { companyId: p.companyId, entityId: b.entity_id,
      subjectType: SUBJECT, subjectId: id, action: "decline",
      userId: p.userId, at: s.at, newId: s.newId });
  }
  await tx.query(
    `UPDATE payment_batches SET status = $3, decided_by = $4,
       decided_at = $5 WHERE company_id = $1 AND id = $2`,
    [p.companyId, id, approved ? "signed-off" : "declined", p.userId,
      s.at]);
  if (!approved) {
    await tx.query(
      `UPDATE payment_batch_items SET live = false
       WHERE company_id = $1 AND batch_id = $2`, [p.companyId, id]);
  }
}

/** The batch with its items, in the wire form. */
export async function batchView(tx: Db, companyId: string, row: BatchRow) {
  const items = await tx.query<Item & { name: string }>(
    `SELECT i.bill_id, i.supplier_id, i.amount, i.bank_version, i.line_no,
       i.live, s.name FROM payment_batch_items i
     JOIN suppliers s ON s.company_id = i.company_id
       AND s.id = i.supplier_id
     WHERE i.company_id = $1 AND i.batch_id = $2 ORDER BY i.line_no`,
    [companyId, row.id]);
  const [ap] = await tx.query<{ id: string }>(
    `SELECT id FROM approval_requests WHERE company_id = $1
       AND subject_type = 'payment-batch' AND subject_id = $2
     ORDER BY created_at DESC LIMIT 1`, [companyId, row.id]);
  return { id: row.id, entityId: row.entity_id, status: row.status,
    total: wire(row.total), items: items.map((i) => ({ billId: i.bill_id,
      supplierId: i.supplier_id, supplierName: i.name,
      amount: wire(i.amount), live: i.live })),
    approvalId: ap?.id ?? null, file: NULL_EXPORTER, note: BATCH_NOTE };
}

export async function listBatchRows(tx: Db, companyId: string,
  entityId: string): Promise<BatchRow[]> {
  return tx.query<BatchRow>(
    `SELECT id, entity_id, status, total, content_hash, proposed_by
     FROM payment_batches WHERE company_id = $1 AND entity_id = $2
     ORDER BY proposed_at DESC, id LIMIT 200`, [companyId, entityId]);
}
