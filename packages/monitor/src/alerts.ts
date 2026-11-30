/**
 * Alert rules, evaluated when a report arrives. Two kinds: a threshold
 * (N occurrences of one fingerprint within M minutes) and a new
 * fingerprint (never seen before). Each names who is told: a seat (the
 * IT manager's chair) or a role. Pure; no clock is read, the report's
 * own time is the "now".
 */
export interface Notify {
  kind: "seat" | "role";
  id: string;
}

interface RuleBase {
  id: string;
  name: string;
  notify: Notify;
  enabled: boolean;
}

export type AlertRule =
  | RuleBase & { kind: "threshold"; count: number; minutes: number }
  | RuleBase & { kind: "new" };

export interface Occurrence {
  fingerprint: string;
  at: string;
  count: number;
}

export interface FiredAlert {
  ruleId: string;
  fingerprint: string;
  notify: Notify;
  reason: "threshold" | "new";
  /** Occurrences in the window (threshold) or in the report (new). */
  total: number;
}

export const MAX_RULES = 20;
const MINUTE = 60_000;

/** Why a rule set may not be saved, or null when it may. */
export function rulesProblem(rules: readonly AlertRule[]): string | null {
  if (rules.length > MAX_RULES) return "too-many";
  const ids = new Set(rules.map((r) => r.id));
  if (ids.size !== rules.length) return "duplicate-id";
  for (const r of rules) {
    if (r.name.trim() === "") return "name";
    if (r.kind === "threshold" && (!Number.isSafeInteger(r.count) ||
      r.count < 1 || r.count > 10000 || !Number.isSafeInteger(r.minutes) ||
      r.minutes < 1 || r.minutes > 1440)) return "threshold";
  }
  return null;
}

/**
 * The alerts `incoming` fires, given every earlier occurrence. A
 * threshold fires once, on the report that crosses it.
 */
export function evaluateAlerts(rules: readonly AlertRule[],
  history: readonly Occurrence[], incoming: Occurrence): FiredAlert[] {
  const at = Date.parse(incoming.at);
  const same = history.filter((h) => h.fingerprint ===
    incoming.fingerprint);
  const out: FiredAlert[] = [];
  for (const r of rules) {
    if (!r.enabled) continue;
    const base = { ruleId: r.id, fingerprint: incoming.fingerprint,
      notify: r.notify };
    if (r.kind === "new") {
      if (same.length === 0) {
        out.push({ ...base, reason: "new", total: incoming.count });
      }
      continue;
    }
    const from = at - r.minutes * MINUTE;
    const before = same.filter((h) => {
      const t = Date.parse(h.at);
      return t > from && t <= at;
    }).reduce((n, h) => n + h.count, 0);
    const after = before + incoming.count;
    if (before < r.count && after >= r.count) {
      out.push({ ...base, reason: "threshold", total: after });
    }
  }
  return out;
}
