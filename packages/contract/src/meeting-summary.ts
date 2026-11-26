import { z } from "zod";
import { Id, IsoDate, Timestamp } from "./primitives";

/**
 * Task 7: quote-anchored notes and proposed action items. A model
 * never sets an assignee, a due date or a task (Ruling 16).
 */
export const ItemStatus = z.enum(["proposed", "confirmed", "rejected",
  "purged"]);
export type ItemStatus = z.infer<typeof ItemStatus>;

export const Evidence = z.object({
  quote: z.string(),
  segmentFrom: z.number().int().min(0),
  segmentTo: z.number().int().min(0),
  startMs: z.number().int().min(0),
  endMs: z.number().int().min(0),
  /** The full cited text, so a reviewer sees every "not". */
  segmentText: z.string(),
  speakerLabels: z.array(z.string()),
});
export type Evidence = z.infer<typeof Evidence>;

export const SummaryPoint = z.object({
  id: Id,
  text: z.string(),
  evidence: Evidence,
});
export type SummaryPoint = z.infer<typeof SummaryPoint>;

export const ActionItem = z.object({
  id: Id,
  status: ItemStatus,
  text: z.string(),
  evidence: Evidence,
  suggestedAssignee: z.string().nullable(),
  suggestedDue: z.string().nullable(),
  assigneeUserId: Id.nullable(),
  dueDate: IsoDate.nullable(),
  taskId: Id.nullable(),
  decidedBy: Id.nullable(),
  decidedAt: Timestamp.nullable(),
  edited: z.boolean(),
});
export type ActionItem = z.infer<typeof ActionItem>;

export const SUMMARY_NOTE = "Draft made by a language model from the " +
  "transcript. Each line shows the words it came from. Nothing is " +
  "assigned until a person confirms it.";

/** Product defaults, not law or a provider limit. */
export const EXTRACTION_LIMITS = {
  points: 30,
  items: 50,
  quoteMaxChars: 400,
  textMaxChars: 300,
  spanMaxSegments: 3,
} as const;

export const SummaryStatus = z.enum(["queued", "running", "done",
  "failed", "erasing", "purged"]);

export const MeetingSummary = z.object({
  id: Id,
  meetingId: Id,
  status: SummaryStatus,
  points: z.array(SummaryPoint),
  items: z.array(ActionItem),
  rejectedCount: z.number().int().min(0),
  flags: z.array(z.string()),
  note: z.literal(SUMMARY_NOTE),
  model: z.string().nullable(),
});
export type MeetingSummary = z.infer<typeof MeetingSummary>;
