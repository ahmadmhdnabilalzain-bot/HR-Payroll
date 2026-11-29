import { z } from "zod";

/**
 * Finance permissions are grants, not roles (spec 3.11): the
 * `memberships.role` check stays owner, hr, manager, employee. The
 * names are registered here once; the per-user, per-entity assignment
 * (`finance_grants`, migration 1805) arrives with slice A1a.
 */
export const FINANCE_GRANTS = ["prepare", "approve", "post", "release",
  "close-period", "manage-coa", "manage-rules", "view-pay-cost",
  "audit-read"] as const;

export const FinanceGrant = z.enum(FINANCE_GRANTS);
export type FinanceGrant = z.infer<typeof FinanceGrant>;
