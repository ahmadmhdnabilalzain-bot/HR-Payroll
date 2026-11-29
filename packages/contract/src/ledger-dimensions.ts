import { z } from "zod";
import type { AccountClass } from "./ledger-chart";

/**
 * The dimension registry (spec 3.5). A dimension is a key a journal
 * line may carry. The entity is the journal's own, so it is not listed.
 * Where the values come from decides what finance may store:
 *
 * - `tenant-org`: branch and cost centre belong to tenant
 *   configuration's org structure. That spec (2001 to 2012) creates no
 *   such table yet, so finance holds no column for them (Appendix D2);
 *   the key is registered, and `available` is false until it exists.
 * - `hr`: the department comes from `departments` (migration 005).
 * - `plan-16`: the project follows Plan 16 (1605, deferred): a nullable
 *   key with no foreign key until then.
 * - `finance`: company-defined values in `ledger_dimension_values`.
 * - `employee`: a sealed reference. Never a name, never on a line of
 *   class `pay-confidential`; the person appears only in sealed detail.
 */
export const DimensionKey = z.enum(["branch", "department", "cost-centre",
  "project", "employee", "business-line"]);
export type DimensionKey = z.infer<typeof DimensionKey>;

export const DimensionSource = z.enum(["tenant-org", "hr", "plan-16",
  "finance", "employee"]);
export type DimensionSource = z.infer<typeof DimensionSource>;

export interface DimensionDef {
  key: DimensionKey;
  source: DimensionSource;
  /** True when finance can read the values today. */
  available: boolean;
  /** An opaque reference to a person, never shown in clear. */
  sealed: boolean;
  /** Account classes whose lines may carry the key. */
  allowedOn: readonly AccountClass[];
  /** Null: every sector profile. */
  profile: "insurer" | null;
}

const ALL: readonly AccountClass[] = ["normal", "pay-confidential", "tax",
  "clearing"];
const NOT_PAY: readonly AccountClass[] = ["normal", "tax", "clearing"];

export const DIMENSIONS: readonly DimensionDef[] = [
  { key: "branch", source: "tenant-org", available: false, sealed: false,
    allowedOn: ALL, profile: null },
  { key: "department", source: "hr", available: true, sealed: false,
    allowedOn: ALL, profile: null },
  { key: "cost-centre", source: "tenant-org", available: false,
    sealed: false, allowedOn: ALL, profile: null },
  { key: "project", source: "plan-16", available: false, sealed: false,
    allowedOn: ALL, profile: null },
  { key: "employee", source: "employee", available: true, sealed: true,
    allowedOn: NOT_PAY, profile: null },
  { key: "business-line", source: "finance", available: true,
    sealed: false, allowedOn: ALL, profile: "insurer" },
];

/** The dimensions finance itself stores values for (a CHECK mirrors it). */
export const FINANCE_DIMENSION_KINDS: readonly DimensionKey[] =
  DIMENSIONS.filter((d) => d.source === "finance").map((d) => d.key);

export function dimensionsFor(cls: AccountClass): DimensionKey[] {
  return DIMENSIONS.filter((d) => d.allowedOn.includes(cls))
    .map((d) => d.key);
}
