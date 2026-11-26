import type {
  DocumentFinding,
  ExpenseImportResult,
  VatDocumentInput,
} from "@payroll/contract";
import { fils } from "@payroll/engine";
import type { Db } from "../db/db";
import { toMoney } from "../db/money";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { auditOf, vatAudit } from "./audit";
import { finding } from "./document-check";
import { insertRow, prepare, type Ctx } from "./ledger";
import { periodFiledOn } from "./periods-lock";
import { requireVatProfile, type VatProfile } from "./profile";

interface ItemRow {
  claim_id: string;
  item_id: string;
  idx: number;
  category_id: string;
  date: string;
  amount: bigint;
  vat_amount: bigint;
  supplier_name: string | null;
  supplier_trn: string | null;
}

type Skip = ExpenseImportResult["skipped"][number];
type Outcome = "created" | "existing" | Skip["reason"];

/** Items of approved or reimbursed claims (current revision only). */
const ITEMS = `SELECT c.id AS claim_id, i.id AS item_id, i.idx,
    i.category_id, i.date, i.amount, i.vat_amount, i.supplier_name,
    i.supplier_trn
  FROM expense_claims c JOIN expense_items i ON i.company_id = c.company_id
    AND i.claim_id = c.id AND i.revision = c.revision
  WHERE c.company_id = $1 AND c.status IN ('approved', 'reimbursed')
    AND i.date BETWEEN $2 AND $3
    AND (i.vat_amount > 0 OR i.supplier_trn IS NOT NULL)
  ORDER BY c.id, i.idx`;

function documentOf(r: ItemRow, taxCategoryId: string)
  : VatDocumentInput | null {
  const net = BigInt(r.amount) - BigInt(r.vat_amount);
  if (net < 0n) return null;
  return { direction: "purchase", kind: "tax-invoice",
    documentNumber: `EXP-${r.claim_id}-${r.idx}`, issueDate: r.date,
    counterpartyName: r.supplier_name ?? "Unknown supplier",
    counterpartyTrn: r.supplier_trn, categoryId: taxCategoryId,
    emirate: null, net: toMoney(fils(net)),
    vat: toMoney(fils(BigInt(r.vat_amount))), claimedVat: null };
}

async function sourceExists(tx: Db, companyId: string, ref: string) {
  const rows = await tx.query(`SELECT 1 FROM vat_documents
    WHERE company_id = $1 AND source = 'expense-claim'
    AND source_ref = $2`, [companyId, ref]);
  return rows.length > 0;
}

/** One item: existing, created, or the reason it was skipped. */
async function importItem(ctx: Ctx, profile: VatProfile, r: ItemRow,
  map: Map<string, string>): Promise<Outcome> {
  const c = ctx.tenant!.companyId;
  const ref = `${r.claim_id}:${r.item_id}`;
  if (await sourceExists(ctx.tx, c, ref)) return "existing";
  const tax = map.get(r.category_id);
  if (tax === undefined) return "category-not-mapped";
  if (await periodFiledOn(ctx.tx, c, r.date) !== null) {
    return "period-filed";
  }
  const doc = documentOf(r, tax);
  if (doc === null) return "document-invalid";
  try {
    const p = await prepare(ctx.tx, c, profile, doc);
    const ok = await insertRow(ctx, ctx.deps.newId(), p, "expense-claim",
      ref);
    return ok ? "created" : "document-number-taken";
  } catch (e) {
    // Only the ledger's own refusals become skips; SQL errors rethrow.
    if (e instanceof ApiError && (e.code === "VAT_DOCUMENT_INVALID" ||
      e.code === "TAX_CATEGORY_NOT_FOUND")) return "document-invalid";
    throw e;
  }
}

const SOURCE_GONE: DocumentFinding = finding("SOURCE_NO_LONGER_APPROVED");

/**
 * Imported documents in range whose claim is no longer approved or
 * reimbursed get a finding (never voided); returns how many carry it.
 */
async function flagStale(tx: Db, companyId: string, from: string,
  to: string): Promise<number> {
  const rows = await tx.query<{ id: string; findings: DocumentFinding[] }>(
    `SELECT d.id, d.findings FROM vat_documents d
     JOIN expense_claims c ON c.company_id = d.company_id
       AND c.id::text = split_part(d.source_ref, ':', 1)
     WHERE d.company_id = $1 AND d.source = 'expense-claim'
       AND d.status = 'active' AND d.tax_date BETWEEN $2 AND $3
       AND c.status NOT IN ('approved', 'reimbursed')`,
    [companyId, from, to]);
  for (const r of rows) {
    if (r.findings.some((f) => f.code === SOURCE_GONE.code)) continue;
    await tx.query(`UPDATE vat_documents SET findings = $3
      WHERE company_id = $1 AND id = $2`,
    [companyId, r.id, JSON.stringify([...r.findings, SOURCE_GONE])]);
  }
  return rows.length;
}

/**
 * Idempotent: one document per claim item (unique source reference),
 * all under the profile lock, so overlapping imports never double.
 */
export async function importExpenseVat(ctx: ReqCtx<{ from: string;
  to: string }>): Promise<ExpenseImportResult> {
  const c = ctx.tenant!.companyId;
  const { from, to } = ctx.body;
  const profile = await requireVatProfile(ctx.tx, c, true);
  const map = new Map(profile.expenseCategoryMap.map((m) =>
    [m.expenseCategoryId, m.taxCategoryId]));
  const out: ExpenseImportResult = { created: 0, existing: 0, skipped: [],
    flagged: 0 };
  const rows = await ctx.tx.query<ItemRow>(ITEMS, [c, from, to]);
  for (const r of rows) {
    const o = await importItem(ctx, profile, r, map);
    if (o === "created" || o === "existing") out[o] += 1;
    else out.skipped.push({ claimId: r.claim_id, itemId: r.item_id,
      reason: o });
  }
  out.flagged = await flagStale(ctx.tx, c, from, to);
  await vatAudit(ctx.tx, auditOf(ctx, "vat.documents.imported",
    "vat-ledger", null, { created: out.created, existing: out.existing,
      skipped: out.skipped.length, flagged: out.flagged }));
  return out;
}
