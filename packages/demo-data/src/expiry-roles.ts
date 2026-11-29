import { daysBetween } from "@payroll/engine";
import { AS_OF } from "./calendar";
import { displayDate } from "./display";
import { ROLE_RECORDS } from "./insurer-roles";
import type { DemoCompany } from "./types";
import {
  BUCKET_WORD,
  bucketOf,
  EXPIRY_KIND_WORD,
  whenWords,
  type ExpiryRow,
} from "./wpe-expiry";

/**
 * The regulated-role register's records as expiry-feed rows (insurer
 * module `regulated-roles`). Imported by its own path
 * (`@payroll/demo-data/expiry-roles`); the barrel is frozen.
 *
 * One row per listed role whose record has an end date the company
 * entered. The reference is shown masked, the holder is the person the
 * register names, and nothing says what a record contains or what a
 * regulator requires. A role with no record or no end date has no row.
 * The host adds these rows only for a company whose register is on, so
 * a company without it keeps exactly the feed it had.
 */
export function regulatedRoleRows(c: DemoCompany,
  roleIds: readonly string[]): ExpiryRow[] {
  const out: ExpiryRow[] = [];
  for (const r of ROLE_RECORDS) {
    if (r.expiresOn === null || !roleIds.includes(r.roleId)) continue;
    const e = c.employees.find((x) => x.id === r.employeeId &&
      x.leavingDate === null);
    if (e === undefined) continue;
    const daysLeft = daysBetween(AS_OF, r.expiresOn);
    const bucket = bucketOf(daysLeft);
    out.push({ id: `reg-${r.roleId}`, kind: "regulated-role",
      employeeId: e.id, holderName: e.fullName,
      numberMasked: `Record ****${r.reference.replace(/\D/g, "")
        .slice(-2)}`,
      expiresOn: r.expiresOn, daysLeft, bucket, renewalCase: null,
      display: { kind: EXPIRY_KIND_WORD["regulated-role"],
        expires: displayDate(r.expiresOn), when: whenWords(daysLeft),
        bucket: BUCKET_WORD[bucket] } });
  }
  return out;
}

/** The feed's order: soonest first, then by id. */
export const byDueDate = (a: ExpiryRow, b: ExpiryRow): number =>
  a.daysLeft - b.daysLeft || a.id.localeCompare(b.id);
