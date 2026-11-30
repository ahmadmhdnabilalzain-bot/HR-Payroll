import { EngineError } from "../errors";
import { requireParam } from "../rules/select";
import type { ParamValue, RulePack } from "../rules/types";

/** A pair of duties one person must not hold together. */
export interface SodRule {
  id: string;
  left: string;
  right: string;
  action: "WARN" | "BLOCK";
  active: boolean;
  /** Role ids allowed to hold both sides. */
  exemptRoles: readonly string[];
}

/** A person's or role's rights: duty ids, "*" for full access. */
export interface Holder {
  rights: ReadonlySet<string>;
  roleIds: readonly string[];
}

type Ov = Record<string, ParamValue> | undefined;

function text(pack: RulePack, key: string, ov: Ov): string {
  const v = requireParam(pack, key, ov).value;
  if (typeof v !== "string") {
    throw new EngineError("INVALID_PARAM", `param ${key} must be text`,
      { key, value: String(v) });
  }
  return v;
}

const list = (s: string): string[] =>
  s.split(",").map((x) => x.trim()).filter((x) => x !== "");

/** The matrix of a rule pack, every rule active. */
export function sodRulesFromPack(pack: RulePack, ov?: Ov): SodRule[] {
  return list(text(pack, "sodRuleIds", ov)).map((id) => {
    const action = text(pack, `sod.${id}.action`, ov);
    if (action !== "WARN" && action !== "BLOCK") {
      throw new EngineError("INVALID_PARAM",
        `param sod.${id}.action must be WARN or BLOCK`,
        { key: `sod.${id}.action`, value: action });
    }
    return { id, left: text(pack, `sod.${id}.left`, ov),
      right: text(pack, `sod.${id}.right`, ov), action, active: true,
      exemptRoles: list(text(pack, `sod.${id}.exempt`, ov)) };
  });
}

/** True when the rights include `key`, directly or by full access. */
export function holds(rights: ReadonlySet<string>, key: string): boolean {
  return rights.has("*") || rights.has(key);
}

const exempt = (h: Holder, r: SodRule): boolean =>
  h.roleIds.some((id) => r.exemptRoles.includes(id));

/** The active rules whose two sides the holder has, minus exemptions. */
export function conflictsIn(h: Holder, rules: readonly SodRule[]):
  SodRule[] {
  return rules.filter((r) => r.active && !exempt(h, r) &&
    holds(h.rights, r.left) && holds(h.rights, r.right));
}

/** Conflicts that `after` has and `before` did not. */
export function newConflicts(before: Holder, after: Holder,
  rules: readonly SodRule[]): SodRule[] {
  const had = new Set(conflictsIn(before, rules).map((r) => r.id));
  return conflictsIn(after, rules).filter((r) => !had.has(r.id));
}

export type SodVerdict =
  | { ok: true; accepted: SodRule[] }
  | { ok: false; code: "SOD_BLOCKED" | "SOD_REASON_NEEDED";
    ruleIds: string[] };

/**
 * Whether a change that adds `conflicts` may go ahead. A BLOCK rule is
 * refused unless the actor has full access; any conflict needs a written
 * reason of `minReason` characters.
 */
export function assignmentVerdict(conflicts: readonly SodRule[],
  o: { reason: string | null | undefined; fullAccess: boolean;
    minReason: number }): SodVerdict {
  if (conflicts.length === 0) return { ok: true, accepted: [] };
  const blocking = conflicts.filter((c) => c.action === "BLOCK");
  if (blocking.length > 0 && !o.fullAccess) {
    return { ok: false, code: "SOD_BLOCKED",
      ruleIds: blocking.map((c) => c.id) };
  }
  if ((o.reason?.trim() ?? "").length < o.minReason) {
    return { ok: false, code: "SOD_REASON_NEEDED",
      ruleIds: conflicts.map((c) => c.id) };
  }
  return { ok: true, accepted: [...conflicts] };
}

/** The minimum reason length from the pack. */
export function minReasonLength(pack: RulePack, ov?: Ov): number {
  const v = requireParam(pack, "sodMinReasonLength", ov).value;
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < 1) {
    throw new EngineError("INVALID_PARAM",
      "param sodMinReasonLength must be a whole number of at least 1",
      { key: "sodMinReasonLength", value: String(v) });
  }
  return v;
}
