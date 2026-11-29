import { z } from "zod";
import { Id, IsoDate, Timestamp } from "./primitives";

/**
 * An unexplained absence (LEDGER 24bo, 24bj 8): a scheduled work day
 * with no attendance record and no leave. HR decides each one before the
 * run is signed off: the day was justified leave (paid), unpaid leave,
 * or an unjustified absence (priced by the company's policy
 * `unjustifiedDeductionDays`). The salary file and the payslip do not
 * say which. Versioned: the latest decision of a day stands.
 */
export const AbsenceDecisionKind =
  z.enum(["justified-leave", "unpaid-leave", "unjustified"]);

export const AbsenceDecisionInput = z.object({
  employeeId: Id,
  date: IsoDate,
  decision: AbsenceDecisionKind,
}).strict();
export type AbsenceDecisionInput = z.infer<typeof AbsenceDecisionInput>;

export const AbsenceDecision = AbsenceDecisionInput.extend({
  version: z.number().int().min(1),
  decidedBy: Id,
  decidedAt: Timestamp,
});
export type AbsenceDecision = z.infer<typeof AbsenceDecision>;

/** The unexplained days a draft run found, with any decision since. */
export const UnexplainedAbsenceList = z.object({
  items: z.array(z.object({
    employeeId: Id,
    date: IsoDate,
    decision: AbsenceDecisionKind.nullable(),
  })),
});
export type UnexplainedAbsenceList = z.infer<typeof UnexplainedAbsenceList>;
