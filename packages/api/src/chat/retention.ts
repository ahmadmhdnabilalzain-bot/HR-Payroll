import { assistAudit } from "../assist/audit";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { Enter } from "../http/context";
import { nextSeq } from "./events";
import { chatSettings } from "./settings";

const DAY_MS = 86400000;
const NO_TENANT = { companyId: null, userId: null };

/**
 * One company: messages older than its retention period and with no
 * open report lose their text and files (only author and time stay);
 * closed report snapshots of them are cleared (Ruling 32).
 */
export async function purgeChat(tx: Db, companyId: string, now: Date)
  : Promise<number> {
  const s = await chatSettings(tx, companyId);
  if (s.retentionDays === null) return 0;
  const cutoff = new Date(now.getTime() - s.retentionDays * DAY_MS)
    .toISOString();
  const rows = await tx.query<{ id: string; channel_id: string }>(
    `UPDATE chat_messages m SET body_enc = NULL, files = '[]',
       state = 'purged', purged_at = $3
     WHERE m.company_id = $1 AND m.created_at < $2 AND m.state <> 'purged'
       AND NOT EXISTS (SELECT 1 FROM chat_reports r
         WHERE r.company_id = m.company_id AND r.message_id = m.id
           AND r.status = 'open')
     RETURNING m.id, m.channel_id`, [companyId, cutoff, now.toISOString()]);
  if (rows.length === 0) return 0;
  const ids = `{${rows.map((r) => r.id).join(",")}}`;
  await tx.query(
    `UPDATE chat_reports SET snapshot_enc = NULL WHERE company_id = $1
       AND message_id = ANY($2::uuid[]) AND status <> 'open'`,
    [companyId, ids]);
  for (const r of rows) {
    await tx.query(
      `INSERT INTO chat_events (company_id, seq, channel_id, type,
         message_id, at) VALUES ($1, $2, $3, 'purge', $4, $5)`,
      [companyId, await nextSeq(tx, companyId), r.channel_id, r.id,
        now.toISOString()]);
  }
  await assistAudit(tx, { companyId, at: now.toISOString(),
    actorUserId: null, action: "chat.purged", entityType: "company",
    entityId: companyId, data: { count: rows.length } });
  return rows.length;
}

/** Job `chat-retention`: companies listed by an owner-run function. */
export async function chatRetentionJob(enter: Enter, deps: HandlerDeps)
  : Promise<Record<string, number>> {
  const companies = await enter(NO_TENANT, (tx) => tx.query<{
    company_id: string }>("SELECT * FROM chat_retention_companies()"));
  let purged = 0;
  for (const { company_id: c } of companies) {
    purged += await enter({ companyId: c, userId: null }, (tx) =>
      purgeChat(tx, c, deps.now()));
  }
  return { companies: companies.length, purged };
}
