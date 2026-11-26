import { z } from "zod";
import { CycleStatus } from "./appraisals";
import { PersonRef } from "./org";
import { Id, text } from "./primitives";
import { ScaleLevel } from "./talent-settings";

/**
 * Plan 10 Task 5: calibration (owner and hr only). Final ratings are
 * typed by people; the distribution is shown, never enforced.
 */
export const CALIBRATION_NOTE = "Final ratings are set by people. The " +
  "distribution is shown for discussion; the product applies no target " +
  "curve.";

export const CalibrateRequest = z.object({
  copyManagerRatings: z.boolean(),
});
export type CalibrateRequest = z.infer<typeof CalibrateRequest>;

export const FinalRatingSet = z.object({
  rating: z.number().int(),
  reason: text(3, 500),
});
export type FinalRatingSet = z.infer<typeof FinalRatingSet>;

export const CalibrationRow = z.object({
  appraisalId: Id,
  employee: PersonRef,
  departmentId: Id.nullable(),
  departmentName: z.string().nullable(),
  manager: PersonRef.nullable(),
  selfRating: z.number().int().nullable(),
  managerRating: z.number().int().nullable(),
  /** One decimal, only when the peer summary is shown. */
  peerMean: z.string().regex(/^\d{1,2}\.\d$/).nullable(),
  finalRating: z.number().int().nullable(),
  finalReason: z.string().nullable(),
});
export type CalibrationRow = z.infer<typeof CalibrationRow>;

const Count = z.object({ value: z.number().int(),
  count: z.number().int() });

export const Calibration = z.object({
  cycleId: Id,
  status: CycleStatus,
  scale: z.array(ScaleLevel),
  rows: z.array(CalibrationRow),
  distribution: z.array(z.object({ value: z.number().int(),
    label: z.string(), manager: z.number().int(),
    final: z.number().int() })),
  byDepartment: z.array(z.object({ departmentId: Id.nullable(),
    name: z.string(), final: z.array(Count) })),
  missingManagerReviews: z.array(Id),
  note: z.literal(CALIBRATION_NOTE),
});
export type Calibration = z.infer<typeof Calibration>;
