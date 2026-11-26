/**
 * Plan 17 audit keys: ids, enums, counts and flags only. Never a cell,
 * a name, a chat body, a question or an answer (assistAudit also
 * refuses those key names at any depth). Shared core keys (`count`,
 * `changed`, `status`, `version`, `rowCount`, `errorCount`,
 * `warningCount`, `employeeId`, `documentId`, `versionId`, `fileId`)
 * are reused with their core shapes; the rest carry Plan 17 names so
 * no other plan's check is replaced (audit-keys-collision.test.ts).
 */
type Check = (v: unknown) => boolean;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const uuid: Check = (v) => typeof v === "string" && UUID_RE.test(v);
const isInt: Check = (v) => Number.isSafeInteger(v);
const oneOf = (values: readonly string[]): Check => (v) =>
  typeof v === "string" && values.includes(v);
const FIELD = /^[a-zA-Z][a-zA-Z0-9]{0,63}$/;
const fieldList: Check = (v) => Array.isArray(v) &&
  v.every((x) => typeof x === "string" && FIELD.test(x));
const CODE = /^[a-z][a-z-]{0,39}$/;
const codeList: Check = (v) => Array.isArray(v) &&
  v.every((x) => typeof x === "string" && CODE.test(x));

export const ASSIST_AUDIT_CHECKS: Record<string, Check> = {
  batchId: uuid,
  importKind: oneOf(["employees", "salaries", "leave-balances",
    "attendance", "payroll-results"]),
  importFormat: oneOf(["csv", "xlsx"]),
  importFields: fieldList,
  createdCount: isInt,
  updatedCount: isInt,
  skippedCount: isInt,
  restoredCount: isInt,
  reversedCount: isInt,
  removedCount: isInt,
  recordId: uuid,
  parallelRunId: uuid,
  comparedCount: isInt,
  matchedCount: isInt,
  notComparedCount: isInt,
  postId: uuid,
  pageId: uuid,
  pageVersion: isInt,
  channelId: uuid,
  messageId: uuid,
  reportId: uuid,
  memberUserId: uuid,
  turnId: uuid,
  toolCount: isInt,
  tainted: (v) => typeof v === "boolean",
  proposalId: uuid,
  proposalKind: oneOf(["intranet.news-draft", "task.create",
    "employee.profile-update", "notify.reminder"]),
  targetId: (v) => v === null || uuid(v),
  injectionCodes: codeList,
};
