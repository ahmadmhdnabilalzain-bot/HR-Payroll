import {
  AGENT_BASIS,
  AGENT_MONTH,
  AGENT_MONTH_TEXT,
  AGENT_NOT_MODELLED,
  agentStatements,
  agentTotals,
  DEFAULT_CLAWBACK_DAYS,
  KIND_WORD,
  LINE_WORD,
  type AgentStatement,
  type AgentTotals,
} from "@payroll/demo-data/insurer-commission";
import { tenantConfig } from "../tenant/tenant";

/**
 * The module's data. Imported only here (the boundaries test lists this
 * file). The window after which a cancelled policy no longer gives its
 * commission back is the company's setting
 * (`modules.commissions.settings.clawbackWindowDays`); the demo plan's
 * own sample is the fallback.
 */
export type { AgentStatement, AgentTotals };
export { AGENT_BASIS, AGENT_MONTH, AGENT_MONTH_TEXT, AGENT_NOT_MODELLED,
  KIND_WORD, LINE_WORD };

/** The clawback window in days, from the tenant's settings. */
export function windowDays(): number {
  const v = tenantConfig().modules["commissions"]?.settings[
    "clawbackWindowDays"];
  return typeof v === "number" ? v : DEFAULT_CLAWBACK_DAYS;
}

export const statements = (): AgentStatement[] =>
  agentStatements(windowDays());

export const totals = (): AgentTotals => agentTotals(statements());

export const statementOf = (id: string): AgentStatement | null =>
  statements().find((s) => s.payee.id === id) ?? null;
