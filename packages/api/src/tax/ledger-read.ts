import type {
  DocumentFinding,
  VatDocument,
  VatDocumentSource,
} from "@payroll/contract";
import { fils, tinFromTrn } from "@payroll/engine";
import type { Db } from "../db/db";
import { toMoney } from "../db/money";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";

export interface DocRow {
  id: string;
  direction: VatDocument["direction"];
  kind: VatDocument["kind"];
  document_number: string;
  issue_date: string;
  tax_date: string;
  counterparty_name: string;
  counterparty_trn: string | null;
  category_id: string;
  treatment: VatDocument["treatment"];
  emirate: VatDocument["emirate"];
  net: bigint;
  vat: bigint;
  claimed_vat: bigint | null;
  original_document_number: string | null;
  credit_reason: string | null;
  corrects_period_start: string | null;
  original_currency: string | null;
  exchange_rate: string | null;
  description: string | null;
  source: VatDocumentSource;
  source_ref: string | null;
  status: VatDocument["status"];
  findings: DocumentFinding[];
  void_note: string | null;
  created_at: string;
  updated_at: string;
}

const money = (v: bigint) => toMoney(fils(BigInt(v)));

export function toVatDocument(r: DocRow): VatDocument {
  return { id: r.id, direction: r.direction, kind: r.kind,
    documentNumber: r.document_number, issueDate: r.issue_date,
    taxDate: r.tax_date, counterpartyName: r.counterparty_name,
    counterpartyTrn: r.counterparty_trn, categoryId: r.category_id,
    emirate: r.emirate, net: money(r.net), vat: money(r.vat),
    claimedVat: r.claimed_vat === null ? null : money(r.claimed_vat),
    originalDocumentNumber: r.original_document_number,
    creditReason: r.credit_reason,
    correctsPeriodStart: r.corrects_period_start,
    originalCurrency: r.original_currency, exchangeRate: r.exchange_rate,
    description: r.description, treatment: r.treatment, source: r.source,
    sourceRef: r.source_ref, status: r.status, findings: r.findings,
    counterpartyTin: r.counterparty_trn === null ? null
      : tinFromTrn(r.counterparty_trn),
    createdAt: r.created_at, voidNote: r.void_note };
}

export async function loadDocRow(tx: Db, companyId: string, id: string,
  lock = false): Promise<DocRow> {
  const [r] = await tx.query<DocRow>(
    `SELECT * FROM vat_documents WHERE company_id = $1 AND id = $2
     ${lock ? "FOR UPDATE" : ""}`, [companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

export async function loadVatDocument(tx: Db, companyId: string,
  id: string): Promise<VatDocument> {
  return toVatDocument(await loadDocRow(tx, companyId, id));
}

export interface DocQuery {
  direction?: "sale" | "purchase" | undefined;
  from?: string | undefined;
  to?: string | undefined;
  status?: "active" | "voided" | undefined;
  source?: VatDocumentSource | undefined;
  claimedVat?: "decided" | "undecided" | undefined;
}

function where(q: DocQuery): { sql: string; args: unknown[] } {
  const parts: string[] = [];
  const args: unknown[] = [];
  const add = (cond: string, v: unknown) => {
    args.push(v);
    parts.push(cond.replace("?", `$${args.length + 1}`));
  };
  if (q.direction !== undefined) add("direction = ?", q.direction);
  if (q.from !== undefined) add("tax_date >= ?", q.from);
  if (q.to !== undefined) add("tax_date <= ?", q.to);
  if (q.status !== undefined) add("status = ?", q.status);
  if (q.source !== undefined) add("source = ?", q.source);
  if (q.claimedVat === "decided") parts.push("claimed_vat IS NOT NULL");
  if (q.claimedVat === "undecided") {
    parts.push("direction = 'purchase' AND claimed_vat IS NULL");
  }
  return { sql: parts.map((p) => ` AND ${p}`).join(""), args };
}

export async function listVatDocuments(ctx: ReqCtx<unknown, DocQuery>)
  : Promise<{ items: VatDocument[] }> {
  const w = where(ctx.query);
  const rows = await ctx.tx.query<DocRow>(
    `SELECT * FROM vat_documents WHERE company_id = $1${w.sql}
     ORDER BY tax_date, created_at, id`, [ctx.tenant!.companyId,
      ...w.args]);
  return { items: rows.map(toVatDocument) };
}

/**
 * How an e-invoice holds the document: sent (outbound), matched, or a
 * purchase created from a received invoice (which may be voided).
 */
export async function linkOf(tx: Db, companyId: string,
  documentId: string): Promise<"outbound" | "matched" | "created" | null> {
  const [r] = await tx.query<{ direction: string; match_status: string }>(
    `SELECT direction, match_status FROM einvoices WHERE company_id = $1
     AND vat_document_id = $2 ORDER BY direction DESC LIMIT 1`,
  [companyId, documentId]);
  if (r === undefined) return null;
  if (r.direction === "outbound") return "outbound";
  return r.match_status === "created" ? "created" : "matched";
}

/** True when an e-invoice is linked (amounts frozen, no void). */
export async function isLinkedToEinvoice(tx: Db, companyId: string,
  documentId: string): Promise<boolean> {
  const rows = await tx.query(`SELECT 1 FROM einvoices
    WHERE company_id = $1 AND vat_document_id = $2`,
  [companyId, documentId]);
  return rows.length > 0;
}
