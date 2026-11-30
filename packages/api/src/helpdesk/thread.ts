import type { HelpdeskTicket } from "@payroll/contract";
import { clocksOf, levelOf, raise, type SlaPolicy, type SlaTicket }
  from "@payroll/engine/helpdesk";
import { audit, type Cx } from "./cx";
import { loadPolicy, loadQueue } from "./rows";
import { minuteOf } from "./time";

/** What the engine reads of a stored ticket, in whole Dubai minutes. */
export function slaTicket(t: HelpdeskTicket): SlaTicket {
  const at = (x: string | null): number | null =>
    x === null ? null : minuteOf(x);
  return { priority: t.priority, status: t.status,
    createdAt: minuteOf(t.createdAt), firstResponseAt: at(t.firstResponseAt),
    resolvedAt: at(t.resolvedAt),
    pauses: t.pauses.map((p) => ({ from: minuteOf(p.from),
      to: at(p.to) })) };
}

/** The policy a ticket runs on (its queue's), for the engine. */
export async function policyOfTicket(c: Cx, t: HelpdeskTicket) {
  const q = await loadQueue(c.tx, c.companyId, t.queueId);
  const p = await loadPolicy(c.tx, c.companyId, q.policyId);
  const sla: SlaPolicy = { calendar: p.calendar, targets: p.targets };
  return { id: p.id, sla };
}

/** One line of a ticket's thread. */
export async function say(c: Cx, ticketId: string,
  kind: "customer" | "reply" | "note" | "system", text: string,
  key = "", arg = ""): Promise<void> {
  await c.tx.query(
    `INSERT INTO helpdesk_messages (id, company_id, ticket_id, kind,
       by_user, created_at, body, msg_key, msg_arg)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [c.newId(), c.companyId, ticketId, kind, c.userId, c.at, text, key,
      arg]);
}

/**
 * Automatic escalation: a ticket whose clock reached a warning, a
 * breach or a long breach is marked, noted on its thread and, at the
 * breach, raised one priority step. Runs after every write to the
 * ticket, on the same minute, so it is the same on a replay.
 */
export async function sweep(c: Cx, t: HelpdeskTicket): Promise<void> {
  const { sla } = await policyOfTicket(c, t);
  const lvl = levelOf(slaTicket(t), sla, c.settings, c.minute);
  if (lvl <= t.autoLevel) return;
  const priority = lvl >= 2 && t.autoLevel < 2 ? raise(t.priority)
    : t.priority;
  await c.tx.query(
    `UPDATE helpdesk_tickets SET auto_level = $3, priority = $4,
       updated_at = $5 WHERE company_id = $1 AND id = $2`,
    [c.companyId, t.id, lvl, priority, c.at]);
  await say(c, t.id, "system", "", `auto${String(lvl)}`);
  await audit(c, "auto-escalated", t.id);
}

/** The clocks of a ticket now, for the SLA route. */
export async function clocksNow(c: Cx, t: HelpdeskTicket) {
  const { id, sla } = await policyOfTicket(c, t);
  const st = slaTicket(t);
  return { policyId: id,
    clocks: clocksOf(st, sla, c.settings, c.minute),
    level: levelOf(st, sla, c.settings, c.minute) };
}
