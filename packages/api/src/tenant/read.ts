import {
  resolveStored,
  SECTOR_PROFILES,
  SUB_PROFILES,
  WPS_STATES,
  type Served,
  type StoredProfile,
  type StoredVersion,
} from "@payroll/tenant";
import type { Db } from "../db/db";

/**
 * Reads what the database holds of one tenant (profile row, config
 * versions, the company record) and resolves it with the layers the
 * build ships (tenant configuration spec, step 11). Read only: nothing
 * is written. A company is read as the caller's own; row-level security
 * makes any other company's rows invisible.
 */

interface ProfileRow {
  sector: string;
  sub_profile: string | null;
  kind: string;
  base_version: string;
  sector_version: string;
  wps_route: string | null;
}

export interface VersionRow {
  version: number;
  digest: string;
  pack: unknown;
  applied_by: string | null;
  reviewed_by: string | null;
  created_at: string;
}

const known = <T extends string>(list: readonly T[], v: string,
  what: string): T => {
  const hit = list.find((x) => x === v);
  if (hit === undefined) throw new Error(`unknown ${what} "${v}"`);
  return hit;
};

const KINDS = ["production", "sandbox"] as const;

/** A stored value this build does not know is a loud error, never a
 * quiet fallback (the CHECK constraints make it impossible unless the
 * lists drift apart, which a test pins). */
function profileOf(r: ProfileRow): StoredProfile {
  return {
    sector: known(SECTOR_PROFILES, r.sector, "sector"),
    subProfile: r.sub_profile === null ? null
      : known(SUB_PROFILES, r.sub_profile, "sub-profile"),
    kind: known(KINDS, r.kind, "kind"),
    baseVersion: r.base_version,
    sectorVersion: r.sector_version,
    // NULL is "not chosen" (migration 2018, ruling 24ab): it reads as
    // required, and the caller marks the profile unset.
    wpsRoute: r.wps_route === null ? "required"
      : known(WPS_STATES, r.wps_route, "salary-file route"),
  };
}

export async function loadVersions(tx: Db, companyId: string):
  Promise<VersionRow[]> {
  return tx.query<VersionRow>(
    `SELECT version, digest, pack, applied_by, reviewed_by, created_at
     FROM tenant_config_versions WHERE company_id = $1
     ORDER BY version`, [companyId]);
}

export async function currentVersionNumber(tx: Db, companyId: string):
  Promise<number | null> {
  const [row] = await tx.query<{ version: number }>(
    `SELECT v.version FROM tenant_config_current c
     JOIN tenant_config_versions v
       ON v.company_id = c.company_id AND v.id = c.version_id
     WHERE c.company_id = $1`, [companyId]);
  return row?.version ?? null;
}

export async function readServed(tx: Db, companyId: string):
  Promise<Served> {
  const [company] = await tx.query<{ name: string; name_ar: string | null }>(
    "SELECT name, name_ar FROM companies WHERE id = $1", [companyId]);
  if (company === undefined) throw new Error("company not found");
  const [profile] = await tx.query<ProfileRow>(
    `SELECT sector, sub_profile, kind, base_version, sector_version,
       wps_route FROM tenant_profile WHERE company_id = $1`, [companyId]);
  const rows = await loadVersions(tx, companyId);
  const current = await currentVersionNumber(tx, companyId);
  // The current pointer decides which versions count: a rollback is a
  // new version, so the pointer is normally the last row.
  const versions: StoredVersion[] = rows
    .filter((v) => current === null || v.version <= current)
    .map((v) => ({ version: v.version, digest: v.digest, pack: v.pack }));
  const r = resolveStored({
    company: { name: company.name, nameAr: company.name_ar },
    profile: profile === undefined ? null : profileOf(profile), versions });
  if (!r.ok) {
    throw new Error("tenant config does not resolve: " +
      JSON.stringify(r.problems));
  }
  const chosen = profile !== undefined && profile.wps_route !== null;
  return chosen ? r : { ...r, profileSet: false };
}
