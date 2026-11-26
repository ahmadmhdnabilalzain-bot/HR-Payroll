import type { AuditEvent } from "@payroll/contract";
import { appendAudit, assertNoSensitive, type AuditInput } from
  "../audit/audit";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";

/** Keys a Plan 12 audit row may never hold, at any depth. */
export const VAT_SENSITIVE_KEYS = ["amount", "net", "vat", "claimedVat",
  "trn", "counterpartyTrn", "counterpartyName", "legalName",
  "accountingProfit", "revenue", "taxableIncome", "tax", "lines",
  "attestations", "payload"] as const;

const SENSITIVE = new Set<string>(VAT_SENSITIVE_KEYS);

function sensitiveKey(v: unknown): string | null {
  if (Array.isArray(v)) {
    for (const x of v) {
      const k = sensitiveKey(x);
      if (k !== null) return k;
    }
    return null;
  }
  if (v === null || typeof v !== "object") return null;
  for (const [k, x] of Object.entries(v)) {
    if (SENSITIVE.has(k)) return k;
    const inner = sensitiveKey(x);
    if (inner !== null) return inner;
  }
  return null;
}

/**
 * Every Plan 12 service audits through this: the sensitive keys are
 * refused first, then the shared allowlist applies.
 */
export async function vatAudit(tx: Db, e: AuditInput)
  : Promise<AuditEvent> {
  const key = sensitiveKey(e.data);
  if (key !== null) {
    throw new CodedError("AUDIT_SENSITIVE_DATA",
      "audit data holds a tax figure or name", { key });
  }
  assertNoSensitive(e.data);
  return appendAudit(tx, e);
}

/** The usual audit fields of a request. */
export function auditOf(ctx: { tenant: { companyId: string } | null;
  user: { id: string } | null; deps: { now: () => Date } },
  action: string, entityType: string, entityId: string | null,
  data: AuditInput["data"]): AuditInput {
  return { companyId: ctx.tenant!.companyId,
    at: ctx.deps.now().toISOString(), actorUserId: ctx.user?.id ?? null,
    action, entityType, entityId, data };
}
