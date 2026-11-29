/**
 * Sample records for the regulated-role register (insurer module
 * `regulated-roles`). Imported by its own path
 * (`@payroll/demo-data/insurer-roles`); the barrel is frozen.
 *
 * FICTIONAL. The register holds the FACT of a record for a role the
 * company itself lists: who holds the role, the reference the company
 * wrote down, the date it was recorded and the date it ends. It holds
 * no contents of any record and no result of any check, and it states
 * nothing about what a regulator requires (register IN02, P01, P02).
 * Which roles are listed is the company's entry (`regulated.roles` in
 * the tenant), never a list built in here.
 */

export interface RoleRecord {
  /** The role's id in the tenant's `regulated.roles`. */
  roleId: string;
  /** The roster person who holds the role now. */
  employeeId: string;
  /** The company's own reference for the record, as entered. */
  reference: string;
  /** ISO dates. */
  recordedOn: string;
  expiresOn: string | null;
}

/** SAMPLE records. A listed role with no entry here shows "Missing". */
export const ROLE_RECORDS: readonly RoleRecord[] = [
  { roleId: "chief-executive", employeeId: "emp-001",
    reference: "REC-0001 (sample)", recordedOn: "2025-03-14",
    expiresOn: "2027-03-13" },
  { roleId: "head-of-compliance", employeeId: "emp-024",
    reference: "REC-0002 (sample)", recordedOn: "2024-12-21",
    expiresOn: "2026-12-20" },
  { roleId: "head-of-finance", employeeId: "emp-026",
    reference: "REC-0003 (sample)", recordedOn: "2025-06-02",
    expiresOn: "2026-10-31" },
  { roleId: "head-of-risk", employeeId: "emp-021",
    reference: "REC-0004 (sample)", recordedOn: "2026-01-12",
    expiresOn: null },
];

/** SAMPLE holders for the roles that have no record yet, so the
 * register can name who is waiting on one. */
export const ROLE_HOLDERS: Readonly<Record<string, string>> = {
  "head-of-internal-audit": "emp-025",
};

export const ROLES_BASIS = "The company lists the roles and enters each " +
  "record's reference and dates. This page holds the fact that a " +
  "record exists, never its contents, and shows no result of any check.";
