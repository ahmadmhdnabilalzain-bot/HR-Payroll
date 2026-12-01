/**
 * The three optional features that the Setup switches turn on: the
 * project management module, the revenue forecast and the demo
 * connectors. The navigation registry and the section views have no
 * state in hand (they take only a role or a section name), so the switch
 * slice writes the current switches here whenever they change, and
 * `featureAreaOn` and `featureSectionOn` read them. Writing the same
 * value twice is harmless (as talentx/switch/mirror.ts). OFF by default.
 */
export type FeatureId = "projects" | "forecast" | "demo-connectors" |
  "acct-split" | "bank-direct" | "dews" | "bonus-pool";

/** The pay extras (acct-split, bank-direct, dews, bonus-pool) are listed
 * after the three original features; each is off by default. */
export const FEATURE_IDS: readonly FeatureId[] = ["projects", "forecast",
  "demo-connectors", "acct-split", "bank-direct", "dews", "bonus-pool"];

export type FeatureOn = Record<FeatureId, boolean>;

export const FEATURE_OFF: FeatureOn = { projects: false, forecast: false,
  "demo-connectors": false, "acct-split": false, "bank-direct": false,
  dews: false, "bonus-pool": false };

let current: FeatureOn = { ...FEATURE_OFF };

export function mirrorFeatures(on: FeatureOn): void {
  current = { ...on };
}

/** The areas each feature owns (their areas.ts), by area id. */
const AREA_OF = new Map<string, FeatureId>([
  ["time.projects", "projects"],
  ["time.project-resources", "projects"],
  ["pay.forecast", "forecast"],
  ["setup.demo-connectors", "demo-connectors"],
  ["pay.acct-split", "acct-split"],
  ["me.acct-split", "acct-split"],
]);

/** Area ids that start with a feature's name, for areas added later. */
const PREFIX: readonly [string, FeatureId][] = [
  ["projects", "projects"],
  ["pay.forecast", "forecast"],
  ["demo-connectors", "demo-connectors"],
];

/** The sections each feature owns (their module.ts). */
const SECTION_OF = new Map<string, FeatureId>([
  ["projects", "projects"],
  ["forecast", "forecast"],
  ["demo-connectors", "demo-connectors"],
  ["acct-split", "acct-split"],
  ["acct-split-me", "acct-split"],
]);

/** The feature an area belongs to, or null when no feature owns it. */
export function featureOfArea(areaId: string): FeatureId | null {
  const hit = AREA_OF.get(areaId);
  if (hit !== undefined) return hit;
  for (const [p, f] of PREFIX) {
    if (areaId === p || areaId.startsWith(`${p}.`)) return f;
  }
  return null;
}

/** Areas that no feature owns are always on. */
export function featureAreaOn(areaId: string): boolean {
  const f = featureOfArea(areaId);
  return f === null || current[f];
}

/** Sections that no feature owns are always on. */
export function featureSectionOn(section: string): boolean {
  const f = SECTION_OF.get(section);
  return f === undefined || current[f];
}

export const featureOn = (id: FeatureId): boolean => current[id];

/** Tests: back to everything off. */
export function resetFeatures(): void {
  current = { ...FEATURE_OFF };
}
