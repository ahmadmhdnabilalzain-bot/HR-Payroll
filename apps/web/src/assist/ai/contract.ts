import type { AiResponse, AiSettings } from "@payroll/ai";
import type { Ctx } from "../answer-types";
import type { Outcome } from "../respond";

/**
 * The web side of the provider interface (LEDGER 24dp). The Assistant
 * screen never calls a provider: it calls `askAssistant` (ask.ts),
 * which runs the guard pipeline of @payroll/ai around the provider the
 * company's setting names. Today the only provider is the labelled
 * 'Demo model' (demo-model.ts): it answers offline from the documented
 * rule table (respond.ts) and calls nothing.
 */
export interface AssistantTurn {
  /** What the screen renders and the 'Rules used' drawer explains. */
  response: AiResponse;
  /** The rule-table outcome, when the Demo model answered (for the
   * existing Result card: rule text, who may ask, the score). */
  outcome: Outcome | null;
}

export interface AskOptions {
  settings: AiSettings;
  requestId: string;
  /** ISO date of the demo's today (`data.people.asOf`). */
  on: string;
  hideAmounts: boolean;
  /** Receives one audit record per question (never the words). */
  audit?: (r: import("@payroll/ai").AiAuditRecord) => void;
}

export type AskAssistant = (question: string, ctx: Ctx,
  opts: AskOptions) => Promise<AssistantTurn>;
