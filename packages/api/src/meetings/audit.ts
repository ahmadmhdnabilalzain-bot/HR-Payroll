import type { AuditEvent } from "@payroll/contract";
import { appendAudit, type AuditInput } from "../audit/audit";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";

/**
 * Keys that never go into a Plan 14 audit row, at any depth: meeting
 * content (title, transcript, quotes, summaries, prompts, model
 * output), contact details and secrets.
 */
export const MEETING_SENSITIVE_KEYS: readonly string[] = ["title", "text",
  "quote", "transcript", "segment", "summary", "points", "email", "name",
  "note", "token", "url", "dueText", "suggestedAssignee", "audio", "body",
  "prompt", "output"];

function assertNoContent(v: unknown): void {
  if (Array.isArray(v)) {
    v.forEach(assertNoContent);
    return;
  }
  if (v === null || typeof v !== "object") return;
  for (const [k, x] of Object.entries(v)) {
    if (MEETING_SENSITIVE_KEYS.includes(k)) {
      throw new CodedError("AUDIT_SENSITIVE_DATA",
        "meeting audit data holds a content key", { key: k });
    }
    assertNoContent(x);
  }
}

/** Every Plan 14 service audits through this (then the allowlist). */
export async function meetingAudit(tx: Db, e: AuditInput)
  : Promise<AuditEvent> {
  assertNoContent(e.data);
  return appendAudit(tx, e);
}
