import { MEETING_DEFAULTS, TRANSCRIPT_NOTE } from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { runTranscriptions } from "../src/meetings/transcribe";
import { SEGMENTS, storedWorld } from "./helpers/meeting-ai";

const T = (id: string) => `recordings/${id}/transcribe`;

describe("meeting transcripts", () => {
  it("transcript_needs_all_consent", async () => {
    const w = await storedWorld({ employee: [true, false, false] });
    const r = await w.as("manager", "POST", T(w.recordingId));
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("TRANSCRIPTION_CONSENT_MISSING");
    expect(r.body.error.detail).toEqual({ count: "1" });
  });

  it("transcript_job_stores_encrypted", async () => {
    const w = await storedWorld();
    w.meet.transcriber.script(SEGMENTS);
    const r = await w.as("manager", "POST", T(w.recordingId));
    expect(r.status, r.text).toBe(201);
    expect(r.body.status).toBe("queued");
    expect(r.body.accuracyNote).toBe(TRANSCRIPT_NOTE);
    const again = await w.as("manager", "POST", T(w.recordingId));
    expect(again.body.error.code).toBe("TRANSCRIPT_EXISTS");
    expect(await runTranscriptions(w.enter, w.jobDeps))
      .toEqual({ done: 1, failed: 0, retried: 0 });
    const g = await w.as("employee", "GET", "transcript");
    expect(g.body.status).toBe("done");
    expect(g.body.segments.map((s: { index: number; text: string;
      speaker: { label: string } }) => [s.index, s.speaker.label, s.text]))
      .toEqual(SEGMENTS.map((s, i) => [i, "Speaker ?", s.text]));
    expect(g.body.segments[1].startMs).toBe(4000);
    const [row] = await w.rows<{ segments_enc: string }>(
      "SELECT segments_enc FROM meeting_transcripts");
    expect(row!.segments_enc).not.toMatch(/budget|Thursday|report/);
    expect(w.meet.transcriber.calls[0]!.languageHints)
      .toEqual(["ar-AE", "en"]);
    expect(Buffer.from(w.meet.transcriber.calls[0]!.bytes).toString())
      .toContain("fake audio");
    expect(JSON.stringify(w.ctx.logs)).not.toMatch(/budget|Thursday/);
    expect(await w.actions("meeting.transcript-completed")).toEqual([
      { data: { segmentCount: 3 } }]);
  });

  it("transcript_consent_withdrawn_before_run", async () => {
    const w = await storedWorld();
    w.meet.transcriber.script(SEGMENTS);
    await w.as("manager", "POST", T(w.recordingId));
    await w.consent("employee", true, false, false);
    // The withdrawal marks it for erasure; the job never picks it up.
    expect(await runTranscriptions(w.enter, w.jobDeps))
      .toEqual({ done: 0, failed: 0, retried: 0 });
    expect(w.meet.transcriber.calls).toEqual([]);
    const g = await w.as("manager", "GET", "transcript");
    expect(g.body.status).toBe("erasing");
    expect(g.body.segments).toEqual([]);
  });

  it("transcript_participants_only", async () => {
    const w = await storedWorld();
    await w.as("manager", "POST", T(w.recordingId));
    expect((await w.as("hr", "GET", "transcript")).status).toBe(404);
    expect((await w.as("owner", "GET", "transcript")).status).toBe(404);
    expect((await w.as("employee", "GET", "transcript")).status).toBe(200);
    const e = await w.as("employee", "POST", T(w.recordingId));
    expect(e.status).toBe(403);
  });

  it("speaker_map", async () => {
    const w = await storedWorld();
    w.meet.transcriber.script(SEGMENTS);
    await w.as("manager", "POST", T(w.recordingId));
    const early = await w.as("manager", "PUT", "transcript/speakers",
      { map: [{ label: "Speaker ?", userId: w.s.employee.userId }] });
    expect(early.body.error.code).toBe("TRANSCRIPT_NOT_READY");
    await runTranscriptions(w.enter, w.jobDeps);
    const ok = await w.as("manager", "PUT", "transcript/speakers",
      { map: [{ label: "Speaker ?", userId: w.s.employee.userId }] });
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body.segments[0].speaker.userId).toBe(w.s.employee.userId);
    const bad = await w.as("manager", "PUT", "transcript/speakers",
      { map: [{ label: "Speaker ?", userId: w.s.hr.userId }] });
    expect(bad.status).toBe(422);
    expect(bad.body.error.code).toBe("SPEAKER_NOT_PARTICIPANT");
  });

  it("transcript_disabled_company and provider retries", async () => {
    const w = await storedWorld();
    const g = await w.as("owner", "GET", "/v1/meeting-settings");
    await w.as("owner", "PUT", "/v1/meeting-settings", { ...MEETING_DEFAULTS,
      meetingsEnabled: true, recordingAllowed: true, retentionDays: 30,
      expectedVersion: g.body.version });
    const r = await w.as("manager", "POST", T(w.recordingId));
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("SETTING_DEPENDENCY");
    expect(r.body.error.detail).toEqual({ field: "transcriptionAllowed" });
  });

  it("a failing provider is retried, then the transcript fails", async () => {
    const w = await storedWorld();
    const fail = { status: "failed" as const, retryable: true, code: "X" };
    for (let i = 0; i < 3; i++) w.meet.transcriber.script(fail);
    await w.as("manager", "POST", T(w.recordingId));
    expect((await runTranscriptions(w.enter, w.jobDeps)).retried).toBe(1);
    expect((await runTranscriptions(w.enter, w.jobDeps)).retried).toBe(1);
    expect((await runTranscriptions(w.enter, w.jobDeps)).failed).toBe(1);
    expect(w.meet.transcriber.calls.length).toBe(3);
  });
});
