import { ERROR_CODES } from "@payroll/contract";

/**
 * Plan 14 audit keys: enums, ids and counts only. Never a title,
 * transcript, quote, summary, name or email (meetingAudit also refuses
 * those key names at any depth). Keys are prefixed or distinct so no
 * other plan's list can replace them in the spread.
 */
type Check = (v: unknown) => boolean;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const isInt = (v: unknown) => Number.isSafeInteger(v) && (v as number) >= 0;
const oneOf = (values: readonly string[]): Check => (v) =>
  typeof v === "string" && values.includes(v);
const listOf = (values: readonly string[]): Check => (v) =>
  Array.isArray(v) && v.every(oneOf(values));
const uuid: Check = (v) => typeof v === "string" && UUID_RE.test(v);

export const MEETING_AUDIT_CHECKS: Record<string, Check> = {
  participantCount: isInt,
  recordingMode: oneOf(["off", "with-consent"]),
  meetingRole: oneOf(["host", "cohost", "participant"]),
  targetUserId: uuid,
  consentPurposes: listOf(["record", "transcribe", "summarise"]),
  noticeVersion: oneOf(["meetings-consent-v1"]),
  stopReason: oneOf(["host", "consent-withdrawn", "meeting-ended",
    "provider"]),
  audioBytes: isInt,
  segmentCount: isInt,
  pointCount: isInt,
  actionItemCount: isInt,
  rejectedCount: isInt,
  taskId: uuid,
  purgedKinds: listOf(["recording", "transcript", "summary", "items"]),
  purgeReason: oneOf(["retention", "consent-withdrawn"]),
  failureCode: oneOf([...ERROR_CODES, "CONSENT_WITHDRAWN",
    "NOT_CONFIGURED", "PROVIDER_FAILED", "ATTEMPTS_EXHAUSTED"]),
};
