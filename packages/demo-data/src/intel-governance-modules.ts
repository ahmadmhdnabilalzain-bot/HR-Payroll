/**
 * Intelligence and governance modules: the registry (spec 0.1). Seven
 * modules, the settings each adds, and two flag tables: what a REAL
 * tenant gets by default per sector, and what the DEMO tenant shows.
 * The tenant module registry is not on this branch (docs/specs/
 * 2026-11-29-tenant-configuration.md is a spec), so this is the one
 * place a tenant reads; `modulesFor` is the one function a real
 * registry replaces. No client name appears here.
 */

export type GovModuleId = "fraud" | "stepup" | "passport" | "binder" |
  "latency" | "routing" | "lawwatch";

export const GOV_MODULE_IDS: readonly GovModuleId[] = ["fraud", "stepup",
  "passport", "binder", "latency", "routing", "lawwatch"];

export type GovSector = "bank" | "insurer" | "sme";
export type TenantKind = "real" | "demo";

export interface GovSetting {
  key: string;
  module: GovModuleId;
  label: string;
  unit: string;
  default: number;
  min: number;
  max: number;
  /** One line shown beside the setting. */
  note: string;
  /** A gate a real tenant fills in; the demo tenant is not shown it. */
  realOnly?: boolean;
}

export const GOV_SETTINGS: readonly GovSetting[] = [
  { key: "fraud.ibanWindowDays", module: "fraud", unit: "days",
    label: "Account change counts as close to the pay date within",
    default: 14, min: 1, max: 60,
    note: "A changed account inside this window before pay day needs " +
      "checking." },
  { key: "fraud.dormantDays", module: "fraud", unit: "days",
    label: "Paid with no activity for", default: 45, min: 14, max: 180,
    note: "Attendance, sign-in and approved leave are all absent for this long." },
  { key: "fraud.newJoinerDays", module: "fraud", unit: "days",
    label: "A new joiner is someone who joined within", default: 60,
    min: 14, max: 120, note: "New joiners with no papers on file are " +
      "listed." },
  { key: "stepup.coolingOffHours", module: "stepup", unit: "hours",
    label: "Cooling-off after the confirmation", default: 24, min: 0,
    max: 168, note: "An account change takes effect after this wait." },
  { key: "stepup.cutoffDays", module: "stepup", unit: "days",
    label: "Close to a pay run means within", default: 3, min: 0,
    max: 14, note: "A change confirmed this close applies from the " +
      "next run." },
  { key: "passport.warnDays", module: "passport", unit: "days",
    label: "Warn when a paper ends within", default: 30, min: 7, max: 90,
    note: "The worker is still cleared, with a warning." },
  { key: "binder.retentionDays", module: "binder", unit: "days",
    label: "Keep a compiled binder for", default: 0, min: 0, max: 3650,
    note: "Required (above 0) before a real tenant switches the binder " +
      "on. The client decides the period." },
  { key: "latency.minGroup", module: "latency", unit: "requests",
    label: "Smallest group shown", default: 5, min: 2, max: 50,
    note: "A cell with fewer requests is hidden. The research note " +
      "suggests 10 for managers; they do not see this page." },
  { key: "routing.slaHours", module: "routing", unit: "hours",
    label: "A step is late after", default: 24, min: 4, max: 168,
    note: "A late step goes to the next delegate inside the signing " +
      "table." },
  { key: "routing.autoApply", module: "routing", unit: "on or off",
    label: "Apply a reroute without a person", default: 0, min: 0,
    max: 1, note: "Off: each reroute is a proposal a person confirms." },
  // Gates (register G01, G04, G05): a real tenant enters these first.
  { key: "fraud.purposeRecorded", module: "fraud",
    realOnly: true, unit: "on or off",
    label: "A purpose record is entered for payroll checks", default: 0,
    min: 0, max: 1, note: "The record holds the lawful basis, the " +
      "retention and who may see findings. Kept in the company's own " +
      "register." },
  { key: "fraud.impactRef", module: "fraud",
    realOnly: true, unit: "reference number",
    label: "Impact assessment reference for payroll checks", default: 0,
    min: 0, max: 99999999, note: "0 means none. Enter the reference of " +
      "the company's own assessment; this page does not hold it." },
  { key: "passport.papersEntered", module: "passport",
    realOnly: true, unit: "on or off",
    label: "The papers this company's own rules require are entered",
    default: 0, min: 0, max: 1, note: "The company lists them itself; " +
      "nothing here says a paper is required." },
  { key: "binder.purposeRecorded", module: "binder",
    realOnly: true, unit: "on or off",
    label: "A purpose record is entered for the case binder", default: 0,
    min: 0, max: 1, note: "Needed, with a retention period, before a " +
      "real tenant switches the binder on." },
];

export const settingOf = (key: string): GovSetting | undefined =>
  GOV_SETTINGS.find((s) => s.key === key);

/** Defaults a tenant starts from, then the stored values on top. */
export function settingValue(key: string,
  stored: Readonly<Record<string, number>>): number {
  const s = settingOf(key);
  const v = stored[key] ?? s?.default ?? 0;
  return s === undefined ? v : Math.min(s.max, Math.max(s.min, v));
}

export interface GovModule {
  id: GovModuleId;
  title: string;
  job: string;
  /** Legal register rows proposed for this module (not yet filed). */
  proposedRows: readonly string[];
  /** Plain words next to the switch: the residual risk. */
  residual: string;
}

export const GOV_MODULES: readonly GovModule[] = [
  { id: "fraud", title: "Payroll checks",
    job: "Finds payroll records that need a person's look.",
    proposedRows: ["G01", "G02"],
    residual: "Analyses employee data. A person reviews every finding; " +
      "nothing happens to anyone automatically." },
  { id: "stepup", title: "Step-up approval",
    job: "A second person and a second device for money that moves.",
    proposedRows: ["G03"],
    residual: "The demo code is simulated. Real strength needs passkeys " +
      "and the backend." },
  { id: "passport", title: "Site passport",
    job: "Clears a worker for a client site while papers are in date.",
    proposedRows: ["G04"],
    residual: "Holds papers' end dates. Built for site-based work; " +
      "hidden where it does not fit." },
  { id: "binder", title: "Case binder",
    job: "Compiles one person's records for a case into one file.",
    proposedRows: ["G05"],
    residual: "Pulls one person's records together. Needs a purpose, a " +
      "reason per case and a retention period. Makes no claim about " +
      "admissibility." },
  { id: "latency", title: "Approval speed",
    job: "Shows where approvals wait, by department and kind.",
    proposedRows: ["G01"],
    residual: "Process data. Small groups are hidden; no person is " +
      "named or ranked." },
  { id: "routing", title: "Approval routing",
    job: "Routes a stalled step to the next delegate in the table.",
    proposedRows: ["G06"],
    residual: "Keeps every required level; a person always signs." },
  { id: "lawwatch", title: "Law watch",
    job: "Tracks official sources and drafts suggested policy changes.",
    proposedRows: ["G07"],
    residual: "A reading aid. It fetches nothing in the demo and " +
      "publishes nothing, ever." },
];

type Flags = Record<GovModuleId, boolean>;

const f = (fraud: boolean, stepup: boolean, passport: boolean,
  binder: boolean): Flags => ({ fraud, stepup, passport, binder,
  latency: true, routing: true, lawwatch: true });

/** Spec 0.1: what each kind of tenant gets, per sector. */
export const GOV_FLAGS: Record<TenantKind, Record<GovSector, Flags>> = {
  // Register G01 and G04: payroll checks and the site passport are off
  // for every real tenant until the gates in `mayEnable` are met. The
  // spec's "on by sector" is not followed (the register governs).
  real: { bank: f(false, true, false, false),
    insurer: f(false, true, false, false),
    sme: f(false, false, false, false) },
  demo: { bank: f(true, true, false, true),
    insurer: f(true, true, false, true), sme: f(true, true, true, true) },
};

export const isSector = (x: string | null | undefined): x is GovSector =>
  x === "bank" || x === "insurer" || x === "sme";

/** `?tenant=real` shows the defaults a real client would get. */
export const tenantKindFrom = (search: string): TenantKind =>
  new URLSearchParams(search).get("tenant") === "real" ? "real" : "demo";

/** `?sector=sme` in the address, else the bank (the demo's company). */
export function sectorFrom(search: string): GovSector {
  const v = new URLSearchParams(search).get("sector");
  return isSector(v) ? v : "bank";
}

/** The module flags for a tenant; an override wins. */
export function modulesFor(kind: TenantKind, sector: GovSector,
  overrides: Partial<Flags> = {}): Flags {
  return { ...GOV_FLAGS[kind][sector], ...overrides };
}

/**
 * WPS sits behind the profile (tenant spec 2.2, LEDGER 24l): a bank is
 * excluded by text; an insurer is unconfirmed (the owner ruled the
 * route a setting, register SP01: the text is silent on insurers, so no
 * exclusion is stated); an SME is required. "Used" is what the binder
 * shows: the pay file section unless the route is excluded, with a plain
 * line while it is unconfirmed.
 */
export const WPS_MODE: Record<GovSector, "required" | "excluded" |
  "unconfirmed"> = { bank: "excluded", insurer: "unconfirmed",
  sme: "required" };

export const usesWps = (sector: GovSector): boolean =>
  WPS_MODE[sector] !== "excluded";

/** The route is not confirmed for this sector (the binder says so). */
export const wpsUnconfirmed = (sector: GovSector): boolean =>
  WPS_MODE[sector] === "unconfirmed";

/**
 * Can a real tenant switch the module on? Register G01: payroll checks
 * need a purpose record and an impact-assessment reference. G04: the
 * site passport needs the company's own list of papers. G05: the binder
 * needs a purpose record and a retention period. The demo tenant is
 * never held back.
 */
export function mayEnable(id: GovModuleId, kind: TenantKind,
  stored: Readonly<Record<string, number>>): string | null {
  if (kind !== "real") return null;
  const has = (key: string): boolean => settingValue(key, stored) > 0;
  if (id === "fraud") {
    if (!has("fraud.purposeRecorded")) {
      return "Enter the purpose record for payroll checks first.";
    }
    if (!has("fraud.impactRef")) {
      return "Enter the impact assessment reference first.";
    }
  }
  if (id === "passport" && !has("passport.papersEntered")) {
    return "Enter the papers this company's own rules require first.";
  }
  if (id === "binder") {
    if (!has("binder.retentionDays")) {
      return "Set how long a compiled binder is kept first.";
    }
    if (!has("binder.purposeRecorded")) {
      return "Enter the purpose record for the case binder first.";
    }
  }
  return null;
}
