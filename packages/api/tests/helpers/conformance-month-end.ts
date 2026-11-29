import { MONTH_END_RULES } from "@payroll/engine";
import type { Res } from "./test-app";

type Hitter = (id: string, token: string | null, company: string | null,
  params?: Record<string, string>, body?: unknown,
  extra?: { query?: string; headers?: Record<string, string> })
  => Promise<Res>;

/**
 * One successful call to every slice E route: the method, the month-end
 * rules proposed and signed off by two people, a dry run, a prepare, a
 * sign-off by the other owner, the booking, the reports and a schedule.
 */
export async function monthEndFlow(hit: Hitter, entity: string, c: string,
  owner: string, owner2: string): Promise<void> {
  const q = `?entityId=${entity}`;
  await hit("getAccrualMethod", owner, c, {}, undefined, { query: q });
  await hit("setAccrualMethod", owner, c, {}, { entityId: entity,
    method: "statutory-entitlement" });
  for (const r of MONTH_END_RULES) {
    await hit("proposePostingRule", owner, c, {}, { entityId: entity,
      ruleId: r.id, event: r.event, series: r.series,
      effectiveFrom: "2026-01-01", lines: r.lines });
  }
  const rules = await hit("listPostingRules", owner, c, {}, undefined,
    { query: q });
  for (const v of rules.body.items.filter((x: { status: string }) =>
    x.status === "proposed")) {
    await hit("signOffPostingRule", owner2, c, { ruleId: v.ruleId,
      version: String(v.version) }, undefined, { query: q });
  }
  await hit("dryRunMonthEnd", owner, c, {}, undefined,
    { query: `${q}&period=2026-03` });
  const first = await hit("prepareMonthEnd", owner, c, {}, {
    entityId: entity, period: "2026-03" });
  await hit("declineMonthEnd", owner2, c, { id: first.body.id });
  const run = await hit("prepareMonthEnd", owner, c, {}, { entityId: entity,
    period: "2026-03" });
  const id = run.body.id as string;
  await hit("listMonthEnds", owner, c, {}, undefined, { query: q });
  await hit("getMonthEnd", owner, c, { id });
  await hit("signOffMonthEnd", owner2, c, { id },
    { planHash: run.body.view.hash });
  await hit("bookMonthEnd", owner, c, { id });
  await hit("getProvisionTieOut", owner, c, {}, undefined, { query: q });
  await hit("getProvisionRollForward", owner, c, {}, undefined,
    { query: q });
  const sc = await hit("prepareExpenseSchedule", owner, c, {}, {
    entityId: entity, kind: "prepaid", klass: "software",
    amount: "1200.00", startPeriod: "2026-04", months: 12,
    description: "Flow licence" });
  await hit("decideExpenseSchedule", owner2, c, { id: sc.body.id },
    { decision: "sign-off" });
  await hit("listExpenseSchedules", owner, c, {}, undefined, { query: q });
}
