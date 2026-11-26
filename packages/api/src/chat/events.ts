import type { ChatEventType } from "@payroll/contract";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { readersOf, type ChannelRow } from "./access";

/** The company's next chat sequence number (head locked FOR UPDATE). */
export async function nextSeq(tx: Db, companyId: string): Promise<number> {
  await tx.query(
    `INSERT INTO chat_heads (company_id, seq) VALUES ($1, 0)
     ON CONFLICT (company_id) DO NOTHING`, [companyId]);
  const [h] = await tx.query<{ seq: bigint }>(
    "SELECT seq FROM chat_heads WHERE company_id = $1 FOR UPDATE",
    [companyId]);
  const next = Number(h!.seq) + 1;
  await tx.query("UPDATE chat_heads SET seq = $2 WHERE company_id = $1",
    [companyId, next]);
  return next;
}

/**
 * One event (ids only) at `seq`; after commit the hub tells the
 * channel's readers the new cursor, never the text (Ruling 29).
 */
export async function recordEvent(ctx: ReqCtx, ch: ChannelRow,
  type: ChatEventType, messageId: string | null,
  seq?: number): Promise<number> {
  const c = ctx.tenant!.companyId;
  const s = seq ?? await nextSeq(ctx.tx, c);
  await ctx.tx.query(
    `INSERT INTO chat_events (company_id, seq, channel_id, type, message_id,
       at) VALUES ($1, $2, $3, $4, $5, $6)`,
    [c, s, ch.id, type, messageId, ctx.deps.now().toISOString()]);
  const readers = await readersOf(ctx.tx, c, ch);
  ctx.afterCommit(() => ctx.deps.realtime.publish(c, readers, s));
  return s;
}
