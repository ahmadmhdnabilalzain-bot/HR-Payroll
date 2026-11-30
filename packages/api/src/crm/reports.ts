import {
  addDays,
  cycleDays,
  forecast,
  forecastRows,
  renewalStatus,
  winRate,
} from "@payroll/engine/crm";
import type { Cx } from "./cx";

interface OppRow {
  id: string;
  stage: string;
  value: number;
  on: string;
  closedOn: string | null;
}

async function oppRows(c: Cx): Promise<OppRow[]> {
  return c.tx.query<OppRow>(
    `SELECT id, stage, value::float8 AS value, on_day AS "on",
       closed_on AS "closedOn" FROM crm_opportunities
     WHERE company_id = $1 ORDER BY id`, [c.companyId]);
}

/** The engine's forecast by stage and its per-opportunity rows. */
export async function forecastView(c: Cx) {
  const opps = await oppRows(c);
  return { ...forecast(opps, c.tpl.stages),
    rows: forecastRows(opps, c.tpl.stages) };
}

export async function winRateView(c: Cx, from?: string, to?: string) {
  const opps = await oppRows(c);
  return { ...winRate(opps, c.tpl.stages, from, to),
    cycleDays: cycleDays(opps, c.tpl.stages) };
}

/** Open renewals falling due within N days of today (or overdue). */
export async function renewalsDue(c: Cx, withinDays: number) {
  const rows = await c.tx.query<{ id: string; oppId: string;
    dueOn: string; remindOn: string; state: string; owner: string;
    on: string; renewalOppId: string | null; oppName: string }>(
    `SELECT r.id, r.opp_id AS "oppId", r.due_on AS "dueOn",
       r.remind_on AS "remindOn", r.state, r.owner, r.on_day AS "on",
       r.renewal_opp_id AS "renewalOppId", o.name AS "oppName"
     FROM crm_renewals r JOIN crm_opportunities o
       ON o.company_id = r.company_id AND o.id = r.opp_id
     WHERE r.company_id = $1 AND r.state = 'open' AND r.due_on <= $2
     ORDER BY r.due_on, r.id`,
    [c.companyId, addDays(c.today, withinDays)]);
  return rows.map(({ oppName, ...renewal }) => ({
    renewal: renewal as typeof renewal & { state: "open" },
    status: renewalStatus(renewal, c.today), oppName }));
}
