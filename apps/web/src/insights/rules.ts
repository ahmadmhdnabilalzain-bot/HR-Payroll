/** STUB: the rules slice. The slice agent replaces this file. */
export interface RulesSlice { insRules: unknown[]; insRulesNext: number }
export const RULES_INITIAL: RulesSlice = { insRules: [], insRulesNext: 1 };
export type RulesAction = { type: "insights-rules"; event: { kind: string;
  by: string; on: string } };
export const RULES_ACTIONS = ["insights-rules"] as const;
export function reduceRules<S extends RulesSlice>(s: S, _a: RulesAction): S {
  return s;
}
