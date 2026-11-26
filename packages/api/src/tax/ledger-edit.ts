import {
  documentIssues,
  type VatDocument,
  type VatDocumentInput,
  type VatDocumentUpdate,
} from "@payroll/contract";
import { parseAed } from "@payroll/engine";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { auditOf, vatAudit } from "./audit";
import { editable, inputOf, prepare, type Prepared } from "./ledger";
import { linkOf, loadVatDocument } from "./ledger-read";
import { assertPeriodOpen } from "./periods-lock";

/**
 * The only fields a document linked to an e-invoice may change: the
 * company's own claimed VAT and a note (review M3). Every tax field
 * stays as the e-invoice the FTA holds.
 */
const FREE_WHEN_LINKED = ["claimedVat", "description"];

function merged(base: VatDocumentInput, patch: VatDocumentUpdate)
  : VatDocumentInput {
  const out = { ...base, ...patch } as VatDocumentInput;
  const issues = documentIssues(out);
  if (issues.length > 0) {
    throw new ApiError("VALIDATION_FAILED", undefined,
      { fields: issues.map((i) => `body.${i.path}`) });
  }
  return out;
}

/** Another active document holds the same number (pre-checked under
 * the profile lock, so the UPDATE never hits a unique index). */
export async function numberTaken(tx: Db, companyId: string, id: string,
  d: VatDocumentInput): Promise<boolean> {
  const rows = d.direction === "sale"
    ? await tx.query(`SELECT 1 FROM vat_documents WHERE company_id = $1
        AND id <> $2 AND status = 'active' AND direction = 'sale'
        AND document_number = $3`, [companyId, id, d.documentNumber])
    : await tx.query(`SELECT 1 FROM vat_documents WHERE company_id = $1
        AND id <> $2 AND status = 'active' AND direction = 'purchase'
        AND document_number = $3 AND (CASE WHEN $5::text IS NULL
          THEN counterparty_trn IS NULL
            AND lower(counterparty_name) = lower($4)
          ELSE counterparty_trn = $5 END)`,
    [companyId, id, d.documentNumber, d.counterpartyName,
      d.counterpartyTrn]);
  return rows.length > 0;
}

const UPDATE = `UPDATE vat_documents SET direction = $3, kind = $4,
    document_number = $5, issue_date = $6, tax_date = $7,
    counterparty_name = $8, counterparty_trn = $9, category_id = $10,
    treatment = $11, emirate = $12, net = $13, vat = $14,
    claimed_vat = $15, original_document_number = $16,
    credit_reason = $17, corrects_period_start = $18,
    original_currency = $19, exchange_rate = $20, description = $21,
    findings = $22, updated_at = $23
  WHERE company_id = $1 AND id = $2`;

function updateArgs(p: Prepared): unknown[] {
  const d = p.d;
  const a = (m: string | null) => m === null ? null
    : parseAed(m).toString();
  return [d.direction, d.kind, d.documentNumber, d.issueDate, d.taxDate,
    d.counterpartyName, d.counterpartyTrn, d.categoryId, p.treatment,
    d.emirate, a(d.net), a(d.vat), a(d.claimedVat),
    d.originalDocumentNumber ?? null, d.creditReason ?? null,
    d.correctsPeriodStart ?? null, d.originalCurrency ?? null,
    d.exchangeRate ?? null, d.description ?? null,
    JSON.stringify(p.findings)];
}

/**
 * The merged document is checked as on create; both the old and the
 * new tax date must be in open periods. A document linked to an
 * e-invoice keeps its amounts.
 */
export async function updateVatDocument(ctx: ReqCtx<VatDocumentUpdate,
  unknown, { id: string }>): Promise<VatDocument> {
  const c = ctx.tenant!.companyId;
  const patch = ctx.body;
  const touches = Object.keys(patch).some((k) =>
    !FREE_WHEN_LINKED.includes(k));
  const { profile, row } = await editable(ctx, ctx.params.id, touches);
  await assertPeriodOpen(ctx.tx, c, row.tax_date);
  const next = merged(inputOf(row), patch);
  if (patch.issueDate !== undefined && patch.taxDate === undefined &&
    row.tax_date === row.issue_date) next.taxDate = patch.issueDate;
  const p = await prepare(ctx.tx, c, profile, next);
  if (await numberTaken(ctx.tx, c, row.id, p.d)) {
    throw new ApiError("VAT_DOCUMENT_DUPLICATE");
  }
  await ctx.tx.query(UPDATE, [c, row.id, ...updateArgs(p),
    ctx.deps.now().toISOString()]);
  await vatAudit(ctx.tx, auditOf(ctx, "vat.document.updated",
    "vat-document", row.id, { changed: Object.keys(patch).sort() }));
  return loadVatDocument(ctx.tx, c, row.id);
}

/**
 * Removal is a status with a note; never in a filed period. A sent or
 * matched e-invoice keeps its document; a purchase created from a
 * received invoice may be voided, which frees that invoice.
 */
export async function voidVatDocument(ctx: ReqCtx<{ note: string },
  unknown, { id: string }>): Promise<VatDocument> {
  const c = ctx.tenant!.companyId;
  const { row } = await editable(ctx, ctx.params.id, false);
  const link = await linkOf(ctx.tx, c, row.id);
  if (link === "outbound" || link === "matched") {
    throw new ApiError("VAT_DOCUMENT_LINKED");
  }
  await assertPeriodOpen(ctx.tx, c, row.tax_date);
  if (link === "created") {
    await ctx.tx.query(`UPDATE einvoices SET match_status = 'unmatched',
        vat_document_id = NULL, updated_at = $3
      WHERE company_id = $1 AND vat_document_id = $2
      AND direction = 'inbound'`, [c, row.id, ctx.deps.now().toISOString()]);
  }
  await ctx.tx.query(
    `UPDATE vat_documents SET status = 'voided', void_note = $3,
       updated_at = $4 WHERE company_id = $1 AND id = $2`,
    [c, row.id, ctx.body.note, ctx.deps.now().toISOString()]);
  await vatAudit(ctx.tx, auditOf(ctx, "vat.document.voided",
    "vat-document", row.id, {}));
  return loadVatDocument(ctx.tx, c, row.id);
}
