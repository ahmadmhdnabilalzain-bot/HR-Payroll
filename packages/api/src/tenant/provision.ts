import { createHash } from "node:crypto";
import type { Db } from "../db/db";

/**
 * What a company gets when it is made (LEDGER 24ai): a production
 * profile, the first configuration version and its pointer, and the
 * four roles' grants. These are the rows migration 2010 gave the
 * companies that existed before configuration packs, so a company never
 * lacks them (the review's item 10; before, signup made none and the
 * first route choice made them). The route is NULL: not chosen, which
 * still reads as `required` (24ab). Nothing about the tenant is stated
 * as lawful: the profile is the SME one with the layers at version 1.
 */
export const FIRST_PROFILE = { kind: "production", sector: "sme",
  baseVersion: "1", sectorVersion: "1" } as const;

const ROLES: readonly (readonly [string, string])[] = [
  ["owner", "Owner"], ["hr", "HR"], ["manager", "Manager"],
  ["employee", "Employee"]];

/** The digest every config version carries: its pack and its parent. */
export const versionDigest = (pack: object, parent: string | null): string =>
  `sha256-${createHash("sha256").update(JSON.stringify({ pack, parent }))
    .digest("hex")}`;

export interface NewTenant {
  companyId: string;
  userId: string;
  at: string;
  newId: () => string;
}

/** Writes the rows in the caller's transaction (the signup one). */
export async function createTenantRows(tx: Db, t: NewTenant)
  : Promise<void> {
  await tx.query(
    `INSERT INTO tenant_profile (company_id, kind, sector, base_version,
       sector_version, created_at, updated_at, wps_route)
     VALUES ($1, $2, $3, $4, $5, $6, $6, NULL)`,
    [t.companyId, FIRST_PROFILE.kind, FIRST_PROFILE.sector,
      FIRST_PROFILE.baseVersion, FIRST_PROFILE.sectorVersion, t.at]);
  const id = t.newId();
  const pack = { config: {}, source: "signup" };
  await tx.query(
    `INSERT INTO tenant_config_versions (id, company_id, version,
       parent_id, digest, pack, applied_by, created_at)
     VALUES ($1, $2, 1, NULL, $3, $4, $5, $6)`,
    [id, t.companyId, versionDigest(pack, null), JSON.stringify(pack),
      t.userId, t.at]);
  await tx.query(
    `INSERT INTO tenant_config_current (company_id, version_id, updated_at)
     VALUES ($1, $2, $3)`, [t.companyId, id, t.at]);
  for (const [roleId, label] of ROLES) {
    await tx.query(
      `INSERT INTO tenant_role_grants (company_id, role_id, label, grants,
         updated_at) VALUES ($1, $2, $3, '{}', $4)`,
      [t.companyId, roleId, label, t.at]);
  }
}
