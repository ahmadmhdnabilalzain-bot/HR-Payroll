import { collectRecordings } from "../../src/meetings/collect";
import type { TranscriptSegmentRaw } from "../../src/meetings/ports";
import { roomName } from "../../src/meetings/room-name";
import { runTranscriptions } from "../../src/meetings/transcribe";
import type { FakeMeetingOpts } from "./fake-meetings";
import { meetingWorld, type Who } from "./meeting-world";

export type MeetingWorld = Awaited<ReturnType<typeof meetingWorld>>;

type Purposes = [boolean, boolean, boolean];

/** Three segments (Task 7's extraction cases use the same words). */
export const SEGMENTS: TranscriptSegmentRaw[] = [
  { startMs: 1000, endMs: 4000, speakerLabel: null,
    text: "Sara will send the budget by Thursday", language: "en" },
  { startMs: 4000, endMs: 9000, speakerLabel: null,
    text: "we will not send the report this week", language: "en" },
  { startMs: 9000, endMs: 12000, speakerLabel: null,
    text: "Omar can you book the room", language: "en" },
];

/** Ends the running recording at the fake provider (signed webhook). */
export async function endRecording(w: MeetingWorld, recordingId: string)
  : Promise<void> {
  await w.as("manager", "POST", "recording/stop");
  const [row] = await w.rows<{ provider_recording_id: string }>(
    "SELECT provider_recording_id FROM meeting_recordings WHERE id = $1",
    [recordingId]);
  const signed = w.meet.media.event({ kind: "recording-ended",
    eventId: `end-${recordingId}`, room: roomName(w.s.companyId,
      w.meetingId), providerRecordingId: row!.provider_recording_id,
    at: new Date(w.ctx.clock.now.getTime() + 60_000).toISOString() });
  const res = await w.ctx.app.request("/v1/media-webhooks/meetings",
    { method: "POST", body: signed.rawBody, headers: {
      "content-type": "application/json",
      authorization: signed.authorization } });
  if (res.status !== 204) throw new Error(`hook ${res.status}`);
}

/**
 * Manager (organiser) and employee in a with-consent meeting with a
 * stored recording. `employee` and `manager` say which purposes each
 * agreed to (default all three).
 */
export async function storedWorld(o: FakeMeetingOpts & {
  manager?: Purposes; employee?: Purposes; title?: string } = {}) {
  const w = await meetingWorld({ ...o, recordingMode: "with-consent",
    lobby: false });
  w.toStart();
  await w.as("manager", "POST", "join");
  await w.as("employee", "POST", "join");
  const agree = (who: Who, p: Purposes = [true, true, true]) =>
    w.consent(who, ...p);
  await agree("manager", o.manager);
  await agree("employee", [true, ...(o.employee ?? [true, true, true])
    .slice(1)] as Purposes);
  const start = await w.as("manager", "POST", "recording/start");
  if (start.status !== 200) throw new Error(`start ${start.text}`);
  const recordingId = start.body.id as string;
  await endRecording(w, recordingId);
  await collectRecordings(w.enter, w.jobDeps);
  return { ...w, recordingId };
}

/** A stored recording with a `done` transcript of SEGMENTS. */
export async function transcribedWorld(o: Parameters<typeof storedWorld>[0]
  & { segments?: TranscriptSegmentRaw[] } = {}) {
  const w = await storedWorld(o);
  w.meet.transcriber.script(o.segments ?? SEGMENTS);
  const r = await w.as("manager", "POST",
    `recordings/${w.recordingId}/transcribe`);
  if (r.status !== 201) throw new Error(`transcribe ${r.text}`);
  await runTranscriptions(w.enter, w.jobDeps);
  return { ...w, transcriptId: r.body.id as string };
}
