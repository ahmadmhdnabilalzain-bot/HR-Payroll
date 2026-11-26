import type { ChatChannel } from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { chatAudit, type ChannelRow } from "./access";
import { addMember, toChannel } from "./channels";
import { requireChat } from "./settings";

/**
 * POST /v1/chat/dms: the one direct-message channel of two company
 * members (dm_key = both ids sorted), created on first use; always 200.
 */
export async function openDm(ctx: ReqCtx<{ userId: string }>)
  : Promise<ChatChannel> {
  const s = await requireChat(ctx);
  if (!s.allowDms) throw new ApiError("DMS_DISABLED");
  const c = ctx.tenant!.companyId;
  const other = ctx.body.userId;
  const [m] = await ctx.tx.query(
    `SELECT 1 FROM memberships WHERE company_id = $1 AND user_id = $2
       AND revoked_at IS NULL`, [c, other]);
  if (m === undefined || other === ctx.user!.id) {
    throw new ApiError("NOT_FOUND");
  }
  const key = [ctx.user!.id, other].sort().join(":");
  const [found] = await ctx.tx.query<ChannelRow>(
    "SELECT * FROM chat_channels WHERE company_id = $1 AND dm_key = $2",
    [c, key]);
  if (found !== undefined) return toChannel(ctx, found);
  const id = ctx.deps.newId();
  const [row] = await ctx.tx.query<ChannelRow>(
    `INSERT INTO chat_channels (id, company_id, kind, dm_key, created_by,
       created_at) VALUES ($1, $2, 'dm', $3, $4, $5) RETURNING *`,
    [id, c, key, ctx.user!.id, ctx.deps.now().toISOString()]);
  await chatAudit(ctx, "chat.channel-created", "chat-channel", id,
    { channelId: id });
  for (const u of [ctx.user!.id, other]) await addMember(ctx, row!, u, false);
  return toChannel(ctx, row!);
}
