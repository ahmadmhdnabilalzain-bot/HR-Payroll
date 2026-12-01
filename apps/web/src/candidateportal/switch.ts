// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { audit, type AuditDef } from "../kernel/define";

/** The candidate portal's own switch (B3-P2). Off unless the latest
 * saved version says on. Same shape as the pre-boarding switch. */
export interface CandSettingsVersion {
  version: number;
  by: string;
  on: string;
  enabled: boolean;
}

export interface CandSwitchSlice {
  candSettings: CandSettingsVersion[];
}

export type CandSwitchAction = { type: "cand-settings"; by: string;
  on: string; enabled: boolean };

export const CAND_SWITCH_INITIAL: CandSwitchSlice = { candSettings: [] };

export const candEnabled = (s: Pick<CandSwitchSlice, "candSettings">)
  : boolean => s.candSettings.at(-1)?.enabled === true;

export function reduceCandSwitch<S extends CandSwitchSlice>(s: S,
  a: CandSwitchAction): S {
  if (a.type !== "cand-settings") return s;
  return { ...s, candSettings: [...s.candSettings, { version:
    s.candSettings.length + 1, by: a.by, on: a.on, enabled: a.enabled }] };
}

export const candSwitchAudit = (): AuditDef =>
  audit<CandSwitchAction>({ "cand-settings": true }, (a, c: AuditCtx)
    : AuditAddition => c.make("candidate.settings", "setup",
    { kind: "setting", id: "candidate", label: "Candidate portal" },
    `${c.who} switched the candidate portal ${a.enabled ? "on" : "off"}.`));
