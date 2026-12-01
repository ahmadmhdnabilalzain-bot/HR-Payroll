import { CodedError } from "../coded-error";
import { CHANNEL_AUDIT_CHECKS } from "./allowlist-channels";
import { DOCUMENT_AUDIT_CHECKS } from "./allowlist-documents";
import { ISO_DATE, TIME_CHECKS } from "./allowlist-time";
import { HR_CHECKS } from "./hr-allowlist";
import { EXPENSE_AUDIT_CHECKS } from "./allowlist-expenses";
import { LEDGER_AUDIT_CHECKS } from "./allowlist-ledger";
import { OTHER_PAY_AUDIT_CHECKS } from "./allowlist-other-pay";
import { PAY_AUDIT_CHECKS } from "./allowlist-pay";
import { FILE_LIFE_AUDIT_CHECKS } from "./allowlist-file-life";
import { PAYMENT_AUDIT_CHECKS } from "./allowlist-payment";
import { WARNING_AUDIT_CHECKS } from "./allowlist-warnings";
import { EXIT_POLICY_AUDIT_CHECKS } from "./allowlist-exit-policy";
import { PRO_AUDIT_CHECKS } from "./allowlist-pro";
import { PRIVACY_AUDIT_CHECKS } from "./allowlist-privacy";
import { SUPPORT_AUDIT_CHECKS } from "./allowlist-support";

/**
 * Audit `data` is an allowlist: each key has a shape check, and any
 * other key is refused. Salary amounts, IBANs, labour person ids and
 * Emirates ID numbers can never pass: no key carries free text, and
 * money-like, IBAN-like or long digit strings are refused even in
 * allowed string keys.
 */
export type Check = (v: unknown) => boolean;

const WORD = /^[a-z][a-z-]{0,39}$/;
const FIELD = /^[a-zA-Z][a-zA-Z0-9.]{0,63}$/;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
// The file of an `excluded` route has the same name with a plain
// extension.
const SIF_NAME = /^\d{25}\.(SIF|txt)$/;

const isInt = (v: unknown) => Number.isSafeInteger(v);
const matches = (re: RegExp): Check => (v) =>
  typeof v === "string" && re.test(v) && !looksSensitive(v);

/** Money ("4000.00"), an IBAN, or 12+ digits in a row. */
export function looksSensitive(s: string): boolean {
  return /\d+\.\d{2}\b/.test(s) || /AE\d{6,}/i.test(s) || /\d{12,}/.test(s);
}

const period: Check = (v) => {
  const p = v as { year?: unknown; month?: unknown } | null;
  return typeof v === "object" && p !== null && !Array.isArray(v) &&
    Object.keys(p).sort().join() === "month,year" &&
    isInt(p.year) && isInt(p.month);
};

const CHECKS: Record<string, Check> = {
  changed: (v) => Array.isArray(v) && v.every(matches(FIELD)),
  role: matches(WORD),
  // A role word (role changes) or a date (roster ranges).
  from: (v) => matches(WORD)(v) || matches(ISO_DATE)(v),
  to: (v) => matches(WORD)(v) || matches(ISO_DATE)(v),
  status: matches(WORD),
  version: isInt,
  count: isInt,
  // Whole days, or half days on a leave request (Plan 9).
  days: (v) => typeof v === "number" && Number.isSafeInteger(v * 2),
  year: isInt,
  month: isInt,
  employeeCount: isInt,
  errorCount: isInt,
  warningCount: isInt,
  // A replaced file (LEDGER 24ac): which, why, and whether it had been
  // downloaded. Ids and words only.
  supersedes: (v) => typeof v === "string" && UUID_RE.test(v),
  supersedeReason: matches(WORD),
  wasDownloaded: (v) => typeof v === "boolean",
  period,
  inputHash: (v) => typeof v === "string" && /^[0-9a-f]{64}$/.test(v),
  // The SIF name is employer id + date + time: not personal data.
  fileName: (v) => typeof v === "string" && SIF_NAME.test(v),
  // A uuid is hex and may hold a long digit run; its shape is enough.
  employeeId: (v) => typeof v === "string" && UUID_RE.test(v),
  leaveTypeId: (v) => typeof v === "string" && UUID_RE.test(v),
  oldClockIn: matches(TIME),
  oldClockOut: matches(TIME),
  newClockIn: matches(TIME),
  newClockOut: matches(TIME),
  ...TIME_CHECKS,
  ...HR_CHECKS,
  ...EXPENSE_AUDIT_CHECKS,
  ...CHANNEL_AUDIT_CHECKS,
  ...DOCUMENT_AUDIT_CHECKS,
  ...LEDGER_AUDIT_CHECKS,
  ...PAY_AUDIT_CHECKS,
  ...PAYMENT_AUDIT_CHECKS,
  ...OTHER_PAY_AUDIT_CHECKS,
  ...FILE_LIFE_AUDIT_CHECKS,
  ...WARNING_AUDIT_CHECKS,
  ...EXIT_POLICY_AUDIT_CHECKS,
  ...PRO_AUDIT_CHECKS,
  ...PRIVACY_AUDIT_CHECKS,
  ...SUPPORT_AUDIT_CHECKS,
};

export const AUDIT_KEYS = Object.keys(CHECKS);

export function assertAllowedAuditData(data: Record<string, unknown>) {
  for (const [k, v] of Object.entries(data)) {
    const check = CHECKS[k];
    if (check === undefined || !check(v)) {
      throw new CodedError("AUDIT_SENSITIVE_DATA",
        "audit data key is not allowed or has an unsafe value", { key: k });
    }
  }
}
