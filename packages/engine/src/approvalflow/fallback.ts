import { MAX_WALK, type FlowRules } from "./rules";
import { problem, type Problem } from "./types";

/**
 * The role a request goes to when nobody but the requester or preparer
 * holds the role it was meant for. The built-in chain (rule pack
 * `builtInFallback`) is the default; a company may set its own next
 * role for any role, or stop the chain at a role (empty entry).
 */
export type FallbackChain = Readonly<Record<string, string>>;

/** The stored chain, keeping role-key to role-key entries only. */
export function readFallbackChain(raw: unknown): FallbackChain | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const entries = Object.entries(raw as Record<string, unknown>)
    .filter((e): e is [string, string] => typeof e[1] === "string");
  return Object.fromEntries(entries);
}

/** The next role up from `roleKey`, or null at the top. */
export function nextRoleKey(
  chain: FallbackChain | null,
  roleKey: string,
  rules: Pick<FlowRules, "builtInFallback">,
): string | null {
  const own = chain && Object.hasOwn(chain, roleKey)
    ? chain[roleKey] : undefined;
  const builtIn = Object.hasOwn(rules.builtInFallback, roleKey)
    ? rules.builtInFallback[roleKey] : undefined;
  const next = own !== undefined ? own : builtIn;
  return next ? next : null;
}

/** The role, then each role above it, once each (loop safe). */
export function escalationPath(
  chain: FallbackChain | null,
  roleKey: string,
  rules: Pick<FlowRules, "builtInFallback">,
): string[] {
  const path = [roleKey];
  let current = nextRoleKey(chain, roleKey, rules);
  while (current && !path.includes(current) && path.length < MAX_WALK) {
    path.push(current);
    current = nextRoleKey(chain, current, rules);
  }
  return path;
}

/** Why a chain cannot be saved (unknown role, or a loop), or null. */
export function chainProblem(
  chain: FallbackChain,
  roleKeys: readonly string[],
  rules: Pick<FlowRules, "builtInFallback">,
): Problem | null {
  const known = new Set(roleKeys);
  for (const [from, to] of Object.entries(chain)) {
    if (!known.has(from)) return problem("FALLBACK_NO_ROLE", { role: from });
    if (to && !known.has(to)) {
      return problem("FALLBACK_NO_TARGET", { role: to, from });
    }
  }
  for (const start of roleKeys) {
    const seen = new Set<string>([start]);
    let current = nextRoleKey(chain, start, rules);
    while (current) {
      if (seen.has(current)) {
        return problem("FALLBACK_LOOP", { role: current });
      }
      seen.add(current);
      current = nextRoleKey(chain, current, rules);
    }
  }
  return null;
}
