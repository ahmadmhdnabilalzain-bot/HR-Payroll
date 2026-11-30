import { EngineError } from "../errors";
import { intParam } from "../gratuity-params";
import {
  LABOUR_NOT_COMPUTED,
  LABOUR_RULES_PACKS,
} from "../rules/labour-rules-pack";
import { requireParam, selectPack } from "../rules/select";
import type { ParamValue, RulePack } from "../rules/types";
import { traceRule } from "../trace";
import type { TraceRule } from "../trace-types";

type Overrides = Record<string, ParamValue> | undefined;

/** A value the engine does not compute, with the reason to show. */
export interface NotComputed {
  computed: false;
  reason: string;
}

export const notComputed = (reason: string): NotComputed =>
  ({ computed: false, reason });

/** The not-computed answer of an unsourced pack key. */
export function notComputedKey(key: string): NotComputed {
  const reason = Object.hasOwn(LABOUR_NOT_COMPUTED, key)
    ? LABOUR_NOT_COMPUTED[key]
    : undefined;
  if (reason === undefined) {
    throw new EngineError("MISSING_PARAM", `no reason for ${key}`, { key });
  }
  return notComputed(reason);
}

/** The reason shown when a date falls before the first labour pack. */
export const NO_PACK_REASON =
  "no rule pack for dates before 2022-02-02";

/**
 * The pack for a date, or the not-computed answer when no pack covers
 * it (a date before 2022-02-02). Any other error still throws.
 */
export function packOrNotComputed(onDate: string,
  packs: readonly RulePack[] = LABOUR_RULES_PACKS):
  RulePack | NotComputed {
  try {
    return labourPack(onDate, packs);
  } catch (e) {
    if (e instanceof EngineError && e.code === "NO_PACK_FOR_DATE") {
      return notComputed(NO_PACK_REASON);
    }
    throw e;
  }
}

export const WORDING_READ = "as we read it";
export const REMINDER_LABEL = "a reminder set by the company, not a filing";

export function labourPack(onDate: string,
  packs: readonly RulePack[] = LABOUR_RULES_PACKS): RulePack {
  return selectPack(packs, onDate);
}

/** A whole-number param as a plain number, with its trace rule. */
export function numOf(pack: RulePack, key: string, ov?: Overrides):
  { v: number; rule: TraceRule } {
  const p = intParam(pack, key, ov, 0);
  return { v: Number(p.v), rule: p.rule };
}

export function textOf(pack: RulePack, key: string, ov?: Overrides):
  { v: string; rule: TraceRule } {
  const p = requireParam(pack, key, ov);
  if (typeof p.value !== "string") {
    throw new EngineError("INVALID_PARAM", `param ${key} must be text`,
      { key, value: String(p.value) });
  }
  return { v: p.value, rule: traceRule(p) };
}

export function ruleOf(pack: RulePack, key: string, ov?: Overrides):
  TraceRule {
  return traceRule(requireParam(pack, key, ov));
}


/** A positive whole count (not a float, not negative, not zero). */
export function positiveInt(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new EngineError("INVALID_COUNT",
      `${field} must be a whole number above 0`,
      { field, value: String(value) });
  }
}

export function boolOf(pack: RulePack, key: string, ov?: Overrides):
  { v: boolean; rule: TraceRule } {
  const p = requireParam(pack, key, ov);
  if (typeof p.value !== "boolean") {
    throw new EngineError("INVALID_PARAM", `param ${key} must be true or ` +
      "false", { key, value: String(p.value) });
  }
  return { v: p.value, rule: traceRule(p) };
}
