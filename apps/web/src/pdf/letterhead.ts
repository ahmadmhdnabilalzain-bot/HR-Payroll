import { demoMark } from "../tenant/demoMark";
import { tenantConfig } from "../tenant/tenant";
import { brandLogo } from "./brandAssets";

/**
 * The letterhead shared by every PDF: the tenant's own name, tagline,
 * address and page foot (spec 2.1, `identity`), read when a file is
 * made, so one build serves every tenant. The layout draws the mark,
 * the name, the tagline and the address block from here; nothing else
 * holds these words. The demo tenants are all fictional.
 *
 * A tenant with a brand colour (a client's own paper, ruling 24u) gets
 * the name as a coloured wordmark, or its logo once the file is added,
 * and the "Demo, sample data" mark on every page. The colour lives
 * here and in the PDF only, never on the app screens.
 */
export const LETTERHEAD = {
  get name(): string { return tenantConfig().identity.name; },
  /** Arabic files take Arabic-Indic digits (the client's setting). */
  get arabicIndicDigits(): boolean {
    return tenantConfig().identity.letterhead.arabicIndicDigits === true;
  },
  /** The name in Arabic, when the tenant's pack has one, else null. */
  get nameAr(): string | null {
    const n = tenantConfig().identity.nameAr;
    return n === null || n === "" ? null : n;
  },
  get tagline(): string {
    return tenantConfig().identity.letterhead.tagline;
  },
  get address(): readonly string[] {
    return tenantConfig().identity.address;
  },
  /** The foot of every page. */
  get foot(): string { return tenantConfig().identity.letterhead.footer; },
  /** The brand colour as PDF colour components (0 to 1), or null. */
  get brand(): readonly [number, number, number] | null {
    const hex = tenantConfig().identity.letterhead.brandColour;
    if (hex === null) return null;
    const n = parseInt(hex.slice(1), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255,
      (n & 255) / 255];
  },
  /** "Demo, sample data" for a demo tenant, else null. */
  get demoMark(): string | null { return demoMark(); },
  /** The logo file for the tenant's slot, or null (wordmark instead). */
  get logo(): Uint8Array | null {
    return brandLogo(tenantConfig().identity.letterhead.logoAssetId);
  },
};
