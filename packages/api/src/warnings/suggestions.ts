import type { WarningRuleKind, WarningSettings, WarningSuggestion }
  from "@payroll/contract";
import { dropJustified, ladderStep, suggestFor } from "@payroll/engine";
import type { Db } from "../db/db";
import { loadWarnFacts } from "./facts-load";

/** Days an ACCEPTED justification explains, per kind (the feed). */
export async function justifiedDays(tx: Db, companyId: string,
  employeeId: string): Promise<Record<WarningRuleKind, Set<string>>> {
  const rows = await tx.query<{ day: string; fact_kind: WarningRuleKind }>(
    `SELECT day, fact_kind FROM day_justifications WHERE company_id = $1
     AND employee_id = $2 AND status = 'accepted'`,
    [companyId, employeeId]);
  const out = { late: new Set<string>(), absence: new Set<string>(),
    short: new Set<string>() };
  for (const r of rows) out[r.fact_kind].add(r.day);
  return out;
}

/** Evidence dates a case already holds, per rule (declines included). */
export async function usedDays(tx: Db, companyId: string,
  employeeId: string): Promise<Map<string, Set<string>>> {
  const rows = await tx.query<{ rule_id: string; evidence: string[] }>(
    `SELECT rule_id, evidence FROM warning_cases WHERE company_id = $1
     AND employee_id = $2`, [companyId, employeeId]);
  const out = new Map<string, Set<string>>();
  for (const r of rows) {
    const set = out.get(r.rule_id) ?? new Set<string>();
    for (const d of r.evidence) set.add(d);
    out.set(r.rule_id, set);
  }
  return out;
}

/** Where the next letter sits on this person's ladder. */
export async function stepOf(tx: Db, companyId: string,
  employeeId: string, s: WarningSettings, today: string) {
  const rows = await tx.query<{ issued_on: string }>(
    `SELECT issued_on FROM warning_cases WHERE company_id = $1
     AND employee_id = $2 AND status = 'issued'`, [companyId, employeeId]);
  return ladderStep(rows.map((r) => r.issued_on), s.ladder, s.ladderDays,
    today);
}

/** The suggestions one person has now: derived, never stored. */
export async function suggestionsFor(tx: Db, companyId: string,
  employeeId: string, s: WarningSettings, today: string):
  Promise<WarningSuggestion[]> {
  const on = s.rules.filter((r) => r.enabled);
  if (on.length === 0) return [];
  const facts = await loadWarnFacts(tx, companyId, employeeId, today,
    Math.max(...on.map((r) => r.windowDays)), s.standardMinutes);
  const justified = await justifiedDays(tx, companyId, employeeId);
  const used = await usedDays(tx, companyId, employeeId);
  const step = await stepOf(tx, companyId, employeeId, s, today);
  const out: WarningSuggestion[] = [];
  for (const rule of on) {
    const g = suggestFor(rule, dropJustified(facts[rule.id],
      justified[rule.id]), used.get(rule.id) ?? new Set<string>(), today,
    s.discoverDays);
    if (g === null) continue;
    out.push({ employeeId, ruleId: g.ruleId, facts: g.facts,
      threshold: g.threshold, windowDays: g.windowDays, rung: step.rung,
      nextRung: step.nextRung, ladderEnded: step.ended,
      lastDate: g.lastDate, discoverLeft: g.discoverLeft });
  }
  return out;
}
