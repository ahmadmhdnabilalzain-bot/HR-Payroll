import { DEFAULT_AI_SETTINGS, type AiSettings } from "@payroll/ai";

/**
 * The Assistant's one append-only log: a question asked (which rule
 * answered, never the words) and a receipt text read (how many fields
 * were found, never the text). Nothing here is an approval: HR's
 * "Waiting for a decision" never moves. A saved receipt is a draft in
 * the document reader's own slice (docread-state.ts), which audits it.
 */
export interface AssistEntry {
  seq: number;
  kind: "ask" | "scan" | "switch";
  /** The rule id for an ask ("none" or "denied:<id>" when no answer);
   * "found/total" for a scan. */
  ref: string;
  by: string;
  /** ISO: the demo's today. */
  on: string;
  /** An ask: who answered (its label), which path, what the guards
   * did. Numbers, flags and ids only: never the words. */
  provider?: string;
  path?: "rules" | "denied" | "none" | "guard";
  masked?: boolean;
  removed?: number;
}

export interface AssistSlice {
  assistLog: AssistEntry[];
  /** Counter for seq: made in the reducer (StrictMode safe). */
  nextAssist: number;
  /** The per-company switch (master repo: everything on). */
  aiSettings: AiSettings;
}

export type AssistAction =
  | { type: "assist-log"; entry: Omit<AssistEntry, "seq"> }
  | { type: "assist-ai-settings"; enabled: boolean; by: string;
    on: string };

export const ASSIST_INITIAL: AssistSlice = { assistLog: [],
  nextAssist: 1, aiSettings: DEFAULT_AI_SETTINGS };

export function reduceAssist<S extends AssistSlice>(s: S, a: AssistAction)
  : S {
  const entry: Omit<AssistEntry, "seq"> = a.type === "assist-log"
    ? a.entry : { kind: "switch", ref: a.enabled ? "on" : "off",
      by: a.by, on: a.on };
  return { ...s,
    aiSettings: a.type === "assist-ai-settings"
      ? { ...s.aiSettings, enabled: a.enabled } : s.aiSettings,
    assistLog: [...s.assistLog, { ...entry, seq: s.nextAssist }],
    nextAssist: s.nextAssist + 1 };
}
