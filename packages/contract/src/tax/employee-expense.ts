import { z } from "zod";
import { Id, IsoDate, Money, Timestamp } from "../primitives";
import { DEC17_NOTE } from "./statements";

/** Decision 17 cases (copies of the engine's values). */
export const EmployeeExpenseCase = z.enum(["transport", "food-remote",
  "accommodation", "new-employee-accommodation", "phone-internet",
  "parking"]);
export type EmployeeExpenseCase = z.infer<typeof EmployeeExpenseCase>;

export const Decision17Outcome = z.enum(["conditions-met",
  "condition-not-met", "not-assessed"]);
export type Decision17Outcome = z.infer<typeof Decision17Outcome>;

export const ConditionView = z.object({
  id: z.string(),
  text: z.string(),
  /** Met only by a documented policy (a reference is required). */
  policy: z.boolean(),
  /** Worked out by the engine (not attested). */
  computed: z.boolean(),
});

export const CaseView = z.object({
  case: EmployeeExpenseCase,
  conditions: z.array(ConditionView),
  needsDocumentedPolicy: z.boolean(),
  sourceNote: z.string(),
});

export const EmployeeExpenseCatalogue = z.object({
  cases: z.array(CaseView),
  note: z.literal(DEC17_NOTE),
});

export const EmployeeExpenseAssessmentPut = z.object({
  case: EmployeeExpenseCase,
  attestations: z.record(z.string().max(60), z.boolean().nullable()),
  stayDays: z.number().int().min(1).max(3650).optional(),
  policyReference: z.string().trim().min(1).max(200).optional(),
  /** Defaults to the document's tax date. */
  expenseDate: IsoDate.optional(),
});
export type EmployeeExpenseAssessmentPut =
  z.infer<typeof EmployeeExpenseAssessmentPut>;

export const EmployeeExpenseAssessmentView = z.object({
  documentId: Id,
  case: EmployeeExpenseCase,
  outcome: Decision17Outcome,
  met: z.array(z.string()),
  unmet: z.array(z.string()),
  unknown: z.array(z.string()),
  policyConditions: z.array(z.string()),
  policyReference: z.string().nullable(),
  packVersion: z.string().nullable(),
  reason: z.string().nullable(),
  /** The company's own figure, shown beside the outcome; never set. */
  claimedVat: Money.nullable(),
  /** condition-not-met while claimedVat is above zero. */
  mismatch: z.boolean(),
  assessedBy: Id,
  assessedAt: Timestamp,
  note: z.literal(DEC17_NOTE),
});
export type EmployeeExpenseAssessmentView =
  z.infer<typeof EmployeeExpenseAssessmentView>;
