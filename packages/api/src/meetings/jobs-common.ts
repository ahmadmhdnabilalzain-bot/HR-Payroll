import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { Enter } from "../http/context";
import { meetingAudit } from "./audit";

const NO_TENANT = { companyId: null, userId: null };

/**
 * Every company with meetings, read through the owner-keyed scan
 * function (migration 1404). Each job then works in one tenant
 * transaction at a time, so no job reaches another company's rows.
 */
export async function meetingCompanies(enter: Enter): Promise<string[]> {
  const rows = await enter(NO_TENANT, (tx) => tx.query<{
    company_id: string }>("SELECT * FROM meeting_job_companies()"));
  return rows.map((r) => r.company_id);
}

/** A job's audit row (no actor: the system did it). */
export async function jobAudit(tx: Db, deps: HandlerDeps, c: string,
  action: string, meetingId: string, data: Record<string, unknown>)
  : Promise<void> {
  await meetingAudit(tx, { companyId: c, at: deps.now().toISOString(),
    actorUserId: null, action, entityType: "meeting", entityId: meetingId,
    data: data as never });
}

export const inTenant = (enter: Enter, c: string) =>
  <T>(fn: (tx: Db) => Promise<T>) => enter({ companyId: c, userId: null },
    fn);
