import type { EInvoiceCanonical, SyncResult } from "@payroll/contract";
import { SAFE_TEXT } from "@payroll/contract";
import { z } from "zod";
import { canonicalJson, sha256Hex } from "../audit/canonical";
import { parseAed, tinFromTrn } from "@payroll/engine";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { auditOf, vatAudit } from "../tax/audit";
import { requireVatProfile } from "../tax/profile";
import { dubaiDate } from "../time/dubai";
import { parseInbound, receivedLineProblems } from "./check";
import { loadEinvRow } from "./einvoice-read";
import { suggestionsOf } from "./matching";
import { ownParticipant } from "./outbound-send";
import {
  INBOUND_MAX_BYTES,
  INBOUND_PER_SYNC,
  type EInvoiceProvider,
  type InboundMessage,
  type ParticipantRef,
} from "./provider";

type Ctx = ReqCtx<unknown, unknown, unknown, unknown>;

const PLACEHOLDER = { name: "(unreadable)", trn: null,
  tradeLicenceNumber: null, address: { line1: "(unreadable)",
    city: "(unreadable)", emirate: null, country: "AE" } };

const INSERT = `INSERT INTO einvoices (id, company_id, direction, type,
    number, issue_date, transaction_date, supplier, buyer, lines, net, vat,
    gross, preceding_number, credit_reason, status, revision,
    provider_message_id, provider_errors, match_status, raw_errors,
    created_by, created_at, updated_at)
  VALUES ($1, $2, 'inbound', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12,
    $13, $14, $15, 1, $16, '[]', $17, $18, $19, $20, $20)
  ON CONFLICT (company_id, provider_message_id) WHERE direction = 'inbound'
  DO NOTHING RETURNING id`;

function receivedValues(d: EInvoiceCanonical): unknown[] {
  return [d.type, d.number, d.issueDate, d.transactionDate,
    JSON.stringify(d.supplier), JSON.stringify(d.buyer),
    JSON.stringify(d.lines), String(parseAed(d.totals.net)),
    String(parseAed(d.totals.vat)), String(parseAed(d.totals.gross)),
    d.precedingInvoiceNumber, d.creditReason, "received"];
}

/** No payload is kept for an unreadable message: codes only. */
function unreadableValues(today: string): unknown[] {
  const p = JSON.stringify(PLACEHOLDER);
  return ["invoice", "(unreadable)", today, today, p, p, "[]", "0", "0",
    "0", null, null, "unreadable"];
}

/** An exact suggestion marks the invoice `suggested`; never applied. */
async function markSuggested(ctx: Ctx, id: string): Promise<void> {
  const c = ctx.tenant!.companyId;
  const r = await loadEinvRow(ctx.tx, c, id);
  const s = await suggestionsOf(ctx.tx, c, r);
  if (!s.some((x) => x.rank === "exact")) return;
  await ctx.tx.query(`UPDATE einvoices SET match_status = 'suggested'
    WHERE company_id = $1 AND id = $2`, [c, id]);
}

type Outcome = "received" | "duplicate" | "unreadable" | "foreign";

/**
 * An id the database cannot store becomes a fingerprint of the whole
 * element, so two different bad elements never share one (re-review
 * N11). An element that cannot be encoded (only possible in-process)
 * falls back to a fixed fingerprint.
 */
function fingerprint(element: unknown): string {
  let text: string;
  try {
    text = canonicalJson(element === undefined ? null : element);
  } catch {
    text = "(not encodable)";
  }
  return `invalid-id:${sha256Hex(text)}`;
}

function messageIdOf(element: unknown): string | null {
  if (element === null || typeof element !== "object") return null;
  const raw = (element as { messageId?: unknown }).messageId;
  return typeof raw === "string" && raw.length >= 1 && raw.length <= 200 &&
    SAFE_TEXT.test(raw) ? raw : null;
}

/** One element; nothing in it may throw, or the cursor would stick. */
async function storeOne(ctx: Ctx, element: unknown,
  ownTins: readonly string[]): Promise<Outcome> {
  const raw = messageIdOf(element);
  const idOk = raw !== null;
  const id = raw ?? fingerprint(element);
  const parsed = idOk
    ? parseInbound((element as InboundMessage).payload, INBOUND_MAX_BYTES,
      ownTins)
    : { ok: false as const, codes: ["MESSAGE_ID_INVALID"] };
  if (parsed.ok === "foreign") return "foreign";
  const values = parsed.ok ? receivedValues(parsed.doc)
    : unreadableValues(dubaiDate(ctx.deps.now()));
  const rows = await ctx.tx.query(INSERT, [ctx.deps.newId(),
    ctx.tenant!.companyId, ...values, id,
    parsed.ok ? "unmatched" : null,
    JSON.stringify(parsed.ok ? receivedLineProblems(parsed.doc)
      : parsed.codes), ctx.user!.id,
    ctx.deps.now().toISOString()]);
  if (rows.length === 0) return "duplicate";
  if (!parsed.ok) return "unreadable";
  await markSuggested(ctx, (rows[0] as { id: string }).id);
  return "received";
}

/** Strict: anything else leaves the stored state alone (N6). */
const StatusAnswer = z.object({ taxDataReported: z.boolean().nullable() })
  .strict();

interface Refresh { updated: number; invalid: boolean }

async function refreshReported(tx: Db, companyId: string,
  provider: EInvoiceProvider, me: ParticipantRef): Promise<Refresh> {
  const rows = await tx.query<{ id: string; provider_message_id: string }>(
    `SELECT id, provider_message_id FROM einvoices WHERE company_id = $1
     AND direction = 'outbound' AND status = 'accepted'
     AND tax_data_reported IS NULL ORDER BY id`, [companyId]);
  const out: Refresh = { updated: 0, invalid: false };
  for (const r of rows) {
    let answer: unknown;
    try {
      answer = await provider.status(me, r.provider_message_id);
    } catch {
      continue;
    }
    const s = StatusAnswer.safeParse(answer);
    if (!s.success) {
      out.invalid = true;
      continue;
    }
    if (s.data.taxDataReported === null) continue;
    await tx.query(`UPDATE einvoices SET tax_data_reported = $3
      WHERE company_id = $1 AND id = $2`,
    [companyId, r.id, s.data.taxDataReported]);
    out.updated += 1;
  }
  return out;
}

interface Page { list: unknown[]; stalled: boolean; moved: boolean }

const cursorOk = (next: unknown) => next === null ||
  (typeof next === "string" && next.length >= 1 && next.length <= 500 &&
    SAFE_TEXT.test(next));

/**
 * Moves the cursor, or, when it cannot move, keeps it and marks the
 * company stalled so readiness shows it (re-review N5).
 */
async function saveCursor(ctx: Ctx, next: string | null | undefined) {
  const c = ctx.tenant!.companyId;
  const now = ctx.deps.now().toISOString();
  if (next === undefined) {
    await ctx.tx.query(`INSERT INTO einvoice_cursor (company_id, cursor,
        stalled_at, updated_at) VALUES ($1, NULL, $2, $2)
      ON CONFLICT (company_id) DO UPDATE SET stalled_at = $2,
        updated_at = $2`, [c, now]);
    return;
  }
  await ctx.tx.query(`INSERT INTO einvoice_cursor (company_id, cursor,
      stalled_at, updated_at) VALUES ($1, $2, NULL, $3)
    ON CONFLICT (company_id)
    DO UPDATE SET cursor = $2, stalled_at = NULL, updated_at = $3`,
  [c, next, now]);
}

/** null: the provider's list could not be read (re-review N3). */
async function messages(ctx: Ctx, me: ParticipantRef):
  Promise<Page | null> {
  const c = ctx.tenant!.companyId;
  const [cur] = await ctx.tx.query<{ cursor: string | null }>(
    "SELECT cursor FROM einvoice_cursor WHERE company_id = $1", [c]);
  const old = cur?.cursor ?? null;
  const got = await ctx.deps.einvoiceProvider.fetchInbound(me, old,
    INBOUND_PER_SYNC);
  if (got === null || typeof got !== "object" ||
    !Array.isArray(got.messages)) return null;
  const list: unknown[] = got.messages;
  // More than asked for: take the first ones and keep the old cursor,
  // so nothing is skipped (review M5), but say so (N5).
  const capped = list.length > INBOUND_PER_SYNC;
  const next: unknown = got.cursor;
  const stalled = capped || !cursorOk(next);
  await saveCursor(ctx, stalled ? undefined : next as string | null);
  return { list: list.slice(0, INBOUND_PER_SYNC), stalled,
    moved: !stalled && next !== old };
}

/** A full page that only repeated what is stored, cursor unmoved. */
async function repeatedPage(ctx: Ctx, out: SyncResult, page: Page)
  : Promise<boolean> {
  if (page.moved || out.duplicates < INBOUND_PER_SYNC) return false;
  await saveCursor(ctx, undefined);
  return true;
}

/**
 * Pull-based (Ruling 27): this company's messages from the stored
 * cursor; one row per provider message id; then refresh the FTA
 * reporting flag of accepted outbound invoices.
 */
export async function syncInbound(ctx: Ctx): Promise<SyncResult> {
  const c = ctx.tenant!.companyId;
  const profile = await requireVatProfile(ctx.tx, c, true);
  let me: ParticipantRef;
  try {
    me = ownParticipant(profile);
  } catch {
    throw new ApiError("TAX_PROFILE_INCOMPLETE", undefined,
      { missing: ["einvoicingTin"] });
  }
  const out: SyncResult = { received: 0, duplicates: 0, unreadable: 0,
    foreign: 0, statusUpdates: 0, problems: [] };
  const page = await messages(ctx, me);
  // A provider failure: nothing stored, cursor kept, nothing audited.
  if (page === null) {
    return { ...out, problems: ["PROVIDER_RESPONSE_INVALID"] };
  }
  for (const m of page.list) {
    const o = await storeOne(ctx, m, [me.id, tinFromTrn(profile.trn)]);
    if (o === "duplicate") out.duplicates += 1;
    else out[o] += 1;
  }
  if (page.stalled || await repeatedPage(ctx, out, page)) {
    out.problems.push("SYNC_STALLED");
  }
  const refresh = await refreshReported(ctx.tx, c,
    ctx.deps.einvoiceProvider, me);
  out.statusUpdates = refresh.updated;
  if (refresh.invalid) out.problems.push("PROVIDER_STATUS_INVALID");
  await vatAudit(ctx.tx, auditOf(ctx, "einvoice.received", "einvoice",
    null, { received: out.received, duplicates: out.duplicates,
      unreadable: out.unreadable,
      ...out.problems.length > 0 ? { syncProblems: out.problems } : {} }));
  return out;
}
