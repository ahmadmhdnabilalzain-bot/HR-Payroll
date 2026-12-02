import {
  IP_NOT_ALLOWED_MESSAGE,
  type IpAllowListBody,
  type IpAllowListEntry,
  type IpAllowListView,
} from "@payroll/contract";
import { hrAudit } from "../audit/hr-audit";
import { refusalAudited } from "../http/auth-throttle";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { ApiError } from "../http/errors";
import { ipGateDecision } from "./ip-gate";

/** The company's row in security_ip_allow_list (RLS on: tenant tx). */
interface Row {
  enabled: boolean;
  entries: IpAllowListEntry[];
  version: number;
  updated_by: string | null;
  updated_at: string | null;
}

const NO_ROW: IpAllowListView = { enabled: false, entries: [],
  version: 0, updatedBy: null, updatedAt: null };

/** The company's list, or the switched-off default (version 0). */
export async function loadIpAllowList(tx: Db, companyId: string):
  Promise<IpAllowListView> {
  const [r] = await tx.query<Row>(
    "SELECT enabled, entries, version, updated_by, updated_at " +
    "FROM security_ip_allow_list WHERE company_id = $1", [companyId]);
  if (r === undefined) return NO_ROW;
  return { enabled: r.enabled, entries: r.entries, version: r.version,
    updatedBy: r.updated_by, updatedAt: r.updated_at };
}

/** Saves the list as the next version. The caller has validated it. */
export async function saveIpAllowList(tx: Db, companyId: string,
  userId: string, at: string, body: IpAllowListBody):
  Promise<IpAllowListView> {
  await tx.query(
    `INSERT INTO security_ip_allow_list (company_id, enabled, entries,
       version, updated_by, updated_at)
     VALUES ($1, $2, $3::jsonb, 1, $4, $5)
     ON CONFLICT (company_id) DO UPDATE SET
       enabled = $2, entries = $3::jsonb,
       version = security_ip_allow_list.version + 1,
       updated_by = $4, updated_at = $5`,
    [companyId, body.enabled, JSON.stringify(body.entries), userId, at]);
  return loadIpAllowList(tx, companyId);
}

/**
 * The sign-in network check for one tenant request, run in the request's
 * own tenant transaction. A switched-off list, or an address inside it,
 * gives null (one cheap read). Otherwise the refusal is audited here and
 * returned as an error, so the caller commits the audit row and answers
 * 403 IP_NOT_ALLOWED. The audit never holds the address. The route id is
 * not written yet: audit data keys are an allowlist (audit/allowlist.ts),
 * and routeId is not on it, so the row carries no data.
 */
export async function ipRefusalFor(tx: Db, deps: HandlerDeps,
  who: { companyId: string; userId: string }, address: string | null):
  Promise<ApiError | null> {
  const list = await loadIpAllowList(tx, who.companyId);
  if (!list.enabled) return null;
  if (ipGateDecision(list, address).allowed) return null;
  // One row per (user, address) per hour; the rest are only counted.
  if (await refusalAudited(tx, deps, who.userId, address)) {
    await hrAudit(tx, { companyId: who.companyId,
      at: deps.now().toISOString(), actorUserId: who.userId,
      action: "security.ip-refused", entityType: "security-ip",
      entityId: null, data: {} });
  }
  return new ApiError("IP_NOT_ALLOWED", IP_NOT_ALLOWED_MESSAGE);
}
