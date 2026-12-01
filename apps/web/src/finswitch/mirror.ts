/**
 * The three finance features (accounting connectors, reports by SFTP,
 * e-invoicing exchange) are OFF in the master: a company switches each
 * on under Setup. The navigation registry has no state in hand (its
 * functions take only a role), so the switch slice writes the current
 * switches here whenever they change, and `finAreaOn` reads them. Writing
 * the same value twice is harmless, so a reducer that runs twice does no
 * harm (the same pattern as talentx/switch/mirror.ts).
 */
export const FIN_FEATURES = ["connectors", "filedrop", "einvx"] as const;

export type FinFeature = (typeof FIN_FEATURES)[number];

export type FinOn = Record<FinFeature, boolean>;

/** Everything off: a company buys nothing by default. */
export const FIN_OFF: FinOn = { connectors: false, filedrop: false,
  einvx: false };

/** Areas that belong to a feature but do not carry its id as a prefix. */
const FEATURE_OF_AREA: Readonly<Record<string, FinFeature>> = {
  "setup.connectors": "connectors",
};

let current: FinOn = { ...FIN_OFF };

export function mirrorFin(on: FinOn): void {
  current = { ...on };
}

/** The feature an area belongs to, or null for an area that is not one. */
export function featureOfArea(areaId: string): FinFeature | null {
  const exact = FEATURE_OF_AREA[areaId];
  if (exact !== undefined) return exact;
  if (areaId.startsWith("filedrop.")) return "filedrop";
  if (areaId.startsWith("einvx.")) return "einvx";
  return null;
}

/** True unless the area is a feature's and that feature is switched off. */
export function finAreaOn(areaId: string): boolean {
  const f = featureOfArea(areaId);
  return f === null || current[f];
}

export const finOn = (f: FinFeature): boolean => current[f];

/** Tests: back to everything off. */
export function resetFin(): void {
  current = { ...FIN_OFF };
}
