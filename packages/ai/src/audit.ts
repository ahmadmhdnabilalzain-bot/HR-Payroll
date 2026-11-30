import type { AiAuditRecord, AiResponse } from "./types";

/**
 * The audit line of one answer or guard stop: ids, counts and flags
 * only. It never reads the question, the prompt or any answer text.
 */
export function auditRecordOf(res: AiResponse, on: string)
  : AiAuditRecord {
  const p = res.path;
  return {
    requestId: res.requestId,
    on,
    seat: res.guard.seat,
    providerId: res.provider.id,
    path: p.kind,
    ruleId: p.kind === "rules" || p.kind === "denied" ? p.ruleId : null,
    guardCode: p.kind === "guard" ? p.code : null,
    redactions: res.guard.redactionTotal,
    masked: res.guard.masked,
    payBlocked: res.guard.payBlocked,
  };
}
