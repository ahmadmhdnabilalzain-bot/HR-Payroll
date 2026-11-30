import { EngineError } from "../errors";
import { APPROVALFLOW_PACKS } from "../rules/approvalflow-pack";
import { requireParam, selectPack } from "../rules/select";
import type { ParamValue, RulePack } from "../rules/types";

/** The rule pack values the flow engine needs, read once per call. */
export interface FlowRules {
  maxDelegationDays: number;
  neverBulk: ReadonlySet<string>;
  /** Role key to the next role up; "" stops the chain. */
  builtInFallback: Readonly<Record<string, string>>;
}

/** Tuning, not rules: sizes that keep a stored rule readable. */
export const MAX_DEPTH = 3;
export const MAX_NODES = 40;
export const MAX_BRANCHES = 6;
export const MAX_STEPS = 6;
/** Longest reporting line walked, so a loop in the data cannot hang. */
export const MAX_WALK = 12;

function list(text: string): string[] {
  return text.split(",").map((s) => s.trim()).filter((s) => s !== "");
}

function pairs(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const entry of list(text)) {
    const [from, to] = entry.split(">");
    if (from === undefined || to === undefined) {
      throw new EngineError("BAD_FALLBACK_PARAM",
        "fallback entries are from>to", { entry });
    }
    out[from] = to;
  }
  return out;
}

export function flowRules(
  onDate: string,
  packs: readonly RulePack[] = APPROVALFLOW_PACKS,
  overrides?: Record<string, ParamValue>,
): FlowRules {
  const pack = selectPack(packs, onDate);
  const get = (key: string) => requireParam(pack, key, overrides).value;
  return {
    maxDelegationDays: Number(get("maxDelegationDays")),
    neverBulk: new Set(list(String(get("neverBulkSubjects")))),
    builtInFallback: pairs(String(get("builtInFallback"))),
  };
}
