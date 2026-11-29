import { timeAudit } from "../audit/time-audit";
import type { Db } from "../db/db";
import { getWfhSettings } from "./settings";

/**
 * The oldest instant still kept: now minus the company's retention
 * (the setting, else the last notice's period). Null when no period
 * was ever set (then nothing can have been collected).
 */
export async function wfhCutoff(tx: Db, companyId: string, now: Date)
  : Promise<string | null> {
  const s = await getWfhSettings(tx, companyId);
  let days = s.retentionDays;
  if (days === null) {
    const [n] = await tx.query<{ retention_days: number }>(
      `SELECT retention_days FROM wfh_notices WHERE company_id = $1
       ORDER BY version DESC LIMIT 1`, [companyId]);
    days = n?.retention_days ?? null;
  }
  return days === null ? null
    : new Date(now.getTime() - days * 86_400_000).toISOString();
}

/**
 * Moves samples older than the cutoff and closed pauses that ended
 * before it to the archive (PDPL Art 5(7): not kept in use longer than
 * needed; LEDGER 24ak: never deleted). The database bounds the cutoff
 * by its own clock. Audits the three counts only, and only when
 * something was moved.
 */
export async function purgeExpiredWfh(tx: Db, now: Date, companyId: string,
  actorUserId: string | null)
  : Promise<{ activity: number; locations: number; pauses: number }> {
  const cutoff = await wfhCutoff(tx, companyId, now);
  if (cutoff === null) return { activity: 0, locations: 0, pauses: 0 };
  // Closed pauses that ended, and open ones that started, before it.
  const [r] = await tx.query<{ activity: number; locations: number;
    pauses: number }>("SELECT * FROM archive_wfh_data(NULL, $1, 'retention')",
    [cutoff]);
  const out = { activity: r?.activity ?? 0, locations: r?.locations ?? 0,
    pauses: r?.pauses ?? 0 };
  if (out.activity + out.locations + out.pauses > 0) {
    await timeAudit(tx, { companyId, at: now.toISOString(), actorUserId,
      action: "wfh.purged", entityType: "wfh-data", entityId: null,
      data: out });
  }
  return out;
}
