import { RECORDING_BANNER } from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { collectRecordings } from "../src/meetings/collect";
import { roomName } from "../src/meetings/room-name";
import { fakeAudio } from "./helpers/fake-meetings";
import { meetingWorld } from "./helpers/meeting-world";
import { callBytes, enableMfa, login } from "./helpers/test-app";

type W = Awaited<ReturnType<typeof meetingWorld>>;

/** Manager and employee in a with-consent meeting, both admitted. */
async function room(o: { third?: boolean } = {}) {
  const w = await meetingWorld({ recordingMode: "with-consent",
    lobby: false, ...o });
  w.toStart();
  await w.as("manager", "POST", "join");
  await w.as("employee", "POST", "join");
  return w;
}

async function recorded(w: W) {
  await w.consent("manager", true);
  await w.consent("employee", true);
  const r = await w.as("manager", "POST", "recording/start");
  expect(r.status, r.text).toBe(200);
  return r.body.id as string;
}

async function ended(w: W, recordingId: string) {
  await w.as("manager", "POST", "recording/stop");
  const [row] = await w.rows<{ provider_recording_id: string }>(
    "SELECT provider_recording_id FROM meeting_recordings WHERE id = $1",
    [recordingId]);
  const signed = w.meet.media.event({ kind: "recording-ended",
    eventId: `end-${recordingId}`, room: roomName(w.s.companyId,
      w.meetingId), providerRecordingId: row!.provider_recording_id,
    at: new Date(Date.parse(w.start) + 600_000).toISOString() });
  const res = await w.ctx.app.request("/v1/media-webhooks/meetings",
    { method: "POST", body: signed.rawBody, headers: {
      "content-type": "application/json",
      authorization: signed.authorization } });
  expect(res.status).toBe(204);
}

describe("consent-gated recording", () => {
  it("recording_off_mode_refused", async () => {
    const w = await meetingWorld({ lobby: false });
    w.toStart();
    await w.as("manager", "POST", "join");
    await w.consent("manager", true);
    const r = await w.as("manager", "POST", "recording/start");
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("RECORDING_MODE_OFF");
  });

  it("recording_needs_everyone", async () => {
    const w = await room();
    await w.consent("manager", true);
    const r = await w.as("manager", "POST", "recording/start");
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("RECORDING_CONSENT_MISSING");
    expect(r.body.error.detail).toEqual({ count: "1" });
    expect(r.text).not.toContain(w.s.employee.userId);
    expect(r.text).not.toContain("employee");
    await w.consent("employee", true);
    const ok = await w.as("manager", "POST", "recording/start");
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body.status).toBe("active");
    const m = w.meet.media.methods();
    expect(m.indexOf("broadcast")).toBeGreaterThan(-1);
    expect(m.indexOf("broadcast")).toBeLessThan(
      m.indexOf("startAudioRecording"));
    expect(w.meet.media.calls.find((c) => c.method === "broadcast")
      ?.args[1]).toEqual({ type: "recording-state", active: true });
    for (const who of ["manager", "employee"] as const) {
      const s = await w.as(who, "GET", "room");
      expect(s.body.banner.en).toBe(RECORDING_BANNER.en);
      expect(s.body.recording.active).toBe(true);
    }
    expect(await w.actions("meeting.recording-started")).toEqual([
      { data: { participantCount: 2 } }]);
  });

  it("recording_never_includes_unconsented", async () => {
    const w = await room({ third: true });
    const recId = await recorded(w);
    const j = await w.as(w.third!, "POST", "join");
    expect(j.body).toEqual({ state: "waiting",
      reason: "recording-consent-required" });
    const admit = await w.as("manager", "POST",
      `participants/${w.third!.userId}/admit`);
    expect(admit.status).toBe(409);
    expect(admit.body.error.code).toBe("RECORDING_CONSENT_MISSING");
    const wd = await w.consent("employee", false);
    expect(wd.status, wd.text).toBe(200);
    expect(w.meet.media.methods()).toContain("stopRecording");
    const [rec] = await w.rows<{ stop_reason: string;
      participant_user_ids: string[]; status: string }>(
      "SELECT * FROM meeting_recordings WHERE id = $1", [recId]);
    expect(rec!.stop_reason).toBe("consent-withdrawn");
    expect(rec!.status).toBe("erasing");
    expect(String(rec!.participant_user_ids)).not.toContain(
      w.third!.userId);
    const s = await w.as("manager", "GET", "room");
    expect(s.body.banner).toBeNull();
    expect(s.body.recording.active).toBe(false);
  });

  it("admitted_later_with_consent_joins_the_list", async () => {
    const w = await room({ third: true });
    const recId = await recorded(w);
    await w.consent(w.third!, true);
    const j = await w.as(w.third!, "POST", "join");
    expect(j.body.state).toBe("admitted");
    const [rec] = await w.rows<{ participant_user_ids: string[] }>(
      "SELECT participant_user_ids FROM meeting_recordings WHERE id = $1",
      [recId]);
    expect(String(rec!.participant_user_ids)).toContain(w.third!.userId);
  });

  it("consent_records_are_append_only", async () => {
    const w = await room();
    await w.consent("employee", true);
    await w.consent("employee", false);
    const rows = await w.rows<{ action: string; notice_hash: string }>(
      "SELECT action, notice_hash FROM meeting_consents WHERE user_id = $1",
      [w.s.employee.userId]);
    expect(rows.map((r) => r.action)).toEqual(["granted", "withdrawn"]);
    for (const r of rows) expect(r.notice_hash).toMatch(/^[0-9a-f]{64}$/);
    const grants = await w.rows<{ privilege_type: string }>(
      `SELECT privilege_type FROM information_schema.role_table_grants
       WHERE grantee = 'payroll_app' AND table_name = 'meeting_consents'`);
    expect(grants.map((g) => g.privilege_type).sort())
      .toEqual(["INSERT", "SELECT"]);
    const old = await w.as("employee", "PUT", "consent", {
      noticeVersion: "meetings-consent-v0",
      purposes: { record: true, transcribe: false, summarise: false } });
    expect(old.status).toBe(409);
    expect(old.body.error.code).toBe("CONSENT_NOTICE_OUTDATED");
    expect(await w.actions("meeting.consent-withdrawn")).toEqual([
      { data: { consentPurposes: ["record"],
        noticeVersion: "meetings-consent-v1" } }]);
  });

  it("join_without_consent_allowed", async () => {
    const w = await room({ third: true });
    await w.consent(w.third!, false);
    const j = await w.as(w.third!, "POST", "join");
    expect(j.body.state).toBe("admitted");
    const mine = await w.as(w.third!, "GET", "consent");
    expect(mine.body.purposes).toEqual({ record: false, transcribe: false,
      summarise: false });
    expect(mine.body.notice.en.heading).toBe("Recording this meeting");
  });

  it("collect_stores_encrypted_and_deletes_at_provider", async () => {
    const w = await room();
    const recId = await recorded(w);
    await ended(w, recId);
    const out = await collectRecordings(w.enter, w.jobDeps);
    expect(out).toEqual({ stored: 1, failed: 0, erased: 0 });
    const blobs = (w.ctx.deps.blobs as unknown as { dump(): Map<string,
      Uint8Array> }).dump();
    const key = `${w.s.companyId}/meetings/${recId}`;
    expect(blobs.has(key)).toBe(true);
    expect(Buffer.from(blobs.get(key)!).toString())
      .not.toContain("fake audio");
    expect(w.meet.media.methods()).toContain("deleteRecording");
    expect(w.meet.media.recordings.size).toBe(0);
    const list = await w.as("employee", "GET", "recordings");
    expect(list.body.items[0].status).toBe("stored");
    expect(list.body.items[0].bytes).toBe(fakeAudio(1).length);
    expect(await w.actions("meeting.recording-stored")).toEqual([
      { data: { audioBytes: fakeAudio(1).length } }]);
    expect(await collectRecordings(w.enter, w.jobDeps))
      .toEqual({ stored: 0, failed: 0, erased: 0 });
  });

  it("end_meeting_stops_recording", async () => {
    const w = await room();
    const recId = await recorded(w);
    expect((await w.as("manager", "POST", "end")).status).toBe(200);
    const [r] = await w.rows<{ stop_reason: string; status: string }>(
      "SELECT stop_reason, status FROM meeting_recordings WHERE id = $1",
      [recId]);
    expect(r).toEqual({ stop_reason: "meeting-ended", status: "stopping" });
  });

  it("provider_start_failure_keeps_the_failed_row", async () => {
    const w = await room();
    await w.consent("manager", true);
    await w.consent("employee", true);
    w.meet.media.failNext("startAudioRecording", { status: "failed",
      retryable: true, code: "X" });
    const r = await w.as("manager", "POST", "recording/start");
    expect(r.status).toBe(502);
    const rows = await w.rows<{ status: string }>(
      "SELECT status FROM meeting_recordings");
    expect(rows).toEqual([{ status: "failed" }]);
    const b = w.meet.media.calls.filter((c) => c.method === "broadcast");
    expect(b.map((c) => (c.args[1] as { active: boolean }).active))
      .toEqual([true, false]);
  });

  it("download_participant_mfa_only", async () => {
    const w = await room();
    const recId = await recorded(w);
    await ended(w, recId);
    await collectRecordings(w.enter, w.jobDeps);
    const path = `/v1/meetings/${w.meetingId}/recordings/${recId}/audio`;
    const plain = await login(w.ctx.app, w.s.employee.email,
      "correct horse battery staple");
    const noMfa = await callBytes(w.ctx.app, plain.body.token,
      w.s.companyId, path);
    expect(noMfa.status).toBe(403);
    const ok = await callBytes(w.ctx.app, w.s.employee.token,
      w.s.companyId, path);
    expect(ok.status).toBe(200);
    expect(Buffer.from(ok.bytes).toString()).toBe(
      Buffer.from(fakeAudio(1)).toString());
    expect(ok.headers.get("content-type")).toBe("audio/ogg");
    expect(ok.headers.get("content-disposition")).toMatch(/^attachment;/);
    expect(ok.headers.get("cache-control")).toBe("no-store");
    const hr = await callBytes(w.ctx.app, w.s.hr.token, w.s.companyId,
      path);
    expect(hr.status).toBe(404);
    expect((await w.actions("meeting.recording-downloaded")).length)
      .toBe(1);
    void enableMfa;
  });
});
