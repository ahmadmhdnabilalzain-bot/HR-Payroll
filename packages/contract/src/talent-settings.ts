import { z } from "zod";
import { Id, listOf, text, Timestamp } from "./primitives";

/**
 * Plan 10 Task 1: talent settings (one row per company, optimistic
 * version) and rating scales. Every default is a product default, not
 * law (Ruling 29).
 */
export const ScaleLevel = z.object({
  value: z.number().int().min(1).max(10),
  label: text(1, 40),
  labelAr: text(1, 40).optional(),
});
export type ScaleLevel = z.infer<typeof ScaleLevel>;

const ascending = (levels: { value: number }[]) =>
  levels.every((l, i) => i === 0 || l.value > levels[i - 1]!.value);

const Levels = z.array(ScaleLevel).min(2).max(10)
  .refine(ascending, { message: "values must be strictly ascending" });

export const RatingScaleCreate = z.object({
  name: text(1, 80),
  levels: Levels,
});
export type RatingScaleCreate = z.infer<typeof RatingScaleCreate>;

export const ScaleStatus = z.enum(["active", "retired"]);

export const RatingScaleUpdate = z.object({
  name: text(1, 80).optional(),
  levels: Levels.optional(),
  status: ScaleStatus.optional(),
});
export type RatingScaleUpdate = z.infer<typeof RatingScaleUpdate>;

export const RatingScale = z.object({
  id: Id,
  name: z.string(),
  levels: z.array(ScaleLevel),
  status: ScaleStatus,
  inUse: z.boolean(),
  createdAt: Timestamp,
});
export type RatingScale = z.infer<typeof RatingScale>;

export const RatingScaleList = listOf(RatingScale);

export const TALENT_DEFAULTS_NOTE = "Product defaults, not law. Change " +
  "them to match your company's rules.";

export const TALENT_DEFAULTS = {
  surveyMinGroupSize: 5,
  peerReviewMinCount: 3,
  certAlertDays: 30,
  trainingDueSoonDays: 14,
  policyAckDueDays: 14,
  skillScaleId: null,
  companyValues: [] as string[],
};

const days = z.number().int().min(1).max(365);

export const TalentSettingsBody = z.object({
  surveyMinGroupSize: z.number().int().min(3).max(50),
  peerReviewMinCount: z.number().int().min(2).max(10),
  certAlertDays: days,
  trainingDueSoonDays: days,
  policyAckDueDays: days,
  skillScaleId: Id.nullable(),
  companyValues: z.array(text(1, 40)).max(20)
    .refine((v) => new Set(v).size === v.length,
      { message: "values must be unique" }),
});
export type TalentSettingsBody = z.infer<typeof TalentSettingsBody>;

export const TalentSettings = TalentSettingsBody.extend({
  version: z.number().int().min(0),
  note: z.literal(TALENT_DEFAULTS_NOTE),
});
export type TalentSettings = z.infer<typeof TalentSettings>;

export const TalentSettingsUpdate = TalentSettingsBody.extend({
  version: z.number().int().min(0),
});
export type TalentSettingsUpdate = z.infer<typeof TalentSettingsUpdate>;
