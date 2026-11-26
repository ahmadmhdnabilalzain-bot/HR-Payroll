import {
  TRANSCRIPT_NOTE,
  type Transcript,
  type TranscriptSegment,
} from "@payroll/contract";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { meetingSealer } from "./view";

export interface TranscriptRow {
  id: string;
  company_id: string;
  meeting_id: string;
  recording_id: string;
  status: Transcript["status"];
  provider: string;
  segments_enc: string | null;
  speaker_map: Record<string, string | null>;
  attempts: number;
  lease_until: string | null;
  created_by: string;
  created_at: string;
  completed_at: string | null;
  erase_requested_at: string | null;
  purged_at: string | null;
}

/** What is sealed: segments without people (labels only). */
export type StoredSegment = Omit<TranscriptSegment, "speaker"> &
  { label: string };

export async function latestTranscript(tx: Db, c: string,
  meetingId: string): Promise<TranscriptRow | null> {
  const [t] = await tx.query<TranscriptRow>(
    `SELECT * FROM meeting_transcripts WHERE company_id = $1
     AND meeting_id = $2 ORDER BY created_at DESC, id DESC LIMIT 1`,
    [c, meetingId]);
  return t ?? null;
}

export async function storedSegments(tx: Db, deps: HandlerDeps,
  t: TranscriptRow): Promise<StoredSegment[]> {
  if (t.status !== "done" || t.segments_enc === null) return [];
  const s = await meetingSealer(tx, deps, t.company_id);
  return JSON.parse(s.open("meeting_transcripts", "segments", t.id,
    t.segments_enc)) as StoredSegment[];
}

/** Segments with the organiser's speaker map applied. */
export function withSpeakers(segs: StoredSegment[],
  map: Record<string, string | null>): TranscriptSegment[] {
  return segs.map(({ label, ...s }) => ({ ...s,
    speaker: { label, userId: map[label] ?? null } }));
}

export async function transcriptView(tx: Db, deps: HandlerDeps,
  t: TranscriptRow): Promise<Transcript> {
  return { id: t.id, meetingId: t.meeting_id, recordingId: t.recording_id,
    status: t.status, provider: t.provider,
    segments: withSpeakers(await storedSegments(tx, deps, t),
      t.speaker_map ?? {}),
    accuracyNote: TRANSCRIPT_NOTE, completedAt: t.completed_at };
}
