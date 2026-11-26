import {
  type DocumentFinding,
  type VatDocument,
  type VatDocumentInput,
  type VatDocumentSource,
} from "@payroll/contract";
import { parseAed } from "@payroll/engine";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { auditOf, vatAudit } from "./audit";
import { loadTaxCategory } from "./categories";
import { checkVatDocument } from "./document-check";
import {
  isLinkedToEinvoice,
  loadDocRow,
  loadVatDocument,
  type DocRow,
} from "./ledger-read";
import { assertCorrectsFiled, assertPeriodOpen } from "./periods-lock";
import { requireVatProfile, type VatProfile } from "./profile";

export type Ctx = ReqCtx<unknown, unknown, unknown, unknown>;

export interface Prepared {
  d: VatDocumentInput & { taxDate: string };
  treatment: VatDocument["treatment"];
  findings: DocumentFinding[];
}

/** Period lock, category and VAT checks; problems give 422. */
export async function prepare(tx: Db, companyId: string,
  profile: VatProfile, input: VatDocumentInput): Promise<Prepared> {
  const d = { ...input, taxDate: input.taxDate ?? input.issueDate };
  await assertPeriodOpen(tx, companyId, d.taxDate);
  if (d.correctsPeriodStart !== undefined) {
    await assertCorrectsFiled(tx, companyId, d.correctsPeriodStart,
      d.taxDate);
  }
  const category = await loadTaxCategory(tx, companyId, d.categoryId);
  const { problems, findings } = checkVatDocument(d, category,
    profile.trn, profile.firstPeriodStart);
  if (problems.length > 0) {
    throw new ApiError("VAT_DOCUMENT_INVALID", undefined, { problems });
  }
  return { d, treatment: category.treatment, findings };
}

const INSERT = `INSERT INTO vat_documents (id, company_id, direction, kind,
    document_number, issue_date, tax_date, counterparty_name,
    counterparty_trn, category_id, treatment, emirate, net, vat,
    claimed_vat, original_document_number, credit_reason,
    corrects_period_start, original_currency, exchange_rate, description,
    source, source_ref, status, findings, created_by, created_at,
    updated_at)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,
    $15, $16, $17, $18, $19, $20, $21, $22, $23, 'active', $24, $25, $26,
    $26)
  ON CONFLICT DO NOTHING RETURNING id`;

const amount = (m: string | null) => m === null ? null
  : parseAed(m).toString();

/** The row's values in INSERT order from $3 to $21. */
function values(p: Prepared): unknown[] {
  const d = p.d;
  return [d.direction, d.kind, d.documentNumber, d.issueDate, d.taxDate,
    d.counterpartyName, d.counterpartyTrn, d.categoryId, p.treatment,
    d.emirate, amount(d.net), amount(d.vat), amount(d.claimedVat),
    d.originalDocumentNumber ?? null, d.creditReason ?? null,
    d.correctsPeriodStart ?? null, d.originalCurrency ?? null,
    d.exchangeRate ?? null, d.description ?? null];
}

/** Inserts; false when a unique index (number or source) was taken. */
export async function insertRow(ctx: Ctx, id: string, p: Prepared,
  source: VatDocumentSource, sourceRef: string | null): Promise<boolean> {
  const rows = await ctx.tx.query(INSERT, [id, ctx.tenant!.companyId,
    ...values(p), source, sourceRef, JSON.stringify(p.findings),
    ctx.user!.id, ctx.deps.now().toISOString()]);
  return rows.length === 1;
}

/**
 * Every ledger insert (manual, e-invoice sent or received): profile
 * locked, period open, checks, then 409 on a taken number or source.
 */
export async function insertVatDocument(ctx: Ctx, input: VatDocumentInput,
  source: VatDocumentSource, sourceRef: string | null)
  : Promise<VatDocument> {
  const c = ctx.tenant!.companyId;
  const profile = await requireVatProfile(ctx.tx, c, true);
  const p = await prepare(ctx.tx, c, profile, input);
  const id = ctx.deps.newId();
  if (!await insertRow(ctx, id, p, source, sourceRef)) {
    throw new ApiError("VAT_DOCUMENT_DUPLICATE");
  }
  await vatAudit(ctx.tx, auditOf(ctx, "vat.document.created",
    "vat-document", id, {}));
  return loadVatDocument(ctx.tx, c, id);
}

export const createVatDocument = (ctx: ReqCtx<VatDocumentInput>) =>
  insertVatDocument(ctx, ctx.body, "manual", null);

const money = (v: bigint) => {
  const s = v.toString().padStart(3, "0");
  return `${s.slice(0, -2)}.${s.slice(-2)}`;
};

/** The stored document as an input (for merging a patch). */
export function inputOf(r: DocRow): VatDocumentInput {
  const opt = <T>(v: T | null) => v ?? undefined;
  const out: Record<string, unknown> = { direction: r.direction,
    kind: r.kind, documentNumber: r.document_number,
    issueDate: r.issue_date, taxDate: r.tax_date,
    counterpartyName: r.counterparty_name,
    counterpartyTrn: r.counterparty_trn, categoryId: r.category_id,
    emirate: r.emirate, net: money(r.net), vat: money(r.vat),
    claimedVat: r.claimed_vat === null ? null : money(r.claimed_vat),
    originalDocumentNumber: opt(r.original_document_number),
    creditReason: opt(r.credit_reason),
    correctsPeriodStart: opt(r.corrects_period_start),
    originalCurrency: opt(r.original_currency),
    exchangeRate: opt(r.exchange_rate), description: opt(r.description) };
  for (const k of Object.keys(out)) {
    if (out[k] === undefined) delete out[k];
  }
  return out as VatDocumentInput;
}

/** Locks the profile, then the document; voided and linked refuse. */
export async function editable(ctx: Ctx, id: string, amountsChange: boolean) {
  const c = ctx.tenant!.companyId;
  const profile = await requireVatProfile(ctx.tx, c, true);
  const row = await loadDocRow(ctx.tx, c, id, true);
  if (row.status === "voided") throw new ApiError("VAT_DOCUMENT_VOIDED");
  if (amountsChange && await isLinkedToEinvoice(ctx.tx, c, id)) {
    throw new ApiError("VAT_DOCUMENT_LINKED");
  }
  return { profile, row };
}

