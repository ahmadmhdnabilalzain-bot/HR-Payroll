export { bulkCaps, bulkCounts, bulkSelection, screenBulk,
  type BulkCaps, type BulkItem, type BulkOutcome } from "./bulk";
export { branchFor, consecutiveRefusal, levelComplete, levelsForAmount,
  qualifies, requiredApprovers, stepComplete, stepTarget, stillToApprove,
  type ApproverTarget, type ApproverType, type ChainLevel, type Identity,
  type LevelDefinition, type LevelMode, type LevelNote,
  type TypedLevel } from "./chain";
export { delegatesFor, delegationCovers, delegationProblem, delegatorsOf,
  isDelegationActive, type Delegation } from "./delegation";
export { conditionMet, expressionSize, nodeMet, parseExpression,
  storedExpression, LIST_FIELDS, NUMBER_FIELDS, type Condition,
  type ExprFacts, type ExprGroup, type ExprNode, type ListField,
  type NumberField } from "./expression";
export { chainProblem, escalationPath, nextRoleKey, readFallbackChain,
  type FallbackChain } from "./fallback";
export { fieldConditionMet, fieldConditionProblem, fieldWords, FIELD_OPS,
  valueMeets, type FieldCondition, type FieldOp } from "./fields";
export { orderRules, pickRule, planChain, ruleCovers,
  type FlowPlan } from "./plan";
export { managersUp, routeLevels, type ReportingLine,
  type RoutingInput } from "./routing";
export { flowRules, type FlowRules } from "./rules";
export { parseRuleSet, readRuleSet, type BulkSettings, type FlowRule,
  type FlowRuleSet } from "./ruleset";
export { branchPositions, parseSubChainDefs, pendingSubSteps,
  readBranches, readSubChainDefs, subChainsComplete, subChainTarget,
  type BranchDecision, type ResolvedBranch, type ResolvedSubStep,
  type SubChainDef, type SubStepDef } from "./subchains";
export { problem, type DocumentFacts, type FieldValue, type Lang,
  type Problem } from "./types";
export { AR, EN, say } from "./messages";
export { bulkSummary, conditionText, errorText, expressionMisses,
  expressionText, levelLabel, problemText, type NameLookup } from "./words";
