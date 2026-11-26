import { z } from "zod";
import { Id, listOf, Timestamp } from "./primitives";

/** Task 5: an audio-only recording (Ruling 12). */
export const RecordingStatus = z.enum(["starting", "active", "stopping",
  "stored", "failed", "erasing", "purged"]);
export type RecordingStatus = z.infer<typeof RecordingStatus>;

export const StopReason = z.enum(["host", "consent-withdrawn",
  "meeting-ended", "provider"]);
export type StopReason = z.infer<typeof StopReason>;

export const Recording = z.object({
  id: Id,
  meetingId: Id,
  status: RecordingStatus,
  startedAt: Timestamp,
  stoppedAt: Timestamp.nullable(),
  stopReason: StopReason.nullable(),
  participantCount: z.number().int().min(0),
  durationSeconds: z.number().int().min(0).nullable(),
  bytes: z.number().int().min(0).nullable(),
});
export type Recording = z.infer<typeof Recording>;

export const RecordingList = listOf(Recording);

export const RecordingParams = z.object({ id: Id, recordingId: Id });

/** The audio itself (binary; always an attachment). */
export const RecordingAudio = z.string();
