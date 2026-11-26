import {
  documentIssues,
  type EInvoice,
  type VatDocumentInput,
} from "@payroll/contract";
import { fils } from "@payroll/engine";
import type { Db } from "../db/db";
import { toMoney } from "../db/money";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { auditOf, vatAudit } from "../tax/audit";
import { loadTaxCategory } from "../tax/categories";
import { insertVatDocument } from "../tax/ledger";
import { loadDocRow, type DocRow } from "../tax/ledger-read";
import { requireVatProfile } from "../tax/profile";
import { loadEinvRow, toEInvoice, type EinvRow } from "./einvoice-read";
import { suggestMatches, type MatchDoc } from "./match";

type Ctx = ReqCtx<unknown, unknown, { id: string }>;
const TAKEN = ["matched", "created"];

const asDoc = (d: DocRow): MatchDoc => ({ id: d.id,
  counterpartyTrn: d.counterparty_trn,
  counterpartyName: d.counterparty_name,
  documentNumber: d.document_number, net: fils(BigInt(d.net)),
  vat: fils(BigInt(d.vat)), taxDate: d.tax_date, status: d.status,
  direction: d.direction });

/** Active purchases from the same supplier (by TRN or by name). */
async function candidates(tx: Db, companyId: string, r: EinvRow) {
  const rows = await tx.query<DocRow>(
    `SELECT * FROM vat_documents WHERE company_id = $1
     AND direction = 'purchase' AND status = 'active'
     AND (counterparty_trn = $2 OR lower(counterparty_name) = lower($3))
     ORDER BY id LIMIT 500`,
  [companyId, r.supplier.trn, r.supplier.name]);
  return rows.map(asDoc);
}

export async function suggestionsOf(tx: Db, companyId: string,
  r: EinvRow) {
  return suggestMatches({ supplierTrn: r.supplier.trn,
    supplierName: r.supplier.name, number: r.number,
    net: fils(BigInt(r.net)), vat: fils(BigInt(r.vat)),
    issueDate: r.issue_date }, await candidates(tx, companyId, r));
}

function inbound(r: EinvRow): EinvRow {
  if (r.direction !== "inbound" || r.status === "unreadable") {
    throw new ApiError("EINVOICE_NOT_INBOUND");
  }
  return r;
}

export async function matchSuggestionsFor(ctx: Ctx) {
  const c = ctx.tenant!.companyId;
  const r = inbound(await loadEinvRow(ctx.tx, c, ctx.params.id));
  return { einvoiceId: r.id, suggestions: await suggestionsOf(ctx.tx, c,
    r) };
}

/** Profile first (the VAT lock order), then the invoice row. */
async function locked(ctx: Ctx): Promise<EinvRow> {
  const c = ctx.tenant!.companyId;
  const found = await loadEinvRow(ctx.tx, c, ctx.params.id);
  await requireVatProfile(ctx.tx, c, true);
  return inbound(await loadEinvRow(ctx.tx, c, found.id, true));
}

async function setMatch(ctx: Ctx, id: string, status: string,
  docId: string | null): Promise<EInvoice> {
  const c = ctx.tenant!.companyId;
  await ctx.tx.query(`UPDATE einvoices SET match_status = $3,
      vat_document_id = $4, updated_at = $5
    WHERE company_id = $1 AND id = $2`,
  [c, id, status, docId, ctx.deps.now().toISOString()]);
  return toEInvoice(await loadEinvRow(ctx.tx, c, id));
}

/** A person links the invoice to a purchase; no amount changes. */
export async function match(ctx: ReqCtx<{ vatDocumentId: string },
  unknown, { id: string }>): Promise<EInvoice> {
  const c = ctx.tenant!.companyId;
  const r = await locked(ctx);
  if (TAKEN.includes(r.match_status ?? "")) {
    throw new ApiError("ALREADY_MATCHED");
  }
  const d = await loadDocRow(ctx.tx, c, ctx.body.vatDocumentId);
  if (d.direction !== "purchase" || d.status !== "active") {
    throw new ApiError("VAT_DOCUMENT_INVALID", undefined,
      { problems: ["NOT_AN_ACTIVE_PURCHASE"] });
  }
  const [other] = await ctx.tx.query(`SELECT 1 FROM einvoices
    WHERE company_id = $1 AND direction = 'inbound' AND id <> $2
    AND vat_document_id = $3 AND match_status IN ('matched', 'created')`,
  [c, r.id, d.id]);
  if (other !== undefined) throw new ApiError("MATCH_TAKEN");
  const out = await setMatch(ctx, r.id, "matched", d.id);
  await vatAudit(ctx.tx, auditOf(ctx, "einvoice.matched", "einvoice",
    r.id, { vatDocumentId: d.id }));
  return out;
}

/** Only `matched`; a created purchase is voided instead. */
export async function unmatch(ctx: Ctx): Promise<EInvoice> {
  const r = await locked(ctx);
  if (r.match_status !== "matched") throw new ApiError("NOT_MATCHED");
  const out = await setMatch(ctx, r.id, "unmatched", null);
  await vatAudit(ctx.tx, auditOf(ctx, "einvoice.unmatched", "einvoice",
    r.id, {}));
  return out;
}

function purchaseOf(r: EinvRow, categoryId: string, taxDate?: string)
  : VatDocumentInput {
  const credit = r.type === "credit-note";
  const d: VatDocumentInput = { direction: "purchase",
    kind: credit ? "credit-note" : "tax-invoice", documentNumber: r.number,
    issueDate: r.issue_date, taxDate: taxDate ?? r.transaction_date,
    counterpartyName: r.supplier.name, counterpartyTrn: r.supplier.trn,
    categoryId, emirate: null, net: toMoney(fils(BigInt(r.net))),
    vat: toMoney(fils(BigInt(r.vat))), claimedVat: null,
    ...(credit && r.preceding_number !== null
      ? { originalDocumentNumber: r.preceding_number } : {}),
    ...(credit && r.credit_reason !== null
      ? { creditReason: r.credit_reason } : {}) };
  if (documentIssues(d).length > 0) {
    throw new ApiError("VAT_DOCUMENT_INVALID", undefined,
      { problems: ["CREDIT_NOTE_FIELDS_MISSING"] });
  }
  return d;
}

/**
 * Input VAT must not count twice (review I2): a purchase that may
 * already be this invoice (an exact or likely suggestion, such as an
 * imported expense from the same supplier) needs an explicit confirm.
 */
async function refuseLikelyDuplicate(ctx: Ctx, r: EinvRow): Promise<void> {
  const s = await suggestionsOf(ctx.tx, ctx.tenant!.companyId, r);
  if (s.length === 0) return;
  throw new ApiError("POSSIBLE_DUPLICATE_PURCHASE", undefined,
    { vatDocumentIds: s.map((x) => x.vatDocumentId) });
}

/** Every received line has the chosen category's treatment (M6). */
async function checkTreatment(ctx: ReqCtx<{ categoryId: string }, unknown,
  { id: string }>, r: EinvRow): Promise<void> {
  const cat = await loadTaxCategory(ctx.tx, ctx.tenant!.companyId,
    ctx.body.categoryId);
  if (r.lines.some((l) => l.treatment !== cat.treatment)) {
    throw new ApiError("VAT_DOCUMENT_INVALID", undefined,
      { problems: ["LINE_TREATMENT_MISMATCH"] });
  }
}

/** A purchase made from the invoice by a person; claimed VAT undecided. */
export async function createPurchase(ctx: ReqCtx<{ categoryId: string;
  taxDate?: string; confirmNotDuplicate?: true }, unknown,
  { id: string }>): Promise<EInvoice> {
  const r = await locked(ctx);
  if (TAKEN.includes(r.match_status ?? "")) {
    throw new ApiError("ALREADY_MATCHED");
  }
  await checkTreatment(ctx, r);
  const confirmed = ctx.body.confirmNotDuplicate === true;
  if (!confirmed) await refuseLikelyDuplicate(ctx, r);
  const doc = await insertVatDocument(ctx, purchaseOf(r,
    ctx.body.categoryId, ctx.body.taxDate), "einvoice-received", r.id);
  const out = await setMatch(ctx, r.id, "created", doc.id);
  await vatAudit(ctx.tx, auditOf(ctx, "einvoice.purchase-created",
    "einvoice", r.id, { vatDocumentId: doc.id,
      ...(confirmed ? { duplicateConfirmed: true } : {}) }));
  return out;
}
