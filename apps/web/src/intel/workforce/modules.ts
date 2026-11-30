import type { ModuleId, Profile } from "./types";

/**
 * Registration of the four modules as data (tenant spec 3.6, 2.4).
 * The tenant kernel's registry is not on this branch, so this is the
 * declaration it will import: each module names what it requires, the
 * settings it adds, its default flag for a demo tenant and for a real
 * one, the areas it shows, and the legal gate the advisor recorded.
 * Disabling a module hides it; its data stays and returns on enabling.
 */
export interface ModuleDef {
  id: ModuleId;
  title: string;
  requires: readonly string[];
  /** Settings this module adds to the tenant configuration. */
  settings: readonly string[];
  defaults: { demo: boolean; real: boolean };
  /** Sector profiles that have it on by default when real. */
  profiles: readonly Profile[];
  areas: readonly string[];
  /** The legal gate in one line (docs/legal/register.md, 24t). */
  gate: string;
  /** The residual risk written next to the switch (24t rule 3). */
  risk: string;
}

export const WORKFORCE_MODULES: readonly ModuleDef[] = [
  { id: "intel.whatif", title: "Labour-law what-if",
    requires: ["pay-run", "people"],
    settings: ["intel.regulatedRolesOn"],
    defaults: { demo: true, real: true },
    profiles: ["bank", "insurer", "sme"], areas: ["intel.whatif"],
    gate: "Figures and F&P steps supported by the text read; no " +
      "probability (none exists in the text).",
    risk: "Figures use conventions where the engine has no rule (notice " +
      "pay, the Art 47 wage basis); each says so." },
  { id: "intel.emiratisation", title: "Emiratisation optimiser",
    requires: ["people"],
    settings: ["intel.emiratisation.regime", "intel.emiratisation.target",
      "intel.emiratisation.targetSource", "intel.emiratisation.counting",
      "intel.emiratisation.permitFee"],
    defaults: { demo: true, real: true },
    profiles: ["bank", "insurer", "sme"], areas: ["intel.emiratisation"],
    gate: "Targets as read (CBUAE release 22 April 2026); the fine is a " +
      "planning estimate from a secondary figure, never an amount owed " +
      "(register SP04); class and fee tables entered by a person.",
    risk: "A sector target is not a quota for one company; the counting " +
      "rule is the client's to confirm." },
  { id: "intel.org-merge", title: "Structure sandbox",
    requires: ["people"], settings: [],
    defaults: { demo: true, real: false },
    profiles: [], areas: ["intel.org-merge", "intel.org-merge-shared"],
    gate: "Text silent on restructuring: sandbox only, no notification " +
      "or consultation feature.",
    risk: "Drafts name people; visible to HR and, once shared, the " +
      "General manager; the chairman sees totals only." },
  { id: "intel.pay-equity", title: "Pay equity",
    requires: ["people", "appraisals"], settings: [],
    defaults: { demo: true, real: false }, profiles: [],
    areas: ["intel.pay-equity"],
    gate: "No text read: aggregates only, groups under five hidden, " +
      "no person flagged.",
    risk: "Pay by gender and nationality is sensitive; a screening view, " +
      "not a finding." },
];

export const moduleDef = (id: ModuleId): ModuleDef =>
  WORKFORCE_MODULES.find((m) => m.id === id)!;
