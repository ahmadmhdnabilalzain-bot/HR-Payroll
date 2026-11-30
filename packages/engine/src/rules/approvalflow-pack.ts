import { deepFreeze } from "../freeze";
import { sourceOf } from "../sources";
import type { RuleParam, RulePack } from "./types";

function convention(value: number | string): RuleParam {
  return { value, status: "convention",
    source: sourceOf("ENGINE_CONVENTION") };
}

/**
 * Approval flow rules. Engineering conventions, not law: a delegation
 * may not run for ever, some subjects are never signed off in bulk, and
 * the role a request moves to when nobody holds the role it was meant
 * for. Role keys are the engine's own words: "line-manager", "user",
 * "hr", "owner". Lists are comma separated; a fallback entry is
 * `from>to`.
 */
const PARAMS: Record<string, RuleParam> = {
  maxDelegationDays: convention(180),
  neverBulkSubjects: convention(
    "payment-batch,period-close,rule-change,gl-release," +
      "supplier-change,tax-decision"),
  builtInFallback: convention("line-manager>hr,user>hr,hr>owner"),
};

const APPROVALFLOW_2026: RulePack = {
  id: "approvalflow",
  version: "2026-01-01",
  effectiveFrom: "2026-01-01",
  effectiveTo: null,
  params: PARAMS,
};

export const APPROVALFLOW_PACKS: readonly RulePack[] =
  deepFreeze([APPROVALFLOW_2026]);
