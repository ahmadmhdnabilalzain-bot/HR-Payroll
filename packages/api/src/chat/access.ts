import type { ChatChannel } from "@payroll/contract";
import { assistAudit } from "../assist/audit";
import type { AuditData } from "../audit/audit";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";

export interface ChannelRow {
  id: string;
  kind: ChatChannel["kind"];
  name: string | null;
  topic: string | null;
  dm_key: string | null;
  archived: boolean;
  created_by: string;
  created_at: string;
}

export async function isMember(tx: Db, companyId: string, channelId: string,
  userId: string): Promise<boolean> {
  const r = await tx.query(
    `SELECT 1 FROM chat_members WHERE company_id = $1 AND channel_id = $2
       AND user_id = $3 AND left_at IS NULL`, [companyId, channelId, userId]);
  return r.length > 0;
}

/**
 * Public channels: any member of the company. Private channels and
 * DMs: their members only; owner and hr get no exception (Ruling 30).
 */
export async function canRead(tx: Db, companyId: string, userId: string,
  ch: ChannelRow): Promise<boolean> {
  if (ch.kind === "public") return true;
  return isMember(tx, companyId, ch.id, userId);
}

export async function loadChannelRow(tx: Db, companyId: string, id: string,
  lock = false): Promise<ChannelRow> {
  const [r] = await tx.query<ChannelRow>(
    `SELECT * FROM chat_channels WHERE company_id = $1 AND id = $2
     ${lock ? "FOR UPDATE" : ""}`, [companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

/** A channel the caller may read, else 404 (never 403). */
export async function readable(ctx: ReqCtx, id: string, lock = false)
  : Promise<ChannelRow> {
  const c = ctx.tenant!.companyId;
  const ch = await loadChannelRow(ctx.tx, c, id, lock);
  if (!await canRead(ctx.tx, c, ctx.user!.id, ch)) {
    throw new ApiError("NOT_FOUND");
  }
  return ch;
}

/** Who may read a channel now (the hub's audience for a cursor). */
export async function readersOf(tx: Db, companyId: string, ch: ChannelRow)
  : Promise<string[]> {
  const rows = ch.kind === "public"
    ? await tx.query<{ user_id: string }>(
      `SELECT user_id FROM memberships WHERE company_id = $1
         AND revoked_at IS NULL ORDER BY user_id`, [companyId])
    : await tx.query<{ user_id: string }>(
      `SELECT user_id FROM chat_members WHERE company_id = $1
         AND channel_id = $2 AND left_at IS NULL ORDER BY user_id`,
      [companyId, ch.id]);
  return rows.map((r) => r.user_id);
}

export async function chatAudit(ctx: ReqCtx, action: string,
  entityType: string, id: string, data: AuditData): Promise<void> {
  await assistAudit(ctx.tx, { companyId: ctx.tenant!.companyId,
    at: ctx.deps.now().toISOString(), actorUserId: ctx.user!.id, action,
    entityType, entityId: id, data });
}
