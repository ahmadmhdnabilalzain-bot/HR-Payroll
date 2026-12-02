/**
 * The optional features that the Setup switches turn on: the project
 * management module, the revenue forecast, the demo connectors, the
 * four security features (the sign-in network list, the mobile-code
 * sign-in step, support access and UAE Pass sign-in), the three C4
 * features (single sign-on, webhooks, notices by e-mail and chat), the
 * three B8 features (directory sync, chat and messaging notices,
 * signature providers), the pension extras (the GPSSA rate table and the
 * pension journal, shown inline on the pension pages; it owns no area),
 * the four pay extras (acct-split, bank-direct, dews, bonus-pool) and the
 * three B3 features (pre-boarding, the candidate portal, benefits and
 * perks), the geofence rules for clock-in (time.work-sites), and the sales
 * and service desk seats (the four seats the CRM module brings, read by
 * `seatHolders` in demo/seats.ts). The navigation registry and the section
 * views have no state in
 * hand (they take only a role, an area id or a section name), so the
 * switch slice writes the current switches here whenever they change,
 * and `featureAreaOn`, `featureSectionOn` read them. Writing the same
 * value twice is harmless (as talentx/switch/mirror.ts). OFF by default.
 */
export type FeatureId = "projects" | "forecast" | "demo-connectors" |
  "ip-allow-list" | "sign-in-code" | "support-access" | "uae-pass" |
  "sso" | "webhooks" | "notices" | "directory-sync" | "notice-channels" |
  "esign-provider" | "pension-extras" | "acct-split" | "bank-direct" |
  "dews" | "bonus-pool" | "preboarding" | "candidate" | "benefits" |
  "geofence" | "sales-seats";

/** The features the switch screen lists (`Switches.tsx`). The pay extras
 * (acct-split, bank-direct, dews, bonus-pool) come after the rest; each is
 * off by default. */
export const FEATURE_IDS: readonly FeatureId[] = ["projects", "forecast",
  "demo-connectors", "ip-allow-list", "sign-in-code", "support-access",
  "uae-pass", "sso", "webhooks", "notices", "pension-extras", "acct-split",
  "bank-direct", "dews", "bonus-pool", "geofence", "sales-seats",
  "preboarding", "candidate", "benefits"];

/** The three B8 features: each has its own Setup switch (see `Switch.tsx`). */
export const B8_FEATURE_IDS: readonly FeatureId[] = ["directory-sync",
  "notice-channels", "esign-provider"];

export type FeatureOn = Record<FeatureId, boolean>;

/** Any state that carries the feature switches. */
export interface FeatureOnSlice {
  featureOn: FeatureOn;
}

export const FEATURE_OFF: FeatureOn = { projects: false, forecast: false,
  "demo-connectors": false, "ip-allow-list": false, "sign-in-code": false,
  "support-access": false, "uae-pass": false, sso: false, webhooks: false,
  notices: false, "directory-sync": false, "notice-channels": false,
  "esign-provider": false, "pension-extras": false, "acct-split": false,
  "bank-direct": false, dews: false, "bonus-pool": false,
  preboarding: false, candidate: false, benefits: false,
  geofence: false, "sales-seats": false };

let current: FeatureOn = { ...FEATURE_OFF };

export function mirrorFeatures(on: FeatureOn): void {
  current = { ...on };
}

/**
 * The areas each feature owns (their areas.ts), by area id. A B8 feature's
 * own Setup entry (`setup.<feature>`) is not listed here: it is where the
 * switch is, so it stays listed while the feature is off.
 */
const AREA_OF = new Map<string, FeatureId>([
  ["time.projects", "projects"],
  ["time.project-resources", "projects"],
  ["pay.forecast", "forecast"],
  ["setup.demo-connectors", "demo-connectors"],
  ["setup.security-ip", "ip-allow-list"],
  ["setup.security-sign-in-code", "sign-in-code"],
  ["setup.security-support", "support-access"],
  ["setup.security-uae-pass", "uae-pass"],
  ["setup.sso", "sso"],
  ["setup.hook-events", "webhooks"],
  ["setup.hook-add", "webhooks"],
  ["setup.directory-sync-run", "directory-sync"],
  ["setup.directory-sync-log", "directory-sync"],
  ["setup.notice-channels-log", "notice-channels"],
  ["me.notice-channels", "notice-channels"],
  ["people.esign-send", "esign-provider"],
  ["people.esign-status", "esign-provider"],
  ["pay.acct-split", "acct-split"],
  ["me.acct-split", "acct-split"],
  ["time.work-sites", "geofence"],
  ["time.geofence-review", "geofence"],
]);

/** Area ids that start with a feature's name, for areas added later. */
const PREFIX: readonly [string, FeatureId][] = [
  ["projects", "projects"],
  ["pay.forecast", "forecast"],
  ["demo-connectors", "demo-connectors"],
  ["sso", "sso"],
  ["webhooks", "webhooks"],
  ["notices", "notices"],
  ["preboarding", "preboarding"],
  ["candidate", "candidate"],
  ["benefits", "benefits"],
];

/**
 * The sections each feature owns (their module.ts). A section's views are
 * gated by `featureSectionOn`, except the feature's Setup route (below).
 */
const SECTION_OF = new Map<string, FeatureId>([
  ["projects", "projects"],
  ["forecast", "forecast"],
  ["demo-connectors", "demo-connectors"],
  ["directory-sync", "directory-sync"],
  ["notice-channels", "notice-channels"],
  ["esign-provider", "esign-provider"],
  ["acct-split", "acct-split"],
  ["acct-split-me", "acct-split"],
  ["preboarding", "preboarding"],
  ["candidate", "candidate"],
  ["benefits", "benefits"],
]);

/** The route rest that stays open while a feature is off: its switch. */
const SETUP_REST = "setup";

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

/**
 * Sections that no feature owns are always on. A feature's section is off
 * while its switch is off, for every route in it except its Setup route
 * (`rest` starting with "setup"), so the switch can always be reached.
 */
export function featureSectionOn(section: string,
  rest: readonly string[] = []): boolean {
  const f = SECTION_OF.get(section);
  if (f === undefined || current[f]) return true;
  return rest[0] === SETUP_REST;
}

export const featureOn = (id: FeatureId): boolean => current[id];

/** Tests: back to everything off. */
export function resetFeatures(): void {
  current = { ...FEATURE_OFF };
}
