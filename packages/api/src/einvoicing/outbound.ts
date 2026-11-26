import type { EInvoice, EInvoiceDraft } from "@payroll/contract";
import { einvoiceIssueBy, EngineError } from "@payroll/engine";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { auditOf, vatAudit } from "../tax/audit";
import { loadTaxCategory } from "../tax/categories";
import { requireVatProfile } from "../tax/profile";
import { checkEinvoiceDraft, totalsOf } from "./check";
import { loadEinvRow, toEInvoice } from "./einvoice-read";

function issueByOf(transactionDate: string, holidays: string[])
  : string | null {
  try {
    return einvoiceIssueBy(transactionDate, holidays).value;
  } catch (e) {
    // Before the e-invoicing pack starts there is no issue window.
    if (e instanceof EngineError && e.code === "NO_PACK_FOR_DATE") {
      return null;
    }
    throw e;
  }
}

const INSERT = `INSERT INTO einvoices (id, company_id, direction, type,
    number, issue_date, transaction_date, supplier, buyer, lines, net, vat,
    gross, preceding_number, credit_reason, category_id, emirate, status,
    revision, issue_by, provider_errors, created_by, created_at,
    updated_at)
  VALUES ($1, $2, 'outbound', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12,
    $13, $14, $15, $16, 'draft', 1, $17, '[]', $18, $19, $19)
  ON CONFLICT DO NOTHING RETURNING id`;

async function problemsOf(ctx: ReqCtx<EInvoiceDraft>): Promise<string[]> {
  const d = ctx.body;
  const cat = await loadTaxCategory(ctx.tx, ctx.tenant!.companyId,
    d.categoryId);
  return [
    ...(cat.status === "retired" ? ["CATEGORY_RETIRED"] : []),
    ...(cat.direction === "purchase" ? ["CATEGORY_DIRECTION_MISMATCH"]
      : []),
    ...checkEinvoiceDraft(d, cat.treatment)];
}

/**
 * A draft: supplier from the profile, totals computed, issue-by from
 * the engine. There is no edit after a send; corrections are credit
 * notes (Ruling 25).
 */
export async function createOutbound(ctx: ReqCtx<EInvoiceDraft>)
  : Promise<EInvoice> {
  const c = ctx.tenant!.companyId;
  const d = ctx.body;
  const profile = await requireVatProfile(ctx.tx, c);
  const problems = await problemsOf(ctx);
  if (problems.length > 0) {
    throw new ApiError("EINVOICE_INVALID", undefined, { problems });
  }
  const supplier = { name: profile.legalName, trn: profile.trn,
    tradeLicenceNumber: profile.tradeLicenceNumber,
    address: d.supplierAddress };
  const t = totalsOf(d.lines);
  const id = ctx.deps.newId();
  const done = await ctx.tx.query(INSERT, [id, c, d.type, d.number,
    d.issueDate, d.transactionDate, JSON.stringify(supplier),
    JSON.stringify(d.buyer), JSON.stringify(d.lines), String(t.net),
    String(t.vat), String(t.gross), d.precedingInvoiceNumber ?? null,
    d.creditReason ?? null, d.categoryId, d.emirate,
    issueByOf(d.transactionDate, profile.holidays), ctx.user!.id,
    ctx.deps.now().toISOString()]);
  if (done.length === 0) throw new ApiError("EINVOICE_NUMBER_TAKEN");
  await vatAudit(ctx.tx, auditOf(ctx, "einvoice.created", "einvoice", id,
    {}));
  return toEInvoice(await loadEinvRow(ctx.tx, c, id));
}
