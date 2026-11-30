import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import { FEATURE } from "./words";
import type { TalentSwitchAction } from "./state";

/** The audit line for a switch of a talent extra: who, which, on or off.
 * An undo is its own line (the trail is append only). */
export function talentSwitchAudit(a: TalentSwitchAction, c: AuditCtx)
  : AuditAddition | null {
  if (a.type === "talent-switch") {
    return c.make(`setup.talent-${a.on ? "on" : "off"}`, "setup",
      { kind: "talent-extras", id: a.feature,
        label: FEATURE[a.feature].title.en },
      `${c.who} switched ${FEATURE[a.feature].title.en} ` +
        `${a.on ? "on" : "off"}.`);
  }
  const e = c.s.talentLog.find((x) => x.id === a.id);
  if (e === undefined) return null;
  return c.make("setup.talent-undone", "setup",
    { kind: "talent-extras", id: e.feature,
      label: FEATURE[e.feature].title.en },
    `${c.who} took back a change to ${FEATURE[e.feature].title.en}.`);
}
