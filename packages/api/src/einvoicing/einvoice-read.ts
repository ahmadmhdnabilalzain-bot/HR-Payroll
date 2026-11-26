import {
  EINVOICE_FIELD_NOTE,
  EINVOICE_PROVIDER_NOTE,
  type EInvoice,
  type EInvoiceLine,
  type EInvoiceParty,
} from "@payroll/contract";
import { fils } from "@payroll/engine";
import type { Db } from "../db/db";
import { toMoney } from "../db/money";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";

export interface EinvRow {
  id: string;
  direction: EInvoice["direction"];
  type: EInvoice["type"];
  number: string;
  issue_date: string;
  transaction_date: string;
  supplier: EInvoiceParty;
  buyer: EInvoiceParty;
  lines: EInvoiceLine[];
  net: bigint;
  vat: bigint;
  gross: bigint;
  preceding_number: string | null;
  credit_reason: string | null;
  category_id: string | null;
  emirate: EInvoice["supplier"]["address"]["emirate"];
  status: EInvoice["status"];
  revision: number;
  issue_by: string | null;
  provider_message_id: string | null;
  tax_data_reported: boolean | null;
  provider_errors: EInvoice["providerErrors"];
  vat_document_id: string | null;
  match_status: EInvoice["matchStatus"];
  raw_errors: string[] | null;
}

const m = (v: bigint) => toMoney(fils(BigInt(v)));

export function toEInvoice(r: EinvRow): EInvoice {
  return { id: r.id, direction: r.direction, type: r.type,
    number: r.number, issueDate: r.issue_date,
    transactionDate: r.transaction_date, supplier: r.supplier,
    buyer: r.buyer, lines: r.lines, totals: { net: m(r.net),
      vat: m(r.vat), gross: m(r.gross) },
    precedingInvoiceNumber: r.preceding_number,
    creditReason: r.credit_reason, status: r.status,
    revision: r.revision, issueBy: r.issue_by,
    providerMessageId: r.provider_message_id,
    taxDataReported: r.tax_data_reported,
    providerErrors: r.provider_errors, vatDocumentId: r.vat_document_id,
    matchStatus: r.match_status,
    lineProblems: r.status === "received" ? r.raw_errors ?? [] : [],
    fieldNote: EINVOICE_FIELD_NOTE,
    providerNote: EINVOICE_PROVIDER_NOTE };
}

export async function loadEinvRow(tx: Db, companyId: string, id: string,
  lock = false): Promise<EinvRow> {
  const [r] = await tx.query<EinvRow>(
    `SELECT * FROM einvoices WHERE company_id = $1 AND id = $2
     ${lock ? "FOR UPDATE" : ""}`, [companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

export async function getEinvoice(ctx: ReqCtx<unknown, unknown,
  { id: string }>): Promise<EInvoice> {
  return toEInvoice(await loadEinvRow(ctx.tx, ctx.tenant!.companyId,
    ctx.params.id));
}

type Query = { direction?: string | undefined; status?: string |
  undefined; matchStatus?: string | undefined };

export async function listEinvoices(ctx: ReqCtx<unknown, Query>)
  : Promise<{ items: EInvoice[] }> {
  const q = ctx.query;
  const rows = await ctx.tx.query<EinvRow>(
    `SELECT * FROM einvoices WHERE company_id = $1
     AND ($2::text IS NULL OR direction = $2)
     AND ($3::text IS NULL OR status = $3)
     AND ($4::text IS NULL OR match_status = $4)
     ORDER BY created_at, id`, [ctx.tenant!.companyId,
      q.direction ?? null, q.status ?? null, q.matchStatus ?? null]);
  return { items: rows.map(toEInvoice) };
}
