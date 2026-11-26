import type {
  ChannelCreate,
  ChannelUpdate,
  ChatChannel,
} from "@payroll/contract";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import {
  canRead,
  chatAudit,
  isMember,
  loadChannelRow,
  readable,
  type ChannelRow,
} from "./access";
import { recordEvent } from "./events";
import { requireChat } from "./settings";

type IdCtx<B = unknown> = ReqCtx<B, unknown, { id: string }>;

export async function toChannel(ctx: ReqCtx, r: ChannelRow)
  : Promise<ChatChannel> {
  const c = ctx.tenant!.companyId;
  const [n] = await ctx.tx.query<{ members: number; last: number | null }>(
    `SELECT (SELECT count(*) FROM chat_members WHERE company_id = $1
         AND channel_id = $2 AND left_at IS NULL)::int AS members,
       (SELECT max(seq) FROM chat_messages WHERE company_id = $1
         AND channel_id = $2)::int AS last`, [c, r.id]);
  return { id: r.id, kind: r.kind, name: r.name, topic: r.topic,
    memberCount: n!.members, isMember: await isMember(ctx.tx, c, r.id,
      ctx.user!.id), archived: r.archived, lastSeq: n!.last ?? 0,
    createdBy: r.created_by, createdAt: r.created_at };
}

/** Company members among `ids` (never another company's users). */
async function companyUsers(tx: Db, c: string, ids: string[])
  : Promise<string[]> {
  if (ids.length === 0) return [];
  const rows = await tx.query<{ user_id: string }>(
    `SELECT user_id FROM memberships WHERE company_id = $1
       AND revoked_at IS NULL AND user_id = ANY($2::uuid[])`,
    [c, `{${ids.join(",")}}`]);
  return rows.map((r) => r.user_id);
}

export async function addMember(ctx: ReqCtx, ch: ChannelRow,
  userId: string, audit = true): Promise<void> {
  const c = ctx.tenant!.companyId;
  const r = await ctx.tx.query(
    `INSERT INTO chat_members (company_id, channel_id, user_id, joined_at)
     VALUES ($1, $2, $3, $4) ON CONFLICT (channel_id, user_id)
     DO UPDATE SET left_at = NULL, joined_at = EXCLUDED.joined_at
       WHERE chat_members.left_at IS NOT NULL RETURNING 1`,
    [c, ch.id, userId, ctx.deps.now().toISOString()]);
  if (r.length === 0) return;
  await recordEvent(ctx, ch, "member-added", null);
  if (audit) await chatAudit(ctx, "chat.member-added", "chat-channel",
    ch.id, { channelId: ch.id, memberUserId: userId });
}

export async function listChannels(ctx: ReqCtx)
  : Promise<{ items: ChatChannel[] }> {
  const c = ctx.tenant!.companyId;
  const rows = await ctx.tx.query<ChannelRow>(
    "SELECT * FROM chat_channels WHERE company_id = $1 ORDER BY created_at, id",
    [c]);
  const out: ChatChannel[] = [];
  for (const r of rows) {
    if (await canRead(ctx.tx, c, ctx.user!.id, r)) {
      out.push(await toChannel(ctx, r));
    }
  }
  return { items: out };
}

async function nameFree(ctx: ReqCtx, name: string, self: string | null) {
  const r = await ctx.tx.query(
    `SELECT 1 FROM chat_channels WHERE company_id = $1 AND name = $2
       AND id IS DISTINCT FROM $3`, [ctx.tenant!.companyId, name, self]);
  if (r.length > 0) throw new ApiError("CHANNEL_NAME_TAKEN");
}

export async function createChannel(ctx: ReqCtx<ChannelCreate>)
  : Promise<ChatChannel> {
  await requireChat(ctx);
  await nameFree(ctx, ctx.body.name, null);
  const c = ctx.tenant!.companyId;
  const id = ctx.deps.newId();
  const [row] = await ctx.tx.query<ChannelRow>(
    `INSERT INTO chat_channels (id, company_id, kind, name, topic,
       created_by, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`, [id, c, ctx.body.kind, ctx.body.name,
      ctx.body.topic ?? null, ctx.user!.id, ctx.deps.now().toISOString()]);
  await chatAudit(ctx, "chat.channel-created", "chat-channel", id,
    { channelId: id });
  const users = [ctx.user!.id, ...await companyUsers(ctx.tx, c,
    ctx.body.memberUserIds ?? [])];
  for (const u of [...new Set(users)]) await addMember(ctx, row!, u, false);
  return toChannel(ctx, row!);
}

export const getChannel = async (ctx: IdCtx) =>
  toChannel(ctx, await readable(ctx, ctx.params.id));

/** Creator, owner or hr; DMs cannot be renamed. */
function mayManage(ctx: ReqCtx, ch: ChannelRow): void {
  const role = ctx.tenant!.role;
  if (ch.kind === "dm" || (ch.created_by !== ctx.user!.id &&
    role !== "owner" && role !== "hr")) throw new ApiError("FORBIDDEN");
}

export async function updateChannel(ctx: IdCtx<ChannelUpdate>)
  : Promise<ChatChannel> {
  const ch = await readable(ctx, ctx.params.id, true);
  mayManage(ctx, ch);
  const b = ctx.body;
  if (b.name !== undefined) await nameFree(ctx, b.name, ch.id);
  const [row] = await ctx.tx.query<ChannelRow>(
    `UPDATE chat_channels SET name = $3, topic = $4, archived = $5
     WHERE company_id = $1 AND id = $2 RETURNING *`,
    [ctx.tenant!.companyId, ch.id, b.name ?? ch.name, b.topic ?? ch.topic,
      b.archived ?? ch.archived]);
  await recordEvent(ctx, row!, "channel-updated", null);
  await chatAudit(ctx, "chat.channel-updated", "chat-channel", ch.id,
    { channelId: ch.id, changed: Object.keys(b).sort() });
  return toChannel(ctx, row!);
}

export async function joinChannel(ctx: IdCtx): Promise<ChatChannel> {
  const ch = await readable(ctx, ctx.params.id);
  if (ch.kind !== "public") throw new ApiError("NOT_FOUND");
  await addMember(ctx, ch, ctx.user!.id);
  return toChannel(ctx, ch);
}

async function removeMember(ctx: ReqCtx, ch: ChannelRow, userId: string) {
  const c = ctx.tenant!.companyId;
  // Memberships end by a mark, never a delete (no DELETE grant).
  const r = await ctx.tx.query(
    `UPDATE chat_members SET left_at = $4
     WHERE company_id = $1 AND channel_id = $2 AND user_id = $3
       AND left_at IS NULL RETURNING 1`,
    [c, ch.id, userId, ctx.deps.now().toISOString()]);
  if (r.length === 0) throw new ApiError("NOT_FOUND");
  await recordEvent(ctx, ch, "member-removed", null);
  await chatAudit(ctx, "chat.member-removed", "chat-channel", ch.id,
    { channelId: ch.id, memberUserId: userId });
}

export async function leaveChannel(ctx: IdCtx): Promise<ChatChannel> {
  const ch = await readable(ctx, ctx.params.id);
  if (ch.kind === "dm") throw new ApiError("FORBIDDEN");
  await removeMember(ctx, ch, ctx.user!.id);
  return toChannel(ctx, ch);
}

export async function addMembers(ctx: IdCtx<{ userIds: string[] }>)
  : Promise<ChatChannel> {
  const ch = await readable(ctx, ctx.params.id);
  if (ch.kind === "dm") throw new ApiError("FORBIDDEN");
  if (ch.kind === "private" && !await isMember(ctx.tx,
    ctx.tenant!.companyId, ch.id, ctx.user!.id)) {
    throw new ApiError("NOT_FOUND");
  }
  for (const u of await companyUsers(ctx.tx, ctx.tenant!.companyId,
    ctx.body.userIds)) await addMember(ctx, ch, u);
  return toChannel(ctx, ch);
}

export async function removeChannelMember(ctx: ReqCtx<unknown, unknown,
  { id: string; userId: string }>): Promise<ChatChannel> {
  const ch = await readable(ctx, ctx.params.id);
  mayManage(ctx, ch);
  await removeMember(ctx, ch, ctx.params.userId);
  return toChannel(ctx, ch);
}

export { loadChannelRow };
