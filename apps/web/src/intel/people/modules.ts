import {
  INTEL_ACCESS_SYSTEMS,
  KNOWLEDGE_CONSENT,
  KNOWLEDGE_RETENTION_MONTHS,
  SURVEY_CONSENT,
  ALUMNI_CONSENT,
} from "./data";

/**
 * The ten modules of the people and culture intelligence set, in the
 * shape the tenant-configuration registry will take (spec 3.6): an id,
 * a default per profile, the settings it adds, and the gate written
 * next to its switch (LEDGER 24t: a feature with a residual legal risk
 * ships off for real tenants, with the risk beside the switch).
 *
 * No client name is used anywhere here. "Demo" is the profile of the
 * sandbox tenant; bank, insurer and SME are the sector defaults.
 */

export type ModuleId = "exit.regulated" | "exit.knowledge" | "exit.survey" |
  "whistle" | "decisions" | "retention" | "pulse" | "dataroom" | "esg" |
  "alumni";

export type Profile = "demo" | "bank" | "insurer" | "sme";

export const PROFILES: readonly Profile[] = ["demo", "bank", "insurer",
  "sme"];

export const PROFILE_WORD: Record<Profile, string> = { demo: "Demo tenant",
  bank: "Bank", insurer: "Insurer", sme: "Small or medium company" };

/** The settings these modules add to the tenant configuration. */
export interface IntelSettings {
  profile: Profile;
  flags: Record<ModuleId, boolean>;
  minGroup: number;
  /** Knowledge capture. */
  consentLine: string;
  retentionMonths: number;
  /** Follow-up survey. */
  surveyWording: string;
  surveyDays: number;
  /** Whistleblower. */
  reviewerGrant: "compliance_officer" | "auditor_readonly";
  securityReviewRef: string;
  /** Retention indicators. */
  impactRef: string;
  /** ESG report (register P08): where the emission and distance
   * figures come from; empty until the company enters it. */
  esgSourcesRef: string;
  /** Pulse: 5 is Friday. */
  pulseWeekday: number;
  /** Data room. */
  linkHours: number;
  /** Alumni. */
  alumniConsentLine: string;
  /** Exit: the access systems IT closes. */
  accessSystems: readonly string[];
}

export interface ModuleDef {
  id: ModuleId;
  title: string;
  job: string;
  /** The gate and residual risk, shown beside the switch. */
  gate: string;
  defaults: Record<Profile, boolean>;
  /** Why this module cannot be switched on yet, or null. */
  needs(s: IntelSettings): string | null;
}

const on = (demo: boolean, bank: boolean, insurer = bank, sme = false):
  Record<Profile, boolean> => ({ demo, bank, insurer, sme });

const blank = (t: string): boolean => t.trim() === "";

export const MODULES: readonly ModuleDef[] = [
  { id: "exit.regulated", title: "Regulated roles in the exit flow",
    job: "Steps the Central Bank text asks for when an authorised " +
      "individual leaves, shown beside the settlement date.",
    gate: "As we read Fit and Proper Regulation C 4/2024 Art 4.11, 10.4 " +
      "and 10.5. HR enters who is regulated. Not a statement that any " +
      "exit is lawful.", defaults: on(true, true, true, false),
    needs: () => null },
  { id: "exit.knowledge", title: "Knowledge capture at exit",
    job: "Questions the leaver answers in writing or by voice, kept in a " +
      "searchable company wiki.",
    gate: "Needs a consent line and a retention period. No passwords or " +
      "keys are collected.", defaults: on(true, false),
    needs: (s) => blank(s.consentLine) || s.retentionMonths <= 0
      ? "Set a consent line and a retention period first." : null },
  { id: "exit.survey", title: "Follow-up exit survey",
    job: "A short anonymous survey 30 days after the last day, with the " +
      "leaver's consent.",
    gate: "Consent is recorded at exit. HR sees groups of five or more " +
      "only.", defaults: on(true, false),
    needs: (s) => blank(s.surveyWording)
      ? "Set the consent wording first." : null },
  { id: "whistle", title: "Anonymous concerns channel",
    job: "A separate service where anyone can raise a concern and talk " +
      "to HR and an independent reviewer.",
    gate: "No primary text was read on this. Real anonymity needs the " +
      "backend and a security review. Off for real tenants until the " +
      "review is recorded.", defaults: on(true, false),
    needs: (s) => s.profile !== "demo" && blank(s.securityReviewRef)
      ? "Record the security review reference first." : null },
  { id: "decisions", title: "Decision post-mortem log",
    job: "Expected outcomes recorded with big decisions and checked " +
      "later, by decision type.",
    gate: "Company decisions only. No ranking of people.",
    defaults: on(true, true, true, true), needs: () => null },
  { id: "retention", title: "Retention indicators",
    job: "Prompts for a conversation, from HR-owned data, with the basis " +
      "shown. No score.",
    gate: "This profiles individuals, so it is off for real tenants. Needs " +
      "an impact assessment reference. Never automated action.",
    defaults: on(true, false),
    needs: (s) => s.profile !== "demo" && blank(s.impactRef)
      ? "Record the impact assessment reference first." : null },
  { id: "pulse", title: "Anonymous weekly pulse",
    job: "One tap on Fridays; results for groups of five or more.",
    gate: "Individual views are not offered. Optional for staff.",
    defaults: on(true, false), needs: () => null },
  { id: "dataroom", title: "Investor and board data room",
    job: "A permissioned index of documents with expiring links and an " +
      "access log.", gate: "Finance enters documents. Links expire. " +
      "Every open is logged.", defaults: on(true, false),
    needs: () => null },
  { id: "esg", title: "ESG workforce report",
    job: "Pay parity, Emiratisation and diversity counts, and a " +
      "commuting estimate with its method.",
    gate: "Home area is declared by staff and used in groups only. " +
      "Distances and factors need a stated source.",
    defaults: on(true, false),
    needs: (s) => s.profile !== "demo" && blank(s.esgSourcesRef)
      ? "Record the emission and distance sources first." : null },
  { id: "alumni", title: "Alumni list and boomerang alert",
    job: "People who agreed at exit to hear about openings, matched to " +
      "open roles.", gate: "Only with consent given at exit; withdrawal " +
      "removes the entry.", defaults: on(true, false),
    needs: (s) => blank(s.alumniConsentLine)
      ? "Set the consent line first." : null },
];

export const moduleOf = (id: ModuleId): ModuleDef =>
  MODULES.find((m) => m.id === id)!;

export function defaultFlags(p: Profile): Record<ModuleId, boolean> {
  return Object.fromEntries(MODULES.map((m) => [m.id, m.defaults[p]])) as
    Record<ModuleId, boolean>;
}

export const INITIAL_SETTINGS: IntelSettings = {
  profile: "demo", flags: defaultFlags("demo"), minGroup: 5,
  consentLine: KNOWLEDGE_CONSENT,
  retentionMonths: KNOWLEDGE_RETENTION_MONTHS,
  surveyWording: SURVEY_CONSENT, surveyDays: 30,
  reviewerGrant: "compliance_officer", securityReviewRef: "",
  impactRef: "", esgSourcesRef: "", pulseWeekday: 5, linkHours: 72,
  alumniConsentLine: ALUMNI_CONSENT,
  accessSystems: INTEL_ACCESS_SYSTEMS,
};

/**
 * May this module be switched on? A module with a gate refuses until
 * the gate is met. The demo tenant meets the gates that ask for a
 * reference by being the demo (see `needs` of whistle and retention).
 */
export const refusalFor = (id: ModuleId, s: IntelSettings): string | null =>
  moduleOf(id).needs(s);
