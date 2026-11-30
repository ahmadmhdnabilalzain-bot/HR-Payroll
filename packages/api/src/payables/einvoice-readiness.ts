import type { EinvoiceReadinessSet } from "@payroll/contract";
import {
  EngineError,
  fils,
  SCOPE_LABEL,
  scopeFlag,
  type ScopeFlag,
} from "@payroll/engine";
import type { z } from "zod";
import { appendAudit } from "../audit/audit";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import type { Stamp } from "../ledger/grants";
import { assertGrant, type Principal } from "../ledger/principal";
import { fromWire, wire } from "./support";

export type ReadinessIn = z.infer<typeof EinvoiceReadinessSet>;

export const READINESS_STATEMENT = "A record of what a person entered " +
  "about this entity. It says nothing about any authority, provider or " +
  "document, and no date here is compared with today.";

interface Row {
  scope: "unset" | "in" | "out";
  revenue_fils: string | null;
  provider_appointed_on: string | null;
  note: string | null;
  version: number;
  updated_at: string;
}

/**
 * The engine's flag. Where no rule pack covers the date, the flag has
 * no band and no dates: it never guesses one.
 */
function flagFor(revenue: ReturnType<typeof fils> | null, asOf: string)
  : ScopeFlag {
  try {
    return scopeFlag(revenue, asOf);
  } catch (e) {
    if (e instanceof EngineError && e.code === "NO_PACK_FOR_DATE") {
      return { status: "flag-only", label: SCOPE_LABEL, band: "unknown",
        appointBy: null, goLive: null, asOf };
    }
    throw e;
  }
}

/** The stored switch (or the unset default) with the engine's flag. */
export async function loadReadiness(tx: Db, companyId: string,
  entityId: string, asOf: string) {
  const [r] = await tx.query<Row>(
    `SELECT scope, revenue_fils::text, provider_appointed_on::text,
       note, version, updated_at FROM einvoicing_readiness
     WHERE company_id = $1 AND entity_id = $2`, [companyId, entityId]);
  const revenue = r?.revenue_fils == null ? null
    : fils(BigInt(r.revenue_fils));
  const f = flagFor(revenue, asOf);
  return { entityId, scope: r?.scope ?? "unset" as const,
    revenue: revenue === null ? null : wire(revenue),
    providerAppointedOn: r?.provider_appointed_on ?? null,
    note: r?.note ?? null, version: r?.version ?? 0,
    updatedAt: r?.updated_at ?? null,
    flag: { status: f.status, label: f.label, band: f.band as string,
      appointBy: f.appointBy, goLive: f.goLive, asOf: f.asOf },
    statement: READINESS_STATEMENT };
}

/** Sets the switch. Needs `manage-rules`; the audit names no figure. */
export async function saveReadiness(tx: Db, p: Principal, s: Stamp,
  i: ReadinessIn): Promise<void> {
  assertGrant(p, "manage-rules");
  if (i.entityId !== p.entityId) {
    throw new CodedError("ENTITY_MISMATCH", "Wrong entity for this caller");
  }
  await tx.query(
    `INSERT INTO einvoicing_readiness (company_id, entity_id, scope,
       revenue_fils, provider_appointed_on, note, version, updated_by,
       updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, 1, $7, $8)
     ON CONFLICT (company_id, entity_id) DO UPDATE SET
       scope = EXCLUDED.scope, revenue_fils = EXCLUDED.revenue_fils,
       provider_appointed_on = EXCLUDED.provider_appointed_on,
       note = EXCLUDED.note,
       version = einvoicing_readiness.version + 1,
       updated_by = EXCLUDED.updated_by,
       updated_at = EXCLUDED.updated_at`,
    [p.companyId, p.entityId, i.scope, i.revenue === null ? null
      : fromWire(i.revenue).toString(), i.providerAppointedOn,
    i.note ?? null, p.userId, s.at]);
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "einvoicing.readiness-set",
    entityType: "entity", entityId: p.entityId,
    data: { einvoiceScope: i.scope } });
}
