// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { audit, type AuditDef } from "../kernel/define";

/** The benefits module's own switch (B3-B3). Off unless the latest saved
 * version says on. Records only: nothing here touches the pay run. */
export interface BenSettingsVersion {
  version: number;
  by: string;
  on: string;
  enabled: boolean;
}

export interface BenSwitchSlice {
  benSettings: BenSettingsVersion[];
}

export type BenSwitchAction = { type: "ben-settings"; by: string; on: string;
  enabled: boolean };

export const BEN_SWITCH_INITIAL: BenSwitchSlice = { benSettings: [] };

export const benEnabled = (s: Pick<BenSwitchSlice, "benSettings">): boolean =>
  s.benSettings.at(-1)?.enabled === true;

export function reduceBenSwitch<S extends BenSwitchSlice>(s: S,
  a: BenSwitchAction): S {
  if (a.type !== "ben-settings") return s;
  return { ...s, benSettings: [...s.benSettings, { version:
    s.benSettings.length + 1, by: a.by, on: a.on, enabled: a.enabled }] };
}

export const benSwitchAudit = (): AuditDef =>
  audit<BenSwitchAction>({ "ben-settings": true }, (a, c: AuditCtx)
    : AuditAddition => c.make("benefits.settings", "setup",
    { kind: "setting", id: "benefits", label: "Benefits and perks" },
    `${c.who} switched benefits and perks ${a.enabled ? "on" : "off"}.`));
