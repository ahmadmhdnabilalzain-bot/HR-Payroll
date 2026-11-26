import { z } from "zod";
import { Id, Timestamp } from "./primitives";

/** Task 6: machine transcripts (speakers are labels, Ruling 14). */
export const TRANSCRIPT_NOTE = "Machine transcript. It can mishear " +
  "names, numbers and mixed Arabic and English. Check the recording " +
  "before relying on it.";

export const SegmentLanguage = z.enum(["ar", "en", "mixed", "unknown"]);

export const TranscriptSegment = z.object({
  index: z.number().int().min(0),
  startMs: z.number().int().min(0),
  endMs: z.number().int().min(0),
  speaker: z.object({ label: z.string(), userId: Id.nullable() }),
  text: z.string(),
  language: SegmentLanguage,
});
export type TranscriptSegment = z.infer<typeof TranscriptSegment>;

export const TranscriptStatus = z.enum(["queued", "running", "done",
  "failed", "erasing", "purged"]);
export type TranscriptStatus = z.infer<typeof TranscriptStatus>;

export const Transcript = z.object({
  id: Id,
  meetingId: Id,
  recordingId: Id,
  status: TranscriptStatus,
  provider: z.string(),
  segments: z.array(TranscriptSegment),
  accuracyNote: z.literal(TRANSCRIPT_NOTE),
  completedAt: Timestamp.nullable(),
});
export type Transcript = z.infer<typeof Transcript>;

/** The organiser attaches a person to a label; nothing else does. */
export const SpeakerMapUpdate = z.object({
  map: z.array(z.object({ label: z.string().min(1).max(40),
    userId: Id.nullable() })).max(50),
});
export type SpeakerMapUpdate = z.infer<typeof SpeakerMapUpdate>;
