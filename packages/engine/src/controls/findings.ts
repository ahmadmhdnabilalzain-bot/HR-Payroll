import { conflictsIn, type SodRule } from "./sod";

export interface PersonRights {
  id: string;
  rights: ReadonlySet<string>;
  roleIds: readonly string[];
}

export interface SodFinding { personId: string; ruleId: string;
  action: "WARN" | "BLOCK" }

/** Every conflict each person holds now, in people then rule order. */
export function sodFindings(people: readonly PersonRights[],
  rules: readonly SodRule[]): SodFinding[] {
  return people.flatMap((p) => conflictsIn(p, rules).map((r) => ({
    personId: p.id, ruleId: r.id, action: r.action })));
}
