import { OWN_RULES } from "./rules-own";
import { MORE_RULES } from "./rules-more";
import type { Rule } from "./rule-types";

export type { Both, Pair, Rule } from "./rule-types";
export { ROLE_WORD } from "./rule-types";

/** Every documented rule, in the order that breaks a tie. */
export const RULES: readonly Rule[] = [...OWN_RULES, ...MORE_RULES];

export const ruleById = (id: string): Rule | undefined =>
  RULES.find((r) => r.id === id);
