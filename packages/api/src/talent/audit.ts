import type { AuditData, AuditEvent } from "@payroll/contract";
import { hrAudit } from "../audit/hr-audit";
import type { AuditInput } from "../audit/audit";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";

/**
 * Keys no Plan 10 audit event may carry: ratings, review answers,
 * comments, reasons, kudos messages, KPI values, skill levels,
 * readiness and amounts. Checked before Plan 8's list and Plan 3's
 * allowlist (which refuses every other unknown key).
 */
export const TALENT_SENSITIVE_KEYS = ["rating", "overallRating",
  "finalRating", "answers", "comment", "reason", "message", "value",
  "level", "selfLevel", "confirmedLevel", "readiness", "amount", "bps"];

const DENY = new Set(TALENT_SENSITIVE_KEYS.map((k) => k.toLowerCase()));

/** Every Plan 10 service audits through this. */
export async function talentAudit(tx: Db, e: AuditInput)
  : Promise<AuditEvent> {
  for (const k of Object.keys(e.data)) {
    if (DENY.has(k.toLowerCase())) {
      throw new CodedError("AUDIT_SENSITIVE_DATA",
        "talent audit data may not carry this key", { key: k });
    }
  }
  return hrAudit(tx, e);
}

/** `talentAudit` for a request: tenant company, caller and clock. */
export async function audit(ctx: ReqCtx, action: string,
  entityType: string, entityId: string | null, data: AuditData = {})
  : Promise<void> {
  await talentAudit(ctx.tx, { companyId: ctx.tenant!.companyId,
    at: ctx.deps.now().toISOString(), actorUserId: ctx.user!.id, action,
    entityType, entityId, data });
}
