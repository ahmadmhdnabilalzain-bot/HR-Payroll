import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { HirePlusAction } from "./state";
import { FEATURE } from "./words";

/** The audit line for a switch of a hiring extra: who, which, on or off.
 * An undo is its own line (the trail is append only). */
export function hirePlusAudit(a: HirePlusAction, c: AuditCtx)
  : AuditAddition | null {
  if (a.type === "hireplus-switch") {
    return c.make(`setup.hireplus-${a.on ? "on" : "off"}`, "setup",
      { kind: "hiring-extras", id: a.feature,
        label: FEATURE[a.feature].title.en },
      `${c.who} switched ${FEATURE[a.feature].title.en} ` +
        `${a.on ? "on" : "off"}.`);
  }
  const e = c.s.hireLog.find((x) => x.id === a.id);
  if (e === undefined) return null;
  return c.make("setup.hireplus-undone", "setup",
    { kind: "hiring-extras", id: e.feature,
      label: FEATURE[e.feature].title.en },
    `${c.who} took back a change to ${FEATURE[e.feature].title.en}.`);
}
