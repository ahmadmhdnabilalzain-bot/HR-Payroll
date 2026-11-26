import type { AuditEvent } from "@payroll/contract";
import { appendAudit, type AuditInput } from "../audit/audit";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";

/**
 * Keys that never go into a Plan 17 audit row, at any depth: protected
 * employee fields, import cells, chat bodies, assistant prompts and
 * answers, tool inputs and outputs, contact details and names.
 */
export const ASSIST_SENSITIVE_KEYS: readonly string[] = ["salary",
  "amount", "iban", "labourPersonId", "emiratesIdNumber", "routingCode",
  "components", "cells", "values", "value", "prompt", "question",
  "answer", "text", "body", "message", "content", "params", "input",
  "output", "email", "phone", "name", "fullName", "snapshot"];

const DENY = new Set(ASSIST_SENSITIVE_KEYS.map((k) => k.toLowerCase()));

function refuseSensitive(v: unknown): void {
  if (Array.isArray(v)) {
    v.forEach(refuseSensitive);
    return;
  }
  if (v === null || typeof v !== "object") return;
  for (const [k, x] of Object.entries(v)) {
    if (DENY.has(k.toLowerCase())) {
      throw new CodedError("AUDIT_SENSITIVE_DATA",
        "assistant audit data holds a sensitive key", { key: k });
    }
    refuseSensitive(x);
  }
}

/** Every Plan 17 service audits through this (then the allowlist). */
export async function assistAudit(tx: Db, e: AuditInput)
  : Promise<AuditEvent> {
  refuseSensitive(e.data);
  return appendAudit(tx, e);
}
