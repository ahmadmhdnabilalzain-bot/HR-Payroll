import {
  CHAT_RATE,
  type ChatMessage,
  type MessageCreate,
} from "@payroll/contract";
import { consumeRate } from "../channels/rate";
import { emitEvent } from "../channels/events";
import { eventCtx } from "../channels/notify";
import { companyKey } from "../files/files";
import { Refuse, Reply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { isMember, readable, type ChannelRow } from "./access";
import { addMember } from "./channels";
import { nextSeq, recordEvent } from "./events";
import { attachFiles } from "./files";
import { parseMentions } from "./mentions";
import {
  loadMessage,
  MESSAGE_SELECT,
  messageView,
  sealBody,
  toMessage,
  type MessageRow,
} from "./message-rows";
import { requireChat } from "./settings";

type IdCtx<B = unknown, Q = unknown> = ReqCtx<B, Q, { id: string }>;

export async function listMessages(ctx: IdCtx<unknown, { before?: number;
  after?: number; limit?: number }>): Promise<{ items: ChatMessage[] }> {
  const ch = await readable(ctx, ctx.params.id);
  const q = ctx.query;
  const c = ctx.tenant!.companyId;
  const rows = await ctx.tx.query<MessageRow>(
    `${MESSAGE_SELECT} WHERE m.company_id = $1 AND m.channel_id = $2
       AND ($3::bigint IS NULL OR m.seq < $3)
       AND ($4::bigint IS NULL OR m.seq > $4)
     ORDER BY m.seq DESC LIMIT $5`,
    [c, ch.id, q.before ?? null, q.after ?? null, q.limit ?? 50]);
  const key = await companyKey(ctx);
  return { items: rows.reverse().map((r) => toMessage(key, c, r)) };
}

async function members(ctx: ReqCtx, ch: ChannelRow): Promise<Set<string>> {
  const rows = await ctx.tx.query<{ user_id: string }>(
    `SELECT user_id FROM chat_members WHERE company_id = $1
       AND channel_id = $2 AND left_at IS NULL`,
    [ctx.tenant!.companyId, ch.id]);
  return new Set(rows.map((r) => r.user_id));
}

/** Mentions notify the person, never with the text (Plan 13 kind). */
async function notifyMentions(ctx: ReqCtx, ch: ChannelRow, ids: string[]) {
  const others = ids.filter((u) => u !== ctx.user!.id);
  if (others.length === 0) return;
  await emitEvent(eventCtx(ctx), { type: "users.notify",
    kind: "chat-mention", userIds: others,
    vars: { author: ctx.user!.display_name,
      channel: ch.name === null ? "a direct message" : `#${ch.name}` },
    link: { routeId: "listMessages", id: ch.id } });
}

async function checkPost(ctx: IdCtx<MessageCreate>, ch: ChannelRow) {
  await requireChat(ctx);
  if (ch.archived) throw new ApiError("CHANNEL_ARCHIVED");
  const c = ctx.tenant!.companyId;
  if (!await isMember(ctx.tx, c, ch.id, ctx.user!.id)) {
    await addMember(ctx, ch, ctx.user!.id);
  }
}

async function insertMessage(ctx: IdCtx<MessageCreate>, ch: ChannelRow)
  : Promise<string> {
  const c = ctx.tenant!.companyId;
  const id = ctx.deps.newId();
  const files = await attachFiles(ctx, ch, id, ctx.body.files ?? []);
  const mentions = parseMentions(ctx.body.body, await members(ctx, ch));
  const seq = await nextSeq(ctx.tx, c);
  await ctx.tx.query(
    `INSERT INTO chat_messages (id, company_id, channel_id, seq,
       author_user_id, client_id, body_enc, state, mentions, files,
       created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, 'visible',
       $8::uuid[], $9, $10)`,
    [id, c, ch.id, seq, ctx.user!.id, ctx.body.clientId,
      sealBody(await companyKey(ctx), c, id, ctx.body.body),
      `{${mentions.join(",")}}`, JSON.stringify(files),
      ctx.deps.now().toISOString()]);
  await recordEvent(ctx, ch, "message", id, seq);
  await notifyMentions(ctx, ch, mentions);
  return id;
}

/**
 * POST .../messages: a repeated clientId returns the stored message
 * (200); 30 posts per user per minute (product default, 429).
 */
export async function postMessage(ctx: IdCtx<MessageCreate>)
  : Promise<unknown> {
  const ch = await readable(ctx, ctx.params.id, true);
  const [dup] = await ctx.tx.query<{ id: string }>(
    `SELECT id FROM chat_messages WHERE company_id = $1 AND channel_id = $2
       AND author_user_id = $3 AND client_id = $4`,
    [ctx.tenant!.companyId, ch.id, ctx.user!.id, ctx.body.clientId]);
  if (dup !== undefined) {
    return new Reply(200, await messageView(ctx, await loadMessage(ctx,
      dup.id)));
  }
  const rate = await consumeRate(ctx.tx, ctx.tenant!.companyId,
    "chat-post", ctx.user!.id, CHAT_RATE.posts, CHAT_RATE.windowSec,
    ctx.deps.now());
  if (!rate.allowed) return new Refuse(new ApiError("RATE_LIMITED"));
  await checkPost(ctx, ch);
  const id = await insertMessage(ctx, ch);
  return messageView(ctx, await loadMessage(ctx, id));
}

async function ownMessage(ctx: IdCtx): Promise<MessageRow> {
  const m = await loadMessage(ctx, ctx.params.id, true);
  await readable(ctx, m.channel_id);
  if (m.author_user_id !== ctx.user!.id) throw new ApiError("FORBIDDEN");
  if (m.state !== "visible" && m.state !== "edited") {
    throw new ApiError("MESSAGE_NOT_EDITABLE");
  }
  return m;
}

/** Author only; only the last body is kept (no edit history). */
export async function editMessage(ctx: IdCtx<{ body: string }>)
  : Promise<ChatMessage> {
  const m = await ownMessage(ctx);
  const c = ctx.tenant!.companyId;
  await ctx.tx.query(
    `UPDATE chat_messages SET body_enc = $3, state = 'edited', edited_at = $4
     WHERE company_id = $1 AND id = $2`,
    [c, m.id, sealBody(await companyKey(ctx), c, m.id, ctx.body.body),
      ctx.deps.now().toISOString()]);
  const ch = await readable(ctx, m.channel_id);
  await recordEvent(ctx, ch, "edit", m.id);
  return messageView(ctx, await loadMessage(ctx, m.id));
}

export async function deleteMessage(ctx: IdCtx): Promise<ChatMessage> {
  const m = await ownMessage(ctx);
  await ctx.tx.query(
    `UPDATE chat_messages SET body_enc = NULL, state = 'deleted',
       files = '[]' WHERE company_id = $1 AND id = $2`,
    [ctx.tenant!.companyId, m.id]);
  await recordEvent(ctx, await readable(ctx, m.channel_id), "delete", m.id);
  return messageView(ctx, await loadMessage(ctx, m.id));
}
