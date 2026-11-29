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
import type { AgentComSlice } from "./state";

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

/** The clawback window in days the tenant's configuration holds. */
export function configuredWindow(): number {
  const v = tenantConfig().modules["commissions"]?.settings[
    "clawbackWindowDays"];
  return typeof v === "number" ? v : DEFAULT_CLAWBACK_DAYS;
}

/**
 * The clawback window in days in force: the newest change made in
 * Setup that is not undone, else the tenant's configuration. Every
 * reader asks here, so the editor is never a dead control.
 */
export function windowDays(s: Pick<AgentComSlice, "agentSettings">): number {
  const e = s.agentSettings.find((x) => x.key === "clawbackWindowDays" &&
    !x.undone);
  return e?.value ?? configuredWindow();
}

export const statements = (days: number): AgentStatement[] =>
  agentStatements(days);

export const totals = (days: number): AgentTotals =>
  agentTotals(statements(days));

export const statementOf = (days: number, id: string):
  AgentStatement | null =>
  statements(days).find((s) => s.payee.id === id) ?? null;
