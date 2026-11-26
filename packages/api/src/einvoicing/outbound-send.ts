import { text, type EInvoice, type VatDocumentInput } from
  "@payroll/contract";
import { z } from "zod";
import { fils, participantIdFor } from "@payroll/engine";
import { toMoney } from "../db/money";
import { Reply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { auditOf, vatAudit } from "../tax/audit";
import { insertRow, prepare, type Prepared } from "../tax/ledger";
import { numberTaken } from "../tax/ledger-edit";
import { requireVatProfile, type VatProfile } from "../tax/profile";
import { loadEinvRow, toEInvoice, type EinvRow } from "./einvoice-read";
import type {
  EInvoiceProvider,
  OutboundEnvelope,
  ParticipantRef,
  SendResult,
} from "./provider";

type Ctx = ReqCtx<unknown, unknown, { id: string },
  { "idempotency-key": string }>;
const NO_ID = "00000000-0000-0000-0000-000000000000";
const SENDABLE = ["draft", "rejected", "failed"];

/** The company's own participant id (TRN, or a group member's TIN). */
export function ownParticipant(p: VatProfile): ParticipantRef {
  const scheme = participantIdFor(p.trn).scheme;
  if (!p.taxGroupMember) return participantIdFor(p.trn);
  if (p.einvoicingTin === null) {
    throw new ApiError("TAX_GROUP_TIN_NOT_USABLE");
  }
  return { scheme, id: p.einvoicingTin };
}

/** The sale document the send will add to the ledger. */
function saleOf(r: EinvRow): VatDocumentInput {
  const credit = r.type === "credit-note";
  return { direction: "sale", kind: credit ? "credit-note"
    : "tax-invoice", documentNumber: r.number, issueDate: r.issue_date,
  taxDate: r.transaction_date, counterpartyName: r.buyer.name,
  counterpartyTrn: r.buyer.trn, categoryId: r.category_id!,
  emirate: r.emirate, net: toMoney(fils(BigInt(r.net))),
  vat: toMoney(fils(BigInt(r.vat))), claimedVat: null,
  ...(credit ? { originalDocumentNumber: r.preceding_number!,
    creditReason: r.credit_reason! } : {}) };
}

/**
 * Every refusal runs here, before the provider call: the request's
 * one transaction would roll back an error thrown after it.
 */
async function precheck(ctx: Ctx, profile: VatProfile, r: EinvRow) {
  const c = ctx.tenant!.companyId;
  if (r.direction !== "outbound" || !SENDABLE.includes(r.status)) {
    throw new ApiError("EINVOICE_NOT_DRAFT");
  }
  if (r.buyer.trn === null) {
    throw new ApiError("EINVOICE_BUYER_NO_PARTICIPANT");
  }
  const sender = ownParticipant(profile);
  const p = await prepare(ctx.tx, c, profile, saleOf(r));
  if (await numberTaken(ctx.tx, c, NO_ID, p.d)) {
    throw new ApiError("VAT_DOCUMENT_DUPLICATE");
  }
  return { sender, receiver: participantIdFor(r.buyer.trn), p };
}

/** An acceptance whose other fields could not be read (re-review N2). */
type Malformed = { kind: "accepted"; messageId: string | null;
  taxDataReported: null; malformed: true };
type Outcome = SendResult | Malformed | { kind: "invalid" };

const MessageId = text(1, 200);

/**
 * The provider said `accepted`, so it may have issued the invoice: it
 * is recorded as accepted (sale document created), never `failed`.
 */
function malformedAcceptance(raw: unknown): Malformed | null {
  if (raw === null || typeof raw !== "object" ||
    (raw as { kind?: unknown }).kind !== "accepted") return null;
  const id = MessageId.safeParse((raw as { messageId?: unknown }).messageId);
  return { kind: "accepted", messageId: id.success ? id.data : null,
    taxDataReported: null, malformed: true };
}

/** The provider's answer, parsed strictly before anything is written. */
const ProviderResult = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("accepted"), messageId: text(1, 200),
    taxDataReported: z.boolean().nullable() }),
  z.object({ kind: z.literal("rejected"), errors: z.array(z.object({
    code: text(1, 100), message: text(0, 300) })).max(50) }),
  z.object({ kind: z.literal("unavailable") }),
]);

/**
 * A provider that throws (other than our own 409) is unavailable; an
 * answer outside the schema is invalid and stored as a code only.
 */
async function call(provider: EInvoiceProvider, e: OutboundEnvelope)
  : Promise<Outcome> {
  let raw: unknown;
  try {
    raw = await provider.send(e);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    return { kind: "unavailable" };
  }
  const r = ProviderResult.safeParse(raw);
  if (r.success) return r.data;
  return malformedAcceptance(raw) ?? { kind: "invalid" };
}

function errorsOf(out: Outcome) {
  if (out.kind === "rejected") return out.errors;
  if (out.kind === "unavailable") return [{ code: "PROVIDER_UNAVAILABLE",
    message: "The provider did not answer; send again later" }];
  if ("malformed" in out) return [{ code: "PROVIDER_RESPONSE_MALFORMED",
    message: "The provider accepted the invoice but part of its answer " +
      "could not be read; check with the provider before raising a new " +
      "invoice" }];
  if (out.kind === "invalid") return [{ code: "PROVIDER_RESPONSE_INVALID",
    message: "The provider's answer could not be read; the provider may " +
      "have issued it, so check with the provider before raising a new " +
      "invoice" }];
  return [];
}


async function record(ctx: Ctx, r: EinvRow, revision: number,
  out: Outcome, p: Prepared): Promise<void> {
  const c = ctx.tenant!.companyId;
  let docId: string | null = null;
  if (out.kind === "accepted") {
    docId = ctx.deps.newId();
    if (!await insertRow(ctx, docId, p, "einvoice-sent", r.id)) docId = null;
  }
  // Accepted but no sale document (a number taken despite the dry run
  // under the lock): never silent (review M4).
  const errors = out.kind === "accepted" && docId === null
    ? [{ code: "LEDGER_DOCUMENT_NOT_CREATED", message: "Accepted by the " +
      "provider, but the sale document could not be added; add it by " +
      "hand" }] : errorsOf(out);
  const status = { accepted: "accepted", rejected: "rejected",
    unavailable: "failed", invalid: "failed" }[out.kind];
  await ctx.tx.query(`UPDATE einvoices SET status = $3, revision = $4,
      provider_message_id = $5, tax_data_reported = $6,
      provider_errors = $7, vat_document_id = $8, updated_at = $9,
      accepted_at = CASE WHEN $3 = 'accepted' THEN $9::timestamptz END
    WHERE company_id = $1 AND id = $2`, [c, r.id, status, revision,
    out.kind === "accepted" ? out.messageId : null,
    out.kind === "accepted" ? out.taxDataReported : null,
    JSON.stringify(errors), docId, ctx.deps.now().toISOString()]);
  if (docId !== null) {
    await vatAudit(ctx.tx, auditOf(ctx, "vat.document.created",
      "vat-document", docId, {}));
  }
}

async function replay(ctx: Ctx, id: string, key: string) {
  const [s] = await ctx.tx.query<{ einvoice_id: string;
    result: EInvoice }>(`SELECT einvoice_id, result FROM einvoice_sends
    WHERE company_id = $1 AND idempotency_key = $2`,
  [ctx.tenant!.companyId, key]);
  if (s === undefined) return null;
  if (s.einvoice_id !== id) throw new ApiError("IDEMPOTENCY_KEY_REUSED");
  return new Reply(200, s.result);
}

/**
 * One provider send per key: the profile row is locked first (every
 * VAT write takes it), so a concurrent retry with the same key waits
 * and gets the stored result. A resend after `rejected` is a new
 * revision; after `failed` the same revision key is reused, so a
 * call that landed despite a timeout is deduplicated by the provider.
 */
export async function sendOutbound(ctx: Ctx): Promise<EInvoice | Reply> {
  const c = ctx.tenant!.companyId;
  const key = ctx.headers["idempotency-key"];
  const found = await loadEinvRow(ctx.tx, c, ctx.params.id);
  const profile = await requireVatProfile(ctx.tx, c, true);
  const r = await loadEinvRow(ctx.tx, c, found.id, true);
  const prior = await replay(ctx, r.id, key);
  if (prior !== null) return prior;
  const { sender, receiver, p } = await precheck(ctx, profile, r);
  const revision = r.status === "rejected" ? r.revision + 1 : r.revision;
  const envelope = { idempotencyKey: `${r.id}:${revision}`, sender,
    receiver, document: canonicalOf(r) };
  const out = await call(ctx.deps.einvoiceProvider, envelope);
  await record(ctx, r, revision, out, p);
  const view = toEInvoice(await loadEinvRow(ctx.tx, c, r.id));
  await ctx.tx.query(`INSERT INTO einvoice_sends (company_id,
      idempotency_key, einvoice_id, request_key, result, created_at)
    VALUES ($1, $2, $3, $4, $5, $6)`, [c, key, r.id,
    envelope.idempotencyKey, JSON.stringify(view),
    ctx.deps.now().toISOString()]);
  await vatAudit(ctx.tx, auditOf(ctx, "einvoice.sent", "einvoice", r.id,
    { status: view.status, revision }));
  return view;
}

function canonicalOf(r: EinvRow) {
  const v = toEInvoice(r);
  return { type: v.type, number: v.number, issueDate: v.issueDate,
    transactionDate: v.transactionDate, currency: "AED" as const,
    supplier: v.supplier, buyer: v.buyer, lines: v.lines,
    totals: v.totals, precedingInvoiceNumber: v.precedingInvoiceNumber,
    creditReason: v.creditReason };
}
