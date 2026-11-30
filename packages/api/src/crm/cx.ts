import type { CrmTemplate } from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import { assertModuleOn, assertSeat, loadWho, type Who } from "./access";
import { loadTemplate } from "./settings";

/** What every CRM operation needs, built once per request. */
export interface Cx {
  tx: Db;
  companyId: string;
  userId: string;
  /** The application clock, ISO 8601. */
  at: string;
  /** Today in Dubai (UTC+4), `YYYY-MM-DD`. */
  today: string;
  newId: () => string;
  who: Who;
  tpl: CrmTemplate;
}

/** The Dubai calendar day of a clock reading. */
export const dubaiDay = (at: string): string =>
  new Date(Date.parse(at) + 4 * 3_600_000).toISOString().slice(0, 10);

/** Module on, seat held, template resolved: or the coded refusal. */
export async function openCx(ctx: ReqCtx, opts: { needSeat?: boolean } = {})
  : Promise<Cx> {
  const companyId = ctx.tenant!.companyId;
  await assertModuleOn(ctx.tx, companyId);
  const at = ctx.deps.now().toISOString();
  const who = await loadWho(ctx.tx, companyId, ctx.user!.id, at);
  if (opts.needSeat !== false) assertSeat(who);
  return { tx: ctx.tx, companyId, userId: ctx.user!.id, at,
    today: dubaiDay(at), newId: ctx.deps.newId, who,
    tpl: await loadTemplate(ctx.tx, companyId) };
}

/** A dated line of a record's timeline. */
export async function timeline(c: Cx, recordKind: string, recordId: string,
  kind: string, text: string): Promise<void> {
  await c.tx.query(
    `INSERT INTO crm_events (id, company_id, record_kind, record_id,
       on_day, by_user, kind, body, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [c.newId(), c.companyId, recordKind, recordId, c.today, c.userId, kind,
      text, c.at]);
}

/** The audit line and the timeline line of one write. */
export async function record(c: Cx, action: string, recordKind: string,
  recordId: string, text: string): Promise<void> {
  await appendAudit(c.tx, { companyId: c.companyId, at: c.at,
    actorUserId: c.userId, action: `crm.${action}`,
    entityType: `crm-${recordKind}`, entityId: recordId, data: {} });
  await timeline(c, recordKind, recordId, action, text);
}
