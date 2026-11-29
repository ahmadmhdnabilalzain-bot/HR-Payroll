import {
  ROLE_HOLDERS,
  ROLE_RECORDS,
  ROLES_BASIS,
  type RoleRecord,
} from "@payroll/demo-data/insurer-roles";
import type { DemoData } from "../demo/data/types";
import { tenantConfig } from "../tenant/tenant";

/**
 * The module's data. Imported only here (the boundaries test lists this
 * file). Which roles are listed is the company's entry
 * (`regulated.roles` in the tenant); the demo records say, for some of
 * them, who holds the role and which record the company wrote down.
 * The register holds the fact of a record, never its contents, and
 * states nothing about what any regulator requires (register IN02,
 * P01, P02).
 */
export { ROLES_BASIS };

/** The retention period the company set for these records, or "not
 * set" (register G05: no default is assumed). */
export function retentionText(): string {
  const c = tenantConfig().retention.classes.find((x) =>
    x.id === "regulated-roles");
  return c?.years == null ? "not set" : `${c.years} years`;
}

/** Days ahead of an end date from which a record shows "Expires". */
export const WARN_DAYS = 60;

export type RoleState = "on-file" | "expires" | "missing";

export interface RoleRow {
  roleId: string;
  label: string;
  holderId: string | null;
  record: RoleRecord | null;
  state: RoleState;
  /** Days to the end date; negative when it has passed; null if none. */
  daysLeft: number | null;
}

const days = (from: string, to: string): number => {
  const t = (iso: string): number => {
    const [y, m, d] = iso.split("-").map(Number);
    return Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1);
  };
  return Math.round((t(to) - t(from)) / 86_400_000);
};

/** "head-of-risk" as "Head of risk". */
export function roleLabel(id: string): string {
  const s = id.replace(/-/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** The roles the company listed, each with its record, as of `today`. */
export function roleRows(today: string): RoleRow[] {
  return tenantConfig().regulated.roles.map((r): RoleRow => {
    const record = ROLE_RECORDS.find((x) => x.roleId === r.id) ?? null;
    const daysLeft = record?.expiresOn == null ? null
      : days(today, record.expiresOn);
    const state: RoleState = record === null ? "missing"
      : daysLeft !== null && daysLeft <= WARN_DAYS ? "expires" : "on-file";
    return { roleId: r.id, label: roleLabel(r.id),
      holderId: record?.employeeId ?? ROLE_HOLDERS[r.id] ?? null,
      record, state, daysLeft };
  });
}

export const roleRow = (today: string, id: string): RoleRow | null =>
  roleRows(today).find((r) => r.roleId === id) ?? null;

export const STATE_WORD: Record<RoleState, string> = {
  "on-file": "On file", expires: "Expires", missing: "Missing",
};

/** The detail under a status: the end date in words. */
export function stateNote(r: RoleRow): string {
  if (r.state === "missing") return "No record has been entered";
  if (r.daysLeft === null) return "No end date entered";
  return r.daysLeft < 0 ? `Ended ${-r.daysLeft} days ago`
    : r.daysLeft === 0 ? "Ends today" : `Ends in ${r.daysLeft} days`;
}

/** The holder's name, or a plain word when nobody is entered. */
export const holderName = (d: DemoData, r: RoleRow): string =>
  r.holderId === null ? "Nobody entered" : d.employee(r.holderId).name.en;
