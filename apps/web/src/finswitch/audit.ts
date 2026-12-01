import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { FEATURE } from "./words";
import type { FinSwitchAction } from "./state";

/** The audit line for a finance switch: who, which, on or off. An undo
 * is its own line (the trail is append only). */
export function finSwitchAudit(a: FinSwitchAction, c: AuditCtx)
  : AuditAddition | null {
  if (a.type === "fin-switch") {
    return c.make(`setup.fin-${a.on ? "on" : "off"}`, "setup",
      { kind: "fin-switch", id: a.feature,
        label: FEATURE[a.feature].title.en },
      `${c.who} switched ${FEATURE[a.feature].title.en} ` +
        `${a.on ? "on" : "off"}.`);
  }
  const e = c.s.finLog.find((x) => x.id === a.id);
  if (e === undefined) return null;
  return c.make("setup.fin-undone", "setup",
    { kind: "fin-switch", id: e.feature,
      label: FEATURE[e.feature].title.en },
    `${c.who} took back a change to ${FEATURE[e.feature].title.en}.`);
}
