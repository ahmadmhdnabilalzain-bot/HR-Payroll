import type { OpsSector, OpsSettings } from "../../demo/intel-ops-state";

/**
 * The module manifest of the intelligence and operations pack
 * (tenant-configuration spec 3.6 shape: id, title, requires, conflicts,
 * needsConnector, settings, defaults per profile, permissions, words).
 * Until the registry lands this list is read here; it moves into the
 * registry as one line. Defaults follow docs/specs/2026-11-29-intel-ops.md
 * and the legal register (docs/legal/register.md): a module whose row is
 * text-silent is off for a real tenant and on for the demo company; the
 * two field modules are off for a bank or an insurer.
 */

export type OpsModuleId = "clash" | "bus-factor" | "skills" | "ramp" |
  "one-on-one" | "role-creep" | "ppe" | "roll-call" | "housing" |
  "contractors";

export interface OpsModule {
  id: OpsModuleId;
  title: string;
  requires: readonly string[];
  conflicts: readonly string[];
  needsConnector: readonly string[];
  /** The settings keys this module adds (OpsSettings). */
  settings: readonly string[];
  /** Per sector profile: the default when the tenant has not chosen. */
  defaults: Record<OpsSector, boolean>;
  /** Off for a real tenant until switched on (register row). */
  gated: boolean;
  /** The register row that gates it. */
  register: string;
  permissions: readonly string[];
  words: readonly string[];
  /** Nav area ids the module owns; hidden with it. */
  areas: readonly string[];
}

const all = (b: boolean, i: boolean, s: boolean)
  : Record<OpsSector, boolean> => ({ bank: b, insurer: i, sme: s });

export const OPS_MODULES: readonly OpsModule[] = [
  { id: "clash", title: "Calendar clash checker", requires: [],
    conflicts: [], needsConnector: [],
    settings: ["holidayAdd", "holidayDrop", "prayer"],
    defaults: all(true, true, true), gated: false, register: "L05, L06, L07",
    permissions: ["intel.clash"], words: [], areas: ["intel.clash"] },
  { id: "bus-factor", title: "Bus-factor tester", requires: [],
    conflicts: [], needsConnector: [], settings: [],
    defaults: all(true, true, true), gated: false, register: "L16",
    permissions: ["intel.bus-factor"], words: [],
    areas: ["intel.bus-factor"] },
  { id: "skills", title: "Skills graph", requires: [], conflicts: [],
    needsConnector: [], settings: [], defaults: all(true, true, true),
    gated: true, register: "L08", permissions: ["intel.skills"],
    words: [], areas: ["intel.skills", "intel.my-skills"] },
  { id: "ramp", title: "Time to productivity", requires: [],
    conflicts: [], needsConnector: [], settings: [],
    defaults: all(true, true, true), gated: true, register: "L10",
    permissions: ["intel.ramp"], words: [], areas: ["intel.ramp"] },
  { id: "one-on-one", title: "1-on-1 copilot", requires: ["clash"],
    conflicts: [], needsConnector: ["slack", "jira"], settings: [],
    defaults: all(true, true, true), gated: true, register: "L09",
    permissions: ["intel.one-on-one"], words: [],
    areas: ["intel.one-on-one", "intel.my-one-on-ones"] },
  { id: "role-creep", title: "Role-creep indicator", requires: [],
    conflicts: [], needsConnector: [], settings: ["creep"],
    defaults: all(true, true, true), gated: true, register: "L11",
    permissions: ["intel.role-creep"], words: [],
    areas: ["intel.role-creep"] },
  { id: "ppe", title: "PPE and uniform", requires: [], conflicts: [],
    needsConnector: [], settings: ["reorderDays"],
    defaults: all(false, false, true), gated: true, register: "L12",
    permissions: ["intel.ppe"], words: [],
    areas: ["intel.ppe", "intel.my-kit"] },
  { id: "roll-call", title: "Emergency roll-call", requires: [],
    conflicts: [], needsConnector: ["push", "whatsapp", "sms"],
    settings: [], defaults: all(true, true, true), gated: true,
    register: "L13", permissions: ["intel.roll-call"], words: [],
    areas: ["intel.roll-call", "intel.my-roll-call"] },
  { id: "housing", title: "Housing and bed-space", requires: [],
    conflicts: [], needsConnector: [], settings: ["municipal"],
    defaults: all(false, false, true), gated: true, register: "L14",
    permissions: ["intel.housing"], words: [],
    areas: ["intel.housing"] },
  { id: "contractors", title: "Contractor misclassification shield",
    requires: [], conflicts: [], needsConnector: [],
    settings: ["tenureMonths"], defaults: all(true, true, true),
    gated: true, register: "L15", permissions: ["intel.contractors"],
    words: [], areas: ["intel.contractors"] },
];

export const moduleOf = (id: string): OpsModule | undefined =>
  OPS_MODULES.find((m) => m.id === id);

/** The switch the tenant has: an HR choice, else the default. */
export function defaultOn(m: OpsModule, set: Pick<OpsSettings, "sector" |
  "demo">): boolean {
  if (!set.demo && m.gated) return false;
  return m.defaults[set.sector];
}

type Flags = Pick<OpsSettings, "sector" | "demo" | "on">;

/** The one selector every surface reads (spec 2.7): is it on? */
export function enabled(set: Flags, id: OpsModuleId): boolean {
  const m = moduleOf(id);
  if (m === undefined) return false;
  const chosen = set.on[id];
  const own = chosen ?? defaultOn(m, set);
  return own && m.requires.every((r) => enabled(set, r as OpsModuleId));
}

/** Area ids that are hidden now: no nav, palette or section entry. */
export function hiddenAreaIds(set: Flags): string[] {
  return OPS_MODULES.filter((m) => !enabled(set, m.id))
    .flatMap((m) => [...m.areas]);
}

/** Why a module is off, in words for the "not on" page. */
export function offReason(set: Flags, id: OpsModuleId): string {
  const m = moduleOf(id);
  if (m === undefined) return "This page does not exist.";
  if (set.on[id] === false) return "It was switched off in Settings.";
  const need = m.requires.find((r) => !enabled(set, r as OpsModuleId));
  if (need !== undefined) return `It needs ${moduleOf(need)?.title ?? need}.`;
  if (!set.demo && m.gated) return `It stays off until HR switches it ` +
    `on (legal register ${m.register}).`;
  return `It is off for the ${set.sector} profile.`;
}
