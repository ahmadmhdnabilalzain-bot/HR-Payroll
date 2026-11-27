import type { Issue } from "../demo/data/types";

/** Bank issues: a missing IBAN and one that fails its check digits. */
export const BANK_CODES: readonly string[] = ["SIF_HELD_NO_IBAN",
  "IBAN_CHECKSUM"];

/**
 * The item id of a pay-run issue: its code and the person (or thing)
 * it is about, e.g. `OVERTIME_DAILY_CAP_EXCEEDED:emp-017`. A person's
 * bank issues share one root, `bank:<employeeId>` (missing or
 * mistyped, it is the same fix). The raw issue id is not used: a
 * salary-file line number in it moves when another IBAN is fixed (the
 * page still accepts it).
 */
export function issueItemId(i: Pick<Issue, "code" | "employeeId" |
  "subjectId" | "id">): string {
  if (BANK_CODES.includes(i.code) && i.employeeId !== null) {
    return bankItemId(i.employeeId);
  }
  return `${i.code}:${i.employeeId ?? i.subjectId ?? i.id}`;
}

export const bankItemId = (employeeId: string): string =>
  `bank:${employeeId}`;

/**
 * The one item a pay-run issue belongs to: an expiring document is its
 * expiry (`expiry/<doc>`), anything else its pay-run issue. Write audit
 * entries and next steps against this, so History finds them.
 */
export function issueItemRef(i: Pick<Issue, "code" | "employeeId" |
  "subjectId" | "id">): { type: "pay-issue" | "expiry"; id: string } {
  return i.code === "DOCUMENT_EXPIRING" && i.subjectId !== null
    ? { type: "expiry", id: i.subjectId }
    : { type: "pay-issue", id: issueItemId(i) };
}
