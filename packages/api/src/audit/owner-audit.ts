import type { AuditEvent } from "@payroll/contract";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import { appendAudit, type AuditInput } from "./audit";

/**
 * Key names that must never reach a Plan 11 audit row, at any depth:
 * amounts, notes, reasons, tokens, keys and IBAN-derived values.
 * Checked before Plan 3's allowlist, which refuses every other
 * unknown key.
 */
export const OWNER_SENSITIVE_KEYS = ["amount", "gross", "net", "delta",
  "total", "note", "reason", "token", "signature", "seed", "privateKey",
  "iban", "amountDue", "fingerprint"] as const;

const DENY = new Set<string>(OWNER_SENSITIVE_KEYS.map((k) =>
  k.toLowerCase()));

function deniedKey(v: unknown): string | null {
  if (Array.isArray(v)) {
    for (const x of v) {
      const k = deniedKey(x);
      if (k !== null) return k;
    }
    return null;
  }
  if (typeof v !== "object" || v === null) return null;
  for (const [k, x] of Object.entries(v)) {
    if (DENY.has(k.toLowerCase())) return k;
    const inner = deniedKey(x);
    if (inner !== null) return inner;
  }
  return null;
}

/** Every Plan 11 service audits through this. */
export async function ownerAudit(tx: Db, e: AuditInput)
  : Promise<AuditEvent> {
  const key = deniedKey(e.data);
  if (key !== null) {
    throw new CodedError("AUDIT_SENSITIVE_DATA",
      "owner audit data may not carry this key", { key });
  }
  return appendAudit(tx, e);
}
