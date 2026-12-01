import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import type { ValuesAction } from "./state";

/** The audit line for a change to the core values: who, which value.
 * The handler sees the state from before the action, so a removed
 * value's name is still there. */
export function valuesAudit(a: ValuesAction, c: AuditCtx)
  : AuditAddition | null {
  if (a.type === "val-save") {
    const added = a.id === null;
    const label = a.name.en.trim();
    return c.make(added ? "setup.value-added" : "setup.value-changed",
      "setup", { kind: "perf-values", id: a.id ?? "new", label },
      `${c.who} ${added ? "added" : "changed"} the core value ${label}.`);
  }
  const v = c.s.perfValues.find((x) => x.id === a.id);
  if (v === undefined) return null;
  return c.make("setup.value-removed", "setup",
    { kind: "perf-values", id: v.id, label: v.name.en },
    `${c.who} removed the core value ${v.name.en}.`);
}
