/**
 * Gap AD-9 (Oracle AME approver groups and escalation chains, configurable): the role a request goes to when nobody
 * but the requester or preparer holds the role it was meant for. The built-in chain (accountant, finance manager,
 * general manager, administrators) stays the default; a company may set its own next role for any role, or stop the
 * chain at a role (empty entry). Pure, so the rules are unit-tested; next-fallback.ts applies them.
 */

export type FallbackChain = Readonly<Record<string, string>>;

/** The chain used when the company has not set its own (the order before AD-9). */
export const BUILT_IN_FALLBACK: FallbackChain = {
  accountant: "finance-manager",
  "finance-manager": "general-manager",
  "hr-officer": "general-manager",
  "hr-manager": "general-manager",
  "sales-manager": "general-manager",
  "sales-executive": "sales-manager",
  procurement: "general-manager",
  "yard-supervisor": "general-manager",
  "legal-manager": "general-manager",
  lawyer: "legal-manager",
  "general-manager": "admin",
};

/** The stored chain, keeping only role-key to role-key entries; null when nothing usable is stored. */
export function readFallbackChain(raw: unknown): FallbackChain | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const entries = Object.entries(raw as Record<string, unknown>).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string",
  );
  return Object.fromEntries(entries);
}

/** The next role key up from `roleKey`, or null at the top. The company's entry wins over the built-in one. */
export function nextRoleKey(chain: FallbackChain | null, roleKey: string): string | null {
  const own = chain && Object.prototype.hasOwnProperty.call(chain, roleKey) ? chain[roleKey] : undefined;
  const next = own !== undefined ? own : BUILT_IN_FALLBACK[roleKey];
  return next ? next : null;
}

/** Why a chain cannot be saved (a role that does not exist, or a loop), or null when it is fine. */
export function chainProblem(chain: FallbackChain, roleKeys: readonly string[]): string | null {
  const known = new Set(roleKeys);
  for (const [from, to] of Object.entries(chain)) {
    if (!known.has(from)) return `There is no role "${from}".`;
    if (to && !known.has(to)) return `There is no role "${to}" to send ${from}'s requests to.`;
  }
  for (const start of roleKeys) {
    const seen = new Set<string>([start]);
    let current = nextRoleKey(chain, start);
    while (current) {
      if (seen.has(current)) return `The chain makes a loop through "${current}": every chain must end at a top role.`;
      seen.add(current);
      current = nextRoleKey(chain, current);
    }
  }
  return null;
}
