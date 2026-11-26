import type { ChatEvent, ChatSync } from "@payroll/contract";
import { StreamReply, type ReqCtx } from "../http/context";

/** Most events one sync returns. */
const PAGE = 200;

/**
 * GET /v1/chat/sync: events after `cursor` in channels the caller may
 * read (public, or a member), ascending; the source of truth.
 */
export async function chatSync(ctx: ReqCtx<unknown, { cursor: number }>)
  : Promise<ChatSync> {
  const rows = await ctx.tx.query<{ seq: bigint; channel_id: string;
    type: ChatEvent["type"]; message_id: string | null }>(
    `SELECT e.seq, e.channel_id, e.type, e.message_id FROM chat_events e
     JOIN chat_channels ch ON ch.company_id = e.company_id
       AND ch.id = e.channel_id
     WHERE e.company_id = $1 AND e.seq > $2 AND (ch.kind = 'public' OR
       EXISTS (SELECT 1 FROM chat_members m WHERE m.company_id = e.company_id
         AND m.channel_id = e.channel_id AND m.user_id = $3
         AND m.left_at IS NULL))
     ORDER BY e.seq LIMIT $4`,
    [ctx.tenant!.companyId, ctx.query.cursor, ctx.user!.id, PAGE + 1]);
  const page = rows.slice(0, PAGE);
  const events = page.map((r) => ({ seq: Number(r.seq),
    channelId: r.channel_id, type: r.type, messageId: r.message_id }));
  return { cursor: events.at(-1)?.seq ?? ctx.query.cursor, events,
    more: rows.length > PAGE };
}

/**
 * GET /v1/chat/stream: `event: sync` frames with a cursor only (never
 * text), a ping every heartbeat, closed after the longest stream
 * (product defaults). Sent after the request's transaction commits.
 */
export function chatStream(ctx: ReqCtx): StreamReply {
  const c = ctx.tenant!.companyId;
  const user = ctx.user!.id;
  const { heartbeatMs, maxMs } = ctx.deps.streamLimits;
  const hub = ctx.deps.realtime;
  return new StreamReply(async (write, closed, onClose) => {
    let queue = Promise.resolve();
    const send = (t: string) => {
      queue = queue.then(() => closed() ? undefined : write(t));
    };
    const off = hub.subscribe(c, user, (cursor) =>
      send(`event: sync\ndata: {"cursor":${cursor}}\n\n`));
    const ping = setInterval(() => send(": ping\n\n"), heartbeatMs);
    await new Promise<void>((done) => {
      const end = setTimeout(done, maxMs);
      onClose(() => {
        clearTimeout(end);
        done();
      });
    });
    clearInterval(ping);
    off();
    await queue;
  });
}
