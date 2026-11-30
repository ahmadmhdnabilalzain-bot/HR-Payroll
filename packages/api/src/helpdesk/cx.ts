import type { HelpdeskSettings } from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import type { Db } from "../db/db";
import { assertModuleOn, loadWho, type Who } from "./access";
import { minuteOf } from "./time";

/** What every helpdesk operation needs, built once per request. */
export interface Cx {
  tx: Db;
  companyId: string;
  userId: string;
  /** The application clock, ISO 8601. */
  at: string;
  /** The same moment in whole Dubai minutes (the engine's unit). */
  minute: number;
  newId: () => string;
  who: Who;
  settings: HelpdeskSettings;
}

export const DEFAULT_SETTINGS: HelpdeskSettings = { workDays: [1, 2, 3, 4, 5],
  startMin: 480, endMin: 1020, warnPct: 75 };

export async function loadSettings(tx: Db, companyId: string)
  : Promise<HelpdeskSettings> {
  const [r] = await tx.query<HelpdeskSettings>(
    `SELECT work_days AS "workDays", start_min AS "startMin",
       end_min AS "endMin", warn_pct AS "warnPct"
     FROM helpdesk_settings WHERE company_id = $1`, [companyId]);
  return r ?? DEFAULT_SETTINGS;
}

/** Module on, seat worked out, hours loaded: or the coded refusal. */
export async function openCx(ctx: ReqCtx): Promise<Cx> {
  const companyId = ctx.tenant!.companyId;
  await assertModuleOn(ctx.tx, companyId);
  const at = ctx.deps.now().toISOString();
  return { tx: ctx.tx, companyId, userId: ctx.user!.id, at,
    minute: minuteOf(at), newId: ctx.deps.newId,
    who: await loadWho(ctx.tx, companyId, ctx.user!.id),
    settings: await loadSettings(ctx.tx, companyId) };
}

/** One line of the audit trail, in the same transaction as the write.
 * Who, what, which ticket and when: never a message's text. */
export async function audit(c: Cx, action: string,
  ticketId: string | null): Promise<void> {
  await c.tx.query(
    `INSERT INTO helpdesk_audit (id, company_id, ticket_id, by_user,
       action, created_at) VALUES ($1, $2, $3, $4, $5, $6)`,
    [c.newId(), c.companyId, ticketId, c.userId, action, c.at]);
}
