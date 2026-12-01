/**
 * The optional features that the Setup switches turn on: the project
 * management module, the revenue forecast, the demo connectors, and the
 * three B3 features (pre-boarding, the candidate portal and benefits and
 * perks). This is the one switch mechanism: the feature switch reducer
 * (state.ts) is the only place a switch changes, and its log with undo
 * is the only history. The navigation registry and the section views
 * have no state in hand (they take only a role or a section name), so
 * the switch slice writes the current switches here whenever they
 * change, and `featureAreaOn`, `featureSectionOn` and `featureOn` read
 * them. Writing the same value twice is harmless (as talentx/switch/
 * mirror.ts). OFF by default.
 */
export type FeatureId = "projects" | "forecast" | "demo-connectors"
  | "preboarding" | "candidate" | "benefits";

export const FEATURE_IDS: readonly FeatureId[] = ["projects", "forecast",
  "demo-connectors", "preboarding", "candidate", "benefits"];

export type FeatureOn = Record<FeatureId, boolean>;

/** Any state that carries the feature switches. */
export interface FeatureOnSlice {
  featureOn: FeatureOn;
}

export const FEATURE_OFF: FeatureOn = { projects: false, forecast: false,
  "demo-connectors": false, preboarding: false, candidate: false,
  benefits: false };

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
]);

/** Area ids that start with a feature's name, for areas added later. */
const PREFIX: readonly [string, FeatureId][] = [
  ["projects", "projects"],
  ["pay.forecast", "forecast"],
  ["demo-connectors", "demo-connectors"],
  ["preboarding", "preboarding"],
  ["candidate", "candidate"],
  ["benefits", "benefits"],
];

/** The sections each feature owns (their module.ts). */
const SECTION_OF = new Map<string, FeatureId>([
  ["projects", "projects"],
  ["forecast", "forecast"],
  ["demo-connectors", "demo-connectors"],
  ["preboarding", "preboarding"],
  ["candidate", "candidate"],
  ["benefits", "benefits"],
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
