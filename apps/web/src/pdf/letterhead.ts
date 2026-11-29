import { tenantConfig } from "../tenant/tenant";

/**
 * The letterhead shared by every PDF: the tenant's own name, tagline,
 * address and page foot (spec 2.1, `identity`), read when a file is
 * made, so one build serves every tenant. The layout draws the mark,
 * the name, the tagline and the address block from here; nothing else
 * holds these words. The demo tenants are all fictional.
 */
export const LETTERHEAD = {
  get name(): string { return tenantConfig().identity.name; },
  get tagline(): string {
    return tenantConfig().identity.letterhead.tagline;
  },
  get address(): readonly string[] {
    return tenantConfig().identity.address;
  },
  /** The foot of every page. */
  get foot(): string { return tenantConfig().identity.letterhead.footer; },
};
