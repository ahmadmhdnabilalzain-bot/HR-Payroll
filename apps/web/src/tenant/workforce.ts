import type { TenantConfig } from "@payroll/tenant";
import {
  activateWorkforce,
  type WorkforceId,
} from "@payroll/demo-data/workforce";

/**
 * Whose people the demo data describes (tenant-configuration spec,
 * steps 4 and 5). The workforce follows the tenant's sector: the
 * shipped demo company for the first sector, the insurer's own people
 * for an insurer, the contractor's for a small or medium company (the
 * one field-heavy seed built so far; the other sub-profiles use it
 * until their own seeds exist). The company's name and emirate come
 * from the tenant's identity, never from the data package.
 */
export function workforceOf(c: TenantConfig): WorkforceId {
  const sector = c.sector.profile;
  return sector === "insurer" ? "insurer"
    : sector === "sme" ? "construction" : "default";
}

/**
 * Make the tenant's workforce the data package's active one. An
 * identity with no name (a bare sector layer, as tests build) leaves
 * the shipped demo identity in place. `null` restores the default.
 */
export function activateFor(c: TenantConfig | null): void {
  if (c === null) {
    activateWorkforce("default");
    return;
  }
  const i = c.identity;
  activateWorkforce(workforceOf(c), i.name === "" ? undefined
    : { name: i.name, nameAr: i.nameAr ?? i.name, emirate: i.emirate,
      hq: c.words.hq });
}
