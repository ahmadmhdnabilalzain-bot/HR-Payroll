import { z } from "zod";
import { IsoDate, Money, Period, SignedMoney } from "../primitives";
import { ExposureSummary, ScoreCounts } from "./compliance";
import { Deadline } from "./deadlines";

/** Plan 11 Task 10: the owner brief, one screen of decisions (F4). */
export const BriefKind = z.enum(["pay-run-approval", "gate-review",
  "approvals-waiting", "correction-pending", "deadline-overdue",
  "deadline-soon", "compliance-failed", "readiness-open"]);
export type BriefKind = z.infer<typeof BriefKind>;

export const BriefSeverity = z.enum(["act-now", "this-week", "fyi"]);

export const BriefItem = z.object({
  kind: BriefKind,
  severity: BriefSeverity,
  title: z.string(),
  count: z.number().int().min(1),
  link: z.object({ routeId: z.string(),
    params: z.record(z.string(), z.string()) }),
});
export type BriefItem = z.infer<typeof BriefItem>;

export const BRIEF_STATEMENT = "From approved pay runs and entered " +
  "records. Items marked not assessed have no sourced rule or no input " +
  "yet.";

const Count = z.number().int().min(0);

export const OwnerBrief = z.object({
  asOf: IsoDate,
  role: z.enum(["owner", "hr"]),
  decisions: z.array(BriefItem),
  deadlines: z.array(Deadline),
  compliance: z.object({ score: ScoreCounts, exposure: ExposureSummary }),
  payroll: z.object({ period: Period.nullable(), gross: Money.nullable(),
    previousGross: Money.nullable(), delta: SignedMoney.nullable(),
    headcount: Count, joiners: Count, leavers: Count }),
  gratuityLiability: z.object({ asOf: IsoDate, total: Money.nullable(),
    computedCount: Count, notComputedCount: Count }),
  statement: z.literal(BRIEF_STATEMENT),
});
export type OwnerBrief = z.infer<typeof OwnerBrief>;
