/**
 * The Setup switches of the optional features: the project management
 * module, the revenue forecast, the demo connectors, and the three C4
 * features (single sign-on, webhooks, notices by e-mail and chat). The
 * navigation registry and the section views have no state in hand (they
 * take only a role or a section name), so the switch
 * slice writes the current switches here whenever they change, and
 * `featureAreaOn` and `featureSectionOn` read them. Writing the same
 * value twice is harmless (as talentx/switch/mirror.ts). OFF by default.
 */
export type FeatureId = "projects" | "forecast" | "demo-connectors" |
  "sso" | "webhooks" | "notices";

export const FEATURE_IDS: readonly FeatureId[] = ["projects", "forecast",
  "demo-connectors", "sso", "webhooks", "notices"];

export type FeatureOn = Record<FeatureId, boolean>;

export const FEATURE_OFF: FeatureOn = { projects: false, forecast: false,
  "demo-connectors": false, sso: false, webhooks: false, notices: false };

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
  ["setup.sso", "sso"],
  ["setup.hook-events", "webhooks"],
  ["setup.hook-add", "webhooks"],
  ["me.demo-mailbox", "notices"],
]);

/** Area ids that start with a feature's name, for areas added later. */
const PREFIX: readonly [string, FeatureId][] = [
  ["projects", "projects"],
  ["pay.forecast", "forecast"],
  ["demo-connectors", "demo-connectors"],
  ["sso", "sso"],
  ["webhooks", "webhooks"],
  ["notices", "notices"],
];

/** The sections each feature owns (their module.ts). */
const SECTION_OF = new Map<string, FeatureId>([
  ["projects", "projects"],
  ["forecast", "forecast"],
  ["demo-connectors", "demo-connectors"],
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
