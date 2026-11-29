import { tenantConfig } from "./tenant";

/**
 * The visible mark on every file a demo tenant makes (owner ruling
 * 24u): PDF, CSV and Excel alike. It follows the tenant's pack only.
 * A tenant that carries a brand colour or a logo slot is a demo
 * tenant whatever the flag says, so a pack cannot show a client's
 * paper without the mark, and no document option, address or screen
 * switches it off.
 */
export const DEMO_MARK = "Demo, sample data";

export function isDemoTenant(): boolean {
  const l = tenantConfig().identity.letterhead;
  return l.demoMark || l.brandColour !== null || l.logoAssetId !== null;
}

/** The mark's text for this tenant, or null when it has none. */
export function demoMark(): string | null {
  return isDemoTenant() ? DEMO_MARK : null;
}
