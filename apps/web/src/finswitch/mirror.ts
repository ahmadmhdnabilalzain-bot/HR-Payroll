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

let current: FinOn = { ...FIN_OFF };

export function mirrorFin(on: FinOn): void {
  current = { ...on };
}

/**
 * The feature an area belongs to, or null for an area that is not one. The
 * connectors page (setup.connectors) is not switched: it is always there,
 * and its switch only shows the new parts of the page.
 */
export function featureOfArea(areaId: string): FinFeature | null {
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
