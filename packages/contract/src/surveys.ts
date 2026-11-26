import { z } from "zod";
import { Audience } from "./library";
import { Id, IsoDate, listOf, text, Timestamp } from "./primitives";

/**
 * Plan 10 Task 9: pulse surveys and eNPS. Responses carry no person
 * and no time; results exist only after close and only for groups of
 * at least the minimum size (Rulings 15 to 19).
 */
export const ANONYMITY_NOTE = "Responses are stored without names, user " +
  "ids or times. Results appear only after the survey closes, and only " +
  "for groups of at least the minimum size. Someone with direct " +
  "database access could still try to link responses by storage order; " +
  "no role in the product can.";

export const ENPS_NOTE = "eNPS: answers 9 and 10 count as promoters, 0 " +
  "to 6 as detractors. Industry convention, not law.";

export const SurveyQuestionKind = z.enum(["enps", "scale-5", "yes-no"]);
export type SurveyQuestionKind = z.infer<typeof SurveyQuestionKind>;

export const SurveyQuestion = z.object({
  id: z.string().regex(/^q\d{1,2}$/),
  text: text(1, 300),
  textAr: text(1, 300).optional(),
  kind: SurveyQuestionKind,
});
export type SurveyQuestion = z.infer<typeof SurveyQuestion>;

const Questions = z.array(SurveyQuestion).min(1).max(20)
  .refine((q) => new Set(q.map((x) => x.id)).size === q.length,
    { message: "question ids must be unique" })
  .refine((q) => q.filter((x) => x.kind === "enps").length <= 1,
    { message: "at most one eNPS question" });

export const SurveyCreate = z.object({
  title: text(1, 120),
  questions: Questions,
  audience: Audience,
  closesOn: IsoDate.optional(),
});
export type SurveyCreate = z.infer<typeof SurveyCreate>;

/** Draft only. */
export const SurveyUpdate = SurveyCreate.partial();
export type SurveyUpdate = z.infer<typeof SurveyUpdate>;

export const Survey = z.object({
  id: Id,
  title: z.string(),
  questions: z.array(SurveyQuestion),
  /** Owner and hr only. */
  audience: Audience.nullable(),
  status: z.enum(["draft", "open", "closed"]),
  closesOn: IsoDate.nullable(),
  openedAt: Timestamp.nullable(),
  closedAt: Timestamp.nullable(),
  invitedCount: z.number().int().nullable(),
  responseCount: z.number().int().nullable(),
  minGroupSize: z.number().int().nullable(),
  /** Null for members not invited. */
  myStatus: z.enum(["responded", "not-responded"]).nullable(),
  note: z.literal(ANONYMITY_NOTE),
});
export type Survey = z.infer<typeof Survey>;
export const SurveyList = listOf(Survey);

export const SurveyResponseCreate = z.object({
  answers: z.array(z.object({ questionId: z.string(),
    value: z.number().int() })).min(1).max(20),
});
export type SurveyResponseCreate = z.infer<typeof SurveyResponseCreate>;

/** Echoes nothing of the answers. */
export const SurveyReceipt = z.object({
  received: z.literal(true),
  note: z.literal(ANONYMITY_NOTE),
}).strict();

export const EnpsSummary = z.object({
  promoters: z.number().int(),
  passives: z.number().int(),
  detractors: z.number().int(),
  score: z.number().int().min(-100).max(100),
});
export type EnpsSummary = z.infer<typeof EnpsSummary>;

export const QuestionResult = z.object({
  questionId: z.string(),
  kind: SurveyQuestionKind,
  n: z.number().int(),
  counts: z.array(z.object({ value: z.number().int(),
    count: z.number().int() })),
  mean: z.string().nullable(),
  enps: EnpsSummary.nullable(),
});
export type QuestionResult = z.infer<typeof QuestionResult>;

export const GroupResult = z.object({
  name: z.string(),
  responseCount: z.number().int(),
  /** Team names folded into an "Other teams" row; empty otherwise. */
  mergedGroups: z.array(z.string()),
  questions: z.array(QuestionResult),
});

export const SurveyResults = z.object({
  surveyId: Id,
  minGroupSize: z.number().int(),
  invitedCount: z.number().int(),
  responseCount: z.number().int(),
  responseRate: z.number().int().min(0).max(100),
  overall: z.array(QuestionResult).nullable(),
  groups: z.array(GroupResult),
  hiddenGroupCount: z.number().int(),
  notes: z.tuple([z.literal(ANONYMITY_NOTE), z.literal(ENPS_NOTE)]),
});
export type SurveyResults = z.infer<typeof SurveyResults>;
