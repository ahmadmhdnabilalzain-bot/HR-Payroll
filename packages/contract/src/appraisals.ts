import { z } from "zod";
import { PersonRef } from "./org";
import { Id, IsoDate, listOf, text, Timestamp } from "./primitives";
import { ScaleLevel } from "./talent-settings";

/**
 * Plan 10 Task 4: appraisal cycles with self, manager and optional
 * peer (360) reviews. Ratings are typed by people (Ruling 6); peer
 * authors are confidential to owner and hr (Ruling 8).
 */
export const ReviewKind = z.enum(["self", "manager", "peer"]);
export type ReviewKind = z.infer<typeof ReviewKind>;
export const CycleStatus = z.enum(["draft", "open", "calibration",
  "closed"]);
export type CycleStatus = z.infer<typeof CycleStatus>;

export const AppraisalQuestion = z.object({
  id: z.string().regex(/^q\d{1,2}$/),
  text: text(1, 300),
  textAr: text(1, 300).optional(),
  kind: z.enum(["rating", "text"]),
  appliesTo: z.array(ReviewKind).min(1).max(3),
});
export type AppraisalQuestion = z.infer<typeof AppraisalQuestion>;

const Participants = z.union([
  z.object({ allActive: z.literal(true) }).strict(),
  z.object({ departmentIds: z.array(Id).min(1).max(200) }).strict(),
]);

const DueDates = z.object({
  self: IsoDate.optional(),
  manager: IsoDate.optional(),
  peer: IsoDate.optional(),
});

const Questions = z.array(AppraisalQuestion).min(1).max(30)
  .refine((q) => new Set(q.map((x) => x.id)).size === q.length,
    { message: "question ids must be unique" });

const CycleFields = z.object({
  name: text(1, 120),
  periodStart: IsoDate,
  periodEnd: IsoDate,
  ratingScaleId: Id,
  selfReview: z.boolean(),
  peerReview: z.object({ enabled: z.boolean(),
    maxPeers: z.number().int().min(1).max(10) }),
  questions: Questions,
  participants: Participants,
  dueDates: DueDates.optional(),
});

export const AppraisalCycleCreate = CycleFields.refine(
  (b) => b.periodEnd >= b.periodStart,
  { path: ["periodEnd"], message: "periodEnd is before periodStart" });
export type AppraisalCycleCreate = z.infer<typeof AppraisalCycleCreate>;

/** Draft only. */
export const AppraisalCycleUpdate = CycleFields.partial();
export type AppraisalCycleUpdate = z.infer<typeof AppraisalCycleUpdate>;

export const AppraisalCycle = z.object({
  id: Id,
  name: z.string(),
  periodStart: IsoDate,
  periodEnd: IsoDate,
  status: CycleStatus,
  ratingScaleId: Id,
  /** Snapshot taken at open; later scale edits change nothing. */
  scale: z.array(ScaleLevel).nullable(),
  selfReview: z.boolean(),
  peerReview: z.object({ enabled: z.boolean(), maxPeers: z.number().int() }),
  questions: z.array(AppraisalQuestion),
  participants: Participants,
  dueDates: DueDates,
  participantCount: z.number().int(),
  createdBy: Id,
  createdAt: Timestamp,
  openedAt: Timestamp.nullable(),
  closedAt: Timestamp.nullable(),
});
export type AppraisalCycle = z.infer<typeof AppraisalCycle>;
export const AppraisalCycleList = listOf(AppraisalCycle);

export const ReviewAnswer = z.object({
  questionId: z.string(),
  rating: z.number().int().nullable(),
  comment: z.string().nullable(),
});
export type ReviewAnswer = z.infer<typeof ReviewAnswer>;

export const ReviewView = z.object({
  kind: ReviewKind,
  author: PersonRef.nullable(),
  status: z.enum(["draft", "submitted"]),
  answers: z.array(ReviewAnswer),
  overallRating: z.number().int().nullable(),
  submittedAt: Timestamp.nullable(),
});
export type ReviewView = z.infer<typeof ReviewView>;

const Count = z.object({ value: z.number().int(),
  count: z.number().int() });

export const PeerSummary = z.object({
  nominated: z.number().int(),
  submitted: z.number().int(),
  shown: z.boolean(),
  minCount: z.number().int(),
  questions: z.array(z.object({
    questionId: z.string(),
    ratingCounts: z.array(Count),
    comments: z.array(z.string()),
  })),
  overallCounts: z.array(Count),
  /** With authors: owner and hr only, else null. */
  reviews: z.array(ReviewView).nullable(),
});
export type PeerSummary = z.infer<typeof PeerSummary>;

const Progress = z.enum(["none", "draft", "submitted"]);

export const AppraisalSummary = z.object({
  id: Id,
  cycleId: Id,
  employee: PersonRef,
  manager: PersonRef.nullable(),
  selfStatus: Progress,
  managerStatus: Progress,
  peersSubmitted: z.number().int(),
  peersNominated: z.number().int(),
  finalRating: z.number().int().nullable(),
});
export type AppraisalSummary = z.infer<typeof AppraisalSummary>;
export const AppraisalSummaryList = listOf(AppraisalSummary);

export const Appraisal = AppraisalSummary.extend({
  self: ReviewView.nullable(),
  managerReview: ReviewView.nullable(),
  peers: PeerSummary.nullable(),
  peerNominees: z.array(PersonRef).nullable(),
  myPeerReview: ReviewView.nullable(),
});
export type Appraisal = z.infer<typeof Appraisal>;

export const ReviewSave = z.object({
  answers: z.array(z.object({
    questionId: z.string().regex(/^q\d{1,2}$/),
    rating: z.number().int().nullable().optional(),
    comment: text(0, 4000).nullable().optional(),
  })).max(30),
  overallRating: z.number().int().nullable().optional(),
  submit: z.boolean(),
});
export type ReviewSave = z.infer<typeof ReviewSave>;

export const ReviewParams = z.object({ id: Id, kind: ReviewKind });

export const PeerNomination = z.object({
  peerEmployeeIds: z.array(Id).max(10),
});
export type PeerNomination = z.infer<typeof PeerNomination>;

export const PeerTask = z.object({
  appraisalId: Id,
  cycleId: Id,
  cycleName: z.string(),
  employee: PersonRef,
  status: z.enum(["draft", "submitted", "none"]),
  dueDate: IsoDate.nullable(),
});
export const PeerTaskList = listOf(PeerTask);

export const AppraisalQuery = z.object({
  cycleId: Id.optional(),
  employeeId: Id.optional(),
});
