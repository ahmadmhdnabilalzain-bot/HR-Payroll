import { createHash } from "node:crypto";
import type { WpsRoute } from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { wpsRouteState } from "./wps-route";

/**
 * The profile a company gets when its first route is chosen. These are
 * the values migration 2010 gives every company that existed before
 * configuration packs (the SME profile, base and sector layers at
 * version 1, a production tenant). Ruling (LEDGER 24p, 29 Nov): a
 * signed-up company has no profile row, so the first choice creates it
 * with the backfill's values and nothing else about the tenant changes.
 */
const FIRST_PROFILE = { kind: "production", sector: "sme",
  baseVersion: "1", sectorVersion: "1" } as const;

export interface RouteChange {
  companyId: string;
  userId: string;
  route: WpsRoute;
}

export interface RouteChanged {
  /** False: the route was already this value, so nothing was written. */
  changed: boolean;
  /** The config version that holds the change (null when unchanged). */
  version: number | null;
}

/** The pack text a route change records: the one key, nothing else. */
const packOf = (route: WpsRoute) =>
  ({ config: { "payroll.wps": route }, source: "route-change" });

const digestOf = (pack: object, parent: string | null): string =>
  `sha256-${createHash("sha256").update(JSON.stringify({ pack, parent }))
    .digest("hex")}`;

/**
 * Sets the salary-file route. The guard of migration 2009 allows a route
 * to change only in the same transaction as a new config version, so
 * the version is written first and the profile second, both here, in
 * the caller's transaction (a failure leaves neither). The route is the
 * client's own choice: no value is stated as lawful by this code. A
 * second call with the value already stored writes nothing. The caller
 * has checked the role and the MFA session.
 */
export async function setWpsRoute(tx: Db, deps: HandlerDeps,
  c: RouteChange): Promise<RouteChanged> {
  // One writer at a time per company, so version numbers do not clash.
  await tx.query("SELECT 1 FROM companies WHERE id = $1 FOR UPDATE",
    [c.companyId]);
  const before = await wpsRouteState(tx, c.companyId);
  if (before.chosen && before.route === c.route) {
    return { changed: false, version: null };
  }
  const at = deps.now().toISOString();
  const [latest] = await tx.query<{ version: number }>(
    `SELECT max(version) AS version FROM tenant_config_versions
     WHERE company_id = $1`, [c.companyId]);
  const [current] = await tx.query<{ version_id: string }>(
    "SELECT version_id FROM tenant_config_current WHERE company_id = $1",
    [c.companyId]);
  const parent = current?.version_id ?? null;
  const version = (latest?.version ?? 0) + 1;
  const id = deps.newId();
  const pack = packOf(c.route);
  await tx.query(
    `INSERT INTO tenant_config_versions (id, company_id, version,
       parent_id, digest, pack, applied_by, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, c.companyId, version, parent, digestOf(pack, parent),
      JSON.stringify(pack), c.userId, at]);
  await tx.query(
    `INSERT INTO tenant_config_current (company_id, version_id, updated_at)
     VALUES ($1, $2, $3) ON CONFLICT (company_id)
     DO UPDATE SET version_id = $2, updated_at = $3`,
    [c.companyId, id, at]);
  if (before.chosen) {
    await tx.query(
      `UPDATE tenant_profile SET wps_route = $2, updated_at = $3
       WHERE company_id = $1`, [c.companyId, c.route, at]);
  } else {
    await tx.query(
      `INSERT INTO tenant_profile (company_id, kind, sector, base_version,
         sector_version, created_at, updated_at, wps_route)
       VALUES ($1, $2, $3, $4, $5, $6, $6, $7)`,
      [c.companyId, FIRST_PROFILE.kind, FIRST_PROFILE.sector,
        FIRST_PROFILE.baseVersion, FIRST_PROFILE.sectorVersion, at,
        c.route]);
  }
  await appendAudit(tx, { companyId: c.companyId, at, actorUserId: c.userId,
    action: "company.wps-route.set", entityType: "company",
    entityId: c.companyId, data: { from: before.chosen ? before.route
      : "unset", to: c.route, version } });
  return { changed: true, version };
}
