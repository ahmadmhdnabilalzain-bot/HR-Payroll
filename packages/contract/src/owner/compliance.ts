import { z } from "zod";
import { IsoDate, Money } from "../primitives";
import { TraceLine } from "../trace";

/**
 * Plan 11 Task 5: the compliance score (F5). Fine exposure is shown
 * only where a sourced rule sets the amount (Ruling 10); nothing
 * unsourced is ever shown as zero.
 */
export const Exposure = z.discriminatedUnion("status", [
  z.object({ status: z.literal("computed"), amount: Money,
    trace: z.array(TraceLine) }),
  z.object({ status: z.literal("not-assessed"), reason: z.string() }),
  z.object({ status: z.literal("none") }),
]);
export type Exposure = z.infer<typeof Exposure>;

export const ComplianceCheckId = z.enum(["wps-salary-last-period",
  "gpssa-last-period", "sif-last-run-clean",
  "emiratisation-next-checkpoint", "audit-chain", "contract-figures"]);

export const ComplianceCheck = z.object({
  id: ComplianceCheckId,
  label: z.string(),
  status: z.enum(["pass", "fail", "not-assessed", "not-applicable"]),
  basis: z.enum(["rule", "product-check"]),
  rule: TraceLine.nullable(),
  reason: z.string().nullable(),
  fix: z.string().nullable(),
  fixBy: IsoDate.nullable(),
  exposure: Exposure,
});
export type ComplianceCheck = z.infer<typeof ComplianceCheck>;

export const COMPLIANCE_STATEMENT = "A score of this system's own " +
  "checks. Fines are shown only where a sourced rule sets the amount; " +
  "every other item says not assessed. Not legal advice.";

const Count = z.number().int().min(0);

export const ScoreCounts = z.object({ passed: Count, failed: Count,
  notAssessed: Count, notApplicable: Count,
  percent: z.number().int().min(0).max(100).nullable() });

export const ExposureSummary = z.object({
  computedTotal: Money.nullable(), computedCount: Count,
  notAssessedCount: Count });

export const ComplianceScore = z.object({
  asOf: IsoDate,
  checks: z.array(ComplianceCheck),
  score: ScoreCounts,
  exposure: ExposureSummary,
  statement: z.literal(COMPLIANCE_STATEMENT),
});
export type ComplianceScore = z.infer<typeof ComplianceScore>;
