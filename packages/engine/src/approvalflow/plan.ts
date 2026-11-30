import { expressionSize, nodeMet, type ExprFacts } from "./expression";
import { levelsForAmount, type ChainLevel } from "./chain";
import { routeLevels, type RoutingInput } from "./routing";
import type { FlowRule, FlowRuleSet } from "./ruleset";

/**
 * Picks the rule of a stored rule set that covers a document and works
 * out its chain. A rule covers a document when the amount reaches its
 * first level's band and its condition expression (if any) is met.
 */
function rank(a: FlowRule, b: FlowRule): number {
  const bandA = a.levels[0]?.minAmount ?? 0n;
  const bandB = b.levels[0]?.minAmount ?? 0n;
  if (a.priority !== b.priority) return b.priority - a.priority;
  if (bandA !== bandB) return bandA < bandB ? 1 : -1;
  const sizes = expressionSize(b.when) - expressionSize(a.when);
  if (sizes !== 0) return sizes;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** Priority first, then the higher band, then the more specific rule. */
export function orderRules(rules: readonly FlowRule[]): FlowRule[] {
  return [...rules].sort(rank);
}

export function ruleCovers(rule: FlowRule, facts: ExprFacts): boolean {
  const band = rule.levels[0]?.minAmount ?? 0n;
  if (facts.amount < band) return false;
  return rule.when === null || nodeMet(rule.when, facts);
}

/** The first covering rule in order, or null (today's chain applies). */
export function pickRule(set: FlowRuleSet, facts: ExprFacts)
  : FlowRule | null {
  return orderRules(set.rules).find((r) => ruleCovers(r, facts)) ?? null;
}

export interface FlowPlan {
  ruleId: string;
  levels: ChainLevel[];
}

/** The chain for a document, or null when no rule covers it. */
export function planChain(
  set: FlowRuleSet,
  facts: ExprFacts,
  routing: Omit<RoutingInput, "amount">,
): FlowPlan | null {
  const rule = pickRule(set, facts);
  if (rule === null) return null;
  const typed = levelsForAmount(rule.levels, facts.amount);
  const levels = routeLevels(typed, { ...routing, amount: facts.amount });
  return { ruleId: rule.id, levels };
}
