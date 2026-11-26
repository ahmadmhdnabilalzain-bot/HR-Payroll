import type { ChatMessage, ModerationItem } from "@payroll/contract";
import { companyKey } from "../files/files";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import {
  canRead,
  chatAudit,
  loadChannelRow,
  readable,
} from "./access";
import { recordEvent } from "./events";
import { bodyAad, loadMessage, messageView } from "./message-rows";

type IdCtx<B = unknown> = ReqCtx<B, unknown, { id: string }>;

interface ReportRow {
  id: string;
  message_id: string;
  channel_id: string;
  reported_by: string;
  reporter_name: string;
  reason: string;
  snapshot_enc: string | null;
  status: ModerationItem["status"];
  created_at: string;
  decided_by: string | null;
}

const snapAad = (c: string, id: string) => `${c}:chat_reports:snapshot:${id}`;

const SELECT = `SELECT r.*, coalesce(u.display_name, '') AS reporter_name
  FROM chat_reports r LEFT JOIN users u ON u.id = r.reported_by`;

async function toItem(ctx: ReqCtx, r: ReportRow): Promise<ModerationItem> {
  const key = await companyKey(ctx);
  const c = ctx.tenant!.companyId;
  return { id: r.id, messageId: r.message_id, channelId: r.channel_id,
    reportedBy: { userId: r.reported_by, displayName: r.reporter_name },
    reason: r.reason, snapshot: r.snapshot_enc === null ? ""
      : key.decrypt(snapAad(c, r.id), r.snapshot_enc),
    status: r.status, createdAt: r.created_at, decidedBy: r.decided_by };
}

async function loadReport(ctx: ReqCtx, id: string): Promise<ReportRow> {
  const [r] = await ctx.tx.query<ReportRow>(`${SELECT}
    WHERE r.company_id = $1 AND r.id = $2`, [ctx.tenant!.companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

/** Any reader may report; the body is kept as it was at report time. */
export async function reportMessage(ctx: IdCtx<{ reason: string }>)
  : Promise<ModerationItem> {
  const m = await loadMessage(ctx, ctx.params.id);
  await readable(ctx, m.channel_id);
  const c = ctx.tenant!.companyId;
  const key = await companyKey(ctx);
  const body = m.body_enc === null ? "" : key.decrypt(bodyAad(c, m.id),
    m.body_enc);
  const id = ctx.deps.newId();
  await ctx.tx.query(
    `INSERT INTO chat_reports (id, company_id, message_id, channel_id,
       reported_by, reason, snapshot_enc, status, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'open', $8)`,
    [id, c, m.id, m.channel_id, ctx.user!.id, ctx.body.reason,
      key.encrypt(snapAad(c, id), body), ctx.deps.now().toISOString()]);
  await chatAudit(ctx, "chat.report-filed", "chat-message", m.id,
    { reportId: id, messageId: m.id });
  return toItem(ctx, await loadReport(ctx, id));
}

/** Open reports with snapshots (owner, hr); each listing is audited. */
export async function listModeration(ctx: ReqCtx)
  : Promise<{ items: ModerationItem[] }> {
  const rows = await ctx.tx.query<ReportRow>(`${SELECT}
    WHERE r.company_id = $1 AND r.status = 'open'
    ORDER BY r.created_at, r.id`, [ctx.tenant!.companyId]);
  await chatAudit(ctx, "chat.reports-viewed", "company",
    ctx.tenant!.companyId, { count: rows.length });
  const out: ModerationItem[] = [];
  for (const r of rows) out.push(await toItem(ctx, r));
  return { items: out };
}

/**
 * Hide (owner, hr): allowed on a message the caller can read, or one
 * with an open report (the only admin path into a private channel or
 * DM, Ruling 30); other messages there stay 404.
 */
export async function hideMessage(ctx: IdCtx<{ reason: string }>)
  : Promise<ChatMessage> {
  const c = ctx.tenant!.companyId;
  const m = await loadMessage(ctx, ctx.params.id, true);
  const ch = await loadChannelRow(ctx.tx, c, m.channel_id);
  const open = await ctx.tx.query(
    `SELECT 1 FROM chat_reports WHERE company_id = $1 AND message_id = $2
       AND status = 'open'`, [c, m.id]);
  if (!await canRead(ctx.tx, c, ctx.user!.id, ch) && open.length === 0) {
    throw new ApiError("NOT_FOUND");
  }
  await ctx.tx.query(
    `UPDATE chat_messages SET body_enc = NULL, state = 'hidden',
       files = '[]' WHERE company_id = $1 AND id = $2`, [c, m.id]);
  await ctx.tx.query(
    `UPDATE chat_reports SET status = 'hidden', decided_by = $3,
       decided_at = $4 WHERE company_id = $1 AND message_id = $2
       AND status = 'open'`,
    [c, m.id, ctx.user!.id, ctx.deps.now().toISOString()]);
  await recordEvent(ctx, ch, "hide", m.id);
  await chatAudit(ctx, "chat.message-hidden", "chat-message", m.id,
    { messageId: m.id });
  return messageView(ctx, await loadMessage(ctx, m.id));
}

export async function dismissReport(ctx: IdCtx): Promise<ModerationItem> {
  const r = await loadReport(ctx, ctx.params.id);
  if (r.status !== "open") throw new ApiError("NOT_FOUND");
  await ctx.tx.query(
    `UPDATE chat_reports SET status = 'dismissed', decided_by = $3,
       decided_at = $4 WHERE company_id = $1 AND id = $2`,
    [ctx.tenant!.companyId, r.id, ctx.user!.id,
      ctx.deps.now().toISOString()]);
  await chatAudit(ctx, "chat.report-dismissed", "chat-message",
    r.message_id, { reportId: r.id, messageId: r.message_id });
  return toItem(ctx, await loadReport(ctx, r.id));
}
