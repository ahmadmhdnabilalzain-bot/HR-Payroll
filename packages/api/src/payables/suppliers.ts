import type {
  BankDetail,
  SupplierCreate,
  VerificationCreate,
} from "@payroll/contract";
import type { z } from "zod";
import { appendAudit } from "../audit/audit";
import { sha256Hex } from "../audit/canonical";
import { CodedError } from "../coded-error";
import type { CompanyKey } from "../crypto/keyring";
import type { Db } from "../db/db";
import { logAction } from "../ledger/actions";
import type { Stamp } from "../ledger/grants";
import { assertGrant, type Principal } from "../ledger/principal";
import { assertSupplierIban } from "./iban";

export type SupplierIn = z.infer<typeof SupplierCreate>;
export type VerificationIn = z.infer<typeof VerificationCreate>;

const SUBJECT = "supplier-change";
const bankAad = (companyId: string, supplierId: string) =>
  `${companyId}:suppliers:bank_enc:${supplierId}`;

export interface SupplierRow {
  id: string;
  entity_id: string;
  name: string;
  name_ar: string | null;
  kind: "company" | "sole-trader" | "overseas";
  trn: string | null;
  country: string;
  licence_no: string | null;
  licence_authority: string | null;
  address: string | null;
  bank_kind: "none" | "ae-iban" | "foreign";
  bank_enc: string | null;
  bank_version: number;
  active: boolean;
}

const COLS = `id, entity_id, name, name_ar, kind, trn, country,
  licence_no, licence_authority, address, bank_kind, bank_enc,
  bank_version, active`;

export async function loadSupplier(tx: Db, companyId: string, id: string,
  lock = false): Promise<SupplierRow> {
  const [r] = await tx.query<SupplierRow>(
    `SELECT ${COLS} FROM suppliers WHERE company_id = $1 AND id = $2
     ${lock ? "FOR UPDATE" : ""}`, [companyId, id]);
  if (r === undefined) {
    throw new CodedError("SUPPLIER_NOT_FOUND", "No such supplier");
  }
  return r;
}

export async function supplierByTrn(tx: Db, companyId: string,
  entityId: string, trn: string): Promise<SupplierRow | null> {
  const [r] = await tx.query<SupplierRow>(
    `SELECT ${COLS} FROM suppliers WHERE company_id = $1
       AND entity_id = $2 AND trn = $3`, [companyId, entityId, trn]);
  return r ?? null;
}

/** A supplier master record. The bank detail comes later, approved. */
export async function createSupplier(tx: Db, p: Principal, s: Stamp,
  i: SupplierIn): Promise<string> {
  assertGrant(p, "prepare");
  if (i.entityId !== p.entityId) {
    throw new CodedError("ENTITY_MISMATCH", "Wrong entity for this caller");
  }
  if (i.trn !== undefined && i.trn !== null &&
    await supplierByTrn(tx, p.companyId, p.entityId, i.trn) !== null) {
    throw new CodedError("SUPPLIER_TRN_TAKEN",
      "A supplier with this TRN exists");
  }
  const id = s.newId();
  await tx.query(
    `INSERT INTO suppliers (id, company_id, entity_id, name, name_ar, kind,
       trn, country, licence_no, licence_authority, address, created_by,
       created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
    [id, p.companyId, p.entityId, i.name, i.nameAr ?? null, i.kind,
      i.trn ?? null, i.country ?? "AE", i.licenceNo ?? null,
      i.licenceAuthority ?? null, i.address ?? null, p.userId, s.at]);
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "payables.supplier-created",
    entityType: "supplier", entityId: id, data: {} });
  return id;
}

/** The end of a bank detail, enough to recognise it and no more. */
export function bankHint(key: CompanyKey, companyId: string,
  s: Pick<SupplierRow, "id" | "bank_kind" | "bank_enc">): string | null {
  if (s.bank_enc === null) return null;
  const d = JSON.parse(key.decrypt(bankAad(companyId, s.id), s.bank_enc)) as
    BankDetail;
  const tail = (d.kind === "ae-iban" ? d.iban : d.accountNumber)
    .replace(/\s/g, "").slice(-4);
  return `${d.kind === "ae-iban" ? "AE" : d.bankCountry}..${tail}`;
}

export async function openBankDetail(tx: Db, key: CompanyKey,
  companyId: string, supplierId: string): Promise<BankDetail | null> {
  const s = await loadSupplier(tx, companyId, supplierId);
  return s.bank_enc === null ? null : JSON.parse(key.decrypt(bankAad(
    companyId, s.id), s.bank_enc)) as BankDetail;
}

export interface VerificationRow {
  outcome: "verified" | "not-verified";
  method: "portal-screenshot" | "printout" | "bank-letter" | "other";
  checked_at: string;
}

/** The latest check of each supplier of the entity. */
export async function latestVerifications(tx: Db, companyId: string,
  supplierIds: readonly string[]): Promise<Map<string, VerificationRow>> {
  if (supplierIds.length === 0) return new Map();
  const rows = await tx.query<VerificationRow & { supplier_id: string }>(
    `SELECT DISTINCT ON (supplier_id) supplier_id, outcome, method,
       checked_at FROM supplier_verifications
     WHERE company_id = $1 AND supplier_id = ANY($2::uuid[])
     ORDER BY supplier_id, checked_at DESC, id`,
    [companyId, `{${supplierIds.join(",")}}`]);
  return new Map(rows.map((r) => [r.supplier_id, r]));
}

/** A person's check of a supplier, with its evidence word. */
export async function recordVerification(tx: Db, p: Principal, s: Stamp,
  supplierId: string, i: VerificationIn): Promise<string> {
  assertGrant(p, "prepare");
  const sup = await loadSupplier(tx, p.companyId, supplierId);
  if (sup.entity_id !== p.entityId) {
    throw new CodedError("ENTITY_MISMATCH", "Wrong entity for this caller");
  }
  const id = s.newId();
  await tx.query(
    `INSERT INTO supplier_verifications (id, company_id, supplier_id,
       outcome, method, note, checked_by, checked_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, p.companyId, supplierId, i.outcome, i.method, i.note ?? null,
      p.userId, s.at]);
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "payables.supplier-verified",
    entityType: "supplier", entityId: supplierId, data: {} });
  return id;
}

/**
 * Asks to change a supplier's bank detail (or take it away). The new
 * detail is sealed at once; nothing on the master changes until a
 * different person approves on the spine (step-up). One request is open
 * at a time.
 */
export async function requestBankChange(tx: Db, key: CompanyKey,
  p: Principal, s: Stamp, supplierId: string, bank: BankDetail | null,
  reason: string): Promise<string> {
  assertGrant(p, "prepare");
  assertSupplierIban(bank);
  const sup = await loadSupplier(tx, p.companyId, supplierId, true);
  if (sup.entity_id !== p.entityId) {
    throw new CodedError("ENTITY_MISMATCH", "Wrong entity for this caller");
  }
  if (bank?.kind === "ae-iban" && sup.country !== "AE") {
    throw new CodedError("BANK_KIND_MISMATCH",
      "An AE IBAN belongs to a supplier in the UAE");
  }
  const [open] = await tx.query(
    `SELECT 1 FROM supplier_change_requests WHERE company_id = $1
       AND supplier_id = $2 AND status = 'requested'`,
    [p.companyId, supplierId]);
  if (open !== undefined) {
    throw new CodedError("BANK_CHANGE_OPEN",
      "A bank detail change is already waiting");
  }
  const id = s.newId();
  const enc = bank === null ? null : key.encrypt(bankAad(p.companyId,
    supplierId), JSON.stringify(bank));
  await tx.query(
    `INSERT INTO supplier_change_requests (id, company_id, entity_id,
       supplier_id, new_bank_kind, new_bank_enc, reason, requested_by,
       requested_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [id, p.companyId, p.entityId, supplierId, bank?.kind ?? "none", enc,
      reason, p.userId, s.at]);
  // The hash covers the sealed text, not the detail: a bank number is
  // low in guessable content and must not be read back from the log.
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: id, action: "request",
    userId: p.userId, contentHash: sha256Hex(`${id}:${enc ?? "none"}`),
    at: s.at, newId: s.newId });
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "payables.bank-change-requested",
    entityType: "supplier", entityId: supplierId, data: {} });
  return id;
}

interface ChangeRow {
  id: string;
  entity_id: string;
  supplier_id: string;
  new_bank_kind: "none" | "ae-iban" | "foreign";
  new_bank_enc: string | null;
  status: string;
}

export async function loadChange(tx: Db, companyId: string, id: string,
  lock = false): Promise<ChangeRow> {
  const [r] = await tx.query<ChangeRow>(
    `SELECT id, entity_id, supplier_id, new_bank_kind, new_bank_enc, status
     FROM supplier_change_requests WHERE company_id = $1 AND id = $2
     ${lock ? "FOR UPDATE" : ""}`, [companyId, id]);
  if (r === undefined) throw new CodedError("SUPPLIER_NOT_FOUND",
    "No such change request");
  return r;
}

/** The spine's decision: apply the sealed detail, or decline. */
export async function decideBankChange(tx: Db, p: Principal, s: Stamp,
  id: string, approved: boolean): Promise<void> {
  const r = await loadChange(tx, p.companyId, id, true);
  if (r.status !== "requested") {
    throw new CodedError("DRAFT_NOT_WAITING", "This request is not waiting");
  }
  if (!approved) {
    await tx.query(
      `UPDATE supplier_change_requests SET status = 'declined',
         decided_by = $3, decided_at = $4
       WHERE company_id = $1 AND id = $2`, [p.companyId, id, p.userId,
        s.at]);
    await logAction(tx, { companyId: p.companyId, entityId: r.entity_id,
      subjectType: SUBJECT, subjectId: id, action: "decline",
      userId: p.userId, at: s.at, newId: s.newId });
    return;
  }
  await logAction(tx, { companyId: p.companyId, entityId: r.entity_id,
    subjectType: SUBJECT, subjectId: id, action: "sign-off",
    userId: p.userId, contentHash: sha256Hex(`${id}:${r.new_bank_enc ??
      "none"}`), at: s.at, newId: s.newId });
  await tx.query(
    `UPDATE supplier_change_requests SET status = 'approved',
       decided_by = $3, decided_at = $4
     WHERE company_id = $1 AND id = $2`, [p.companyId, id, p.userId, s.at]);
  // The sealed text moves unchanged: the database compares it with the
  // approved request, so nothing else can be written.
  await tx.query(
    `UPDATE suppliers SET bank_kind = $3, bank_enc = $4,
       bank_version = bank_version + 1
     WHERE company_id = $1 AND id = $2`,
    [p.companyId, r.supplier_id, r.new_bank_kind, r.new_bank_enc]);
  await tx.query(
    `UPDATE supplier_change_requests SET applied_at = $3
     WHERE company_id = $1 AND id = $2`, [p.companyId, id, s.at]);
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "payables.bank-change-applied",
    entityType: "supplier", entityId: r.supplier_id, data: {} });
}
