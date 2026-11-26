/**
 * Plan 11 audit keys: ids, codes, counts and closed sets only. Never
 * an amount, note, reason, token, signature, key or IBAN-derived
 * value (owner-audit.ts refuses those names first). Keys other plans
 * define (`kind`, `source`, `count`, `year`, `month`, `from`, `to`,
 * `employeeCount`, `rowCount`, `employeeId`) are reused, not redefined
 * (audit-keys-owner.test.ts).
 */
type Check = (v: unknown) => boolean;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const WORD = /^[a-z][a-z-]{0,39}$/;

const uuid: Check = (v) => typeof v === "string" && UUID_RE.test(v);
const word: Check = (v) => typeof v === "string" && WORD.test(v);
const int: Check = (v) => Number.isSafeInteger(v) && (v as number) >= 0;
const oneOf = (values: readonly string[]): Check => (v) =>
  typeof v === "string" && values.includes(v);

export const OWNER_AUDIT_CHECKS: Readonly<Record<string, Check>> = {
  runId: uuid,
  originalRunId: uuid,
  correctionId: uuid,
  payslipId: uuid,
  definitionId: uuid,
  scheduleId: uuid,
  exportId: uuid,
  evidenceId: uuid,
  packId: uuid,
  /** A gate finding or correction code: UPPER_SNAKE, no digits. */
  code: (v) => typeof v === "string" && /^[A-Z][A-Z_]{1,63}$/.test(v),
  rulePack: oneOf(["ae-payroll", "ae-gratuity"]),
  /** A rule-pack param name such as `overtimeUpliftBps`. */
  paramKey: (v) => typeof v === "string" &&
    /^[a-z][A-Za-z0-9]{0,63}$/.test(v),
  replayedCount: int,
  category: word,
  parts: (v) => Array.isArray(v) && v.length <= 10 && v.every(word),
  format: oneOf(["csv", "pdf"]),
  kid: (v) => typeof v === "string" && /^[0-9a-f]{16}$/.test(v),
  /** Why a report schedule paused (Plan 13 owns `pausedReason`). */
  scheduleCause: word,
  itemId: word,
};
