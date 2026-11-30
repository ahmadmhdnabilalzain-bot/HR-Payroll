import { fils, type Fils } from "../money";
import type { BulkCaps } from "./bulk";
import type { ApproverType, LevelDefinition, LevelMode } from "./chain";
import { parseExpression, type ExprGroup } from "./expression";
import { readFallbackChain, type FallbackChain } from "./fallback";
import { parseSubChainDefs } from "./subchains";
import { flowError, problem } from "./types";

/**
 * A stored rule set for one subject type: rules (a condition expression
 * and the levels it gives), an optional fallback chain and bulk limits.
 * Stored as JSON with money as digit strings of fils; `parseRuleSet`
 * checks it before saving, `readRuleSet` never throws.
 */
export interface FlowRule {
  id: string;
  priority: number;
  when: ExprGroup | null;
  levels: LevelDefinition[];
}

export interface BulkSettings {
  enabled: boolean;
  max: number;
  caps: BulkCaps;
  roleCaps: Record<string, BulkCaps> | null;
}

export interface FlowRuleSet {
  rules: FlowRule[];
  fallback: FallbackChain | null;
  bulk: BulkSettings | null;
}

/** Tuning, not rules: how big one stored rule set may be. */
export const MAX_RULES = 20;
export const MAX_LEVELS = 10;

type Raw = Record<string, unknown>;
const TYPES: readonly string[] = ["FIXED", "LINE_MANAGER", "MANAGER_CHAIN",
  "ROLE_BRANCHES", "MANAGER_LIMIT", "SUB_CHAINS"];
const shape = () => flowError(problem("RULESET_SHAPE"));
const obj = (v: unknown): Raw => {
  if (typeof v !== "object" || v === null || Array.isArray(v)) throw shape();
  return v as Raw;
};
const texts = (v: unknown): string[] => {
  if (v === undefined) return [];
  if (!Array.isArray(v) || !v.every((x) => typeof x === "string")) {
    throw shape();
  }
  return v as string[];
};

function money(v: unknown): Fils {
  if (typeof v === "string" && /^\d{1,15}$/.test(v)) return fils(BigInt(v));
  throw flowError(problem("RULESET_AMOUNT"));
}

function parseLevel(raw: unknown, index: number): LevelDefinition {
  const r = obj(raw);
  const name = typeof r.name === "string" ? r.name.trim() : "";
  if (name === "" || name.length > 80) throw shape();
  const type = (r.approverType ?? "FIXED") as string;
  if (!TYPES.includes(type)) throw shape();
  const mode = (r.mode ?? "ANY") as string;
  if (mode !== "ANY" && mode !== "ALL") throw shape();
  const depth = r.managerDepth === undefined ? 1 : Number(r.managerDepth);
  if (!Number.isInteger(depth) || depth < 1 || depth > 5) throw shape();
  if (type === "SUB_CHAINS") parseSubChainDefs(r.subChains);
  const roleId = typeof r.roleId === "string" && r.roleId ? r.roleId : null;
  return { levelNo: index + 1, name, roleId, userIds: texts(r.userIds),
    mode: mode as LevelMode, minAmount: money(r.minAmount ?? "0"),
    approverType: type as ApproverType, managerDepth: depth,
    branchRoleIds: texts(r.branchRoleIds), subChains: r.subChains,
    finalApproverOnly: r.finalApproverOnly === true };
}

function parseRule(raw: unknown): FlowRule {
  const r = obj(raw);
  if (typeof r.id !== "string" || !/^[a-z0-9-]{1,40}$/.test(r.id)) {
    throw shape();
  }
  const prio = r.priority === undefined ? 0 : Number(r.priority);
  if (!Number.isInteger(prio) || prio < -1000 || prio > 1000) throw shape();
  const levels = Array.isArray(r.levels) ? r.levels : [];
  if (levels.length === 0 || levels.length > MAX_LEVELS) {
    throw flowError(problem("RULESET_LEVELS", { max: String(MAX_LEVELS) }));
  }
  return { id: r.id, priority: prio, when: parseExpression(r.when ?? null),
    levels: levels.map(parseLevel) };
}

function parseCaps(raw: unknown): BulkCaps {
  const r = obj(raw);
  return { maxItem: money(r.maxItem), maxTotal: money(r.maxTotal) };
}

function parseBulk(raw: unknown): BulkSettings {
  const r = obj(raw);
  const max = Number(r.max);
  if (typeof r.enabled !== "boolean") throw shape();
  if (!Number.isInteger(max) || max < 1 || max > 200) throw shape();
  const role = r.roleCaps === undefined || r.roleCaps === null ? null
    : Object.fromEntries(Object.entries(obj(r.roleCaps))
      .map(([k, v]) => [k, parseCaps(v)]));
  return { enabled: r.enabled, max, caps: parseCaps(r), roleCaps: role };
}

/** The rule set checked and cleaned; throws an EngineError. */
export function parseRuleSet(raw: unknown): FlowRuleSet {
  const r = obj(raw);
  const rules = Array.isArray(r.rules) ? r.rules : [];
  if (rules.length === 0 || rules.length > MAX_RULES) {
    throw flowError(problem("RULESET_RULES", { max: String(MAX_RULES) }));
  }
  const parsed = rules.map(parseRule);
  if (new Set(parsed.map((p) => p.id)).size !== parsed.length) {
    throw shape();
  }
  return { rules: parsed,
    fallback: r.fallback == null ? null : readFallbackChain(r.fallback),
    bulk: r.bulk == null ? null : parseBulk(r.bulk) };
}

/** The stored rule set, or null when absent or unreadable. */
export function readRuleSet(raw: unknown): FlowRuleSet | null {
  if (raw === null || raw === undefined) return null;
  try {
    return parseRuleSet(raw);
  } catch {
    return null;
  }
}
