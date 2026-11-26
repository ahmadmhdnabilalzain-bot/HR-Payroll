import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  CHECKLIST_KEYS,
  MEETING_PROCESSORS,
  type ProcessorEntry,
} from "@payroll/contract";
import { describe, expect, it } from "vitest";
import {
  HttpFailure,
  type HttpRequest,
  type HttpResponse,
} from "../src/channels/ports";
import { livekitMedia } from "../src/meetings/adapters/livekit";
import { signHs256, verifyHs256 } from "../src/meetings/adapters/livekit-jwt";
import { buildMeetingPorts } from "../src/meetings/adapters/wire";

const SECRET = "l".repeat(40);
const NOW = new Date("2026-03-02T06:00:00.000Z");
const NOW_SEC = Math.floor(NOW.getTime() / 1000);

function world(script: ((r: HttpRequest) => HttpResponse | Error)[] = []) {
  const egressDir = mkdtempSync(join(tmpdir(), "egress-"));
  const requests: HttpRequest[] = [];
  const http = { async send(r: HttpRequest) {
    requests.push(r);
    const next = script.shift();
    const res = next === undefined ? { status: 200, headers: {}, body: "{}" }
      : next(r);
    if (res instanceof Error) throw res;
    return res;
  } };
  const cfg = { url: "https://media.example.test", apiKey: "APIkey",
    apiSecret: SECRET, egressDir };
  return { media: livekitMedia(cfg, http, () => NOW), requests, egressDir,
    cfg };
}

const bearer = (r: HttpRequest) =>
  verifyHs256(r.headers.authorization!.slice(7), SECRET, NOW_SEC);

describe("LiveKit adapter", () => {
  it("livekit_create_room_request", async () => {
    const w = world();
    expect(await w.media.createRoom({ room: "m1_a_b", maxParticipants: 50,
      emptyTimeoutSeconds: 1800 })).toEqual({ status: "ok" });
    const r = w.requests[0]!;
    expect(r.method).toBe("POST");
    expect(r.url).toBe("https://media.example.test/twirp/" +
      "livekit.RoomService/CreateRoom");
    expect((bearer(r)?.video as { roomCreate?: boolean }).roomCreate)
      .toBe(true);
    expect(JSON.parse(r.body!)).toEqual({ name: "m1_a_b",
      max_participants: 50, empty_timeout: 1800 });
    expect(w.media.serverUrl).toBe("wss://media.example.test");
  });

  it("livekit_mint_token", () => {
    const w = world();
    const t = w.media.mintJoinToken({ room: "m1_a_b", identity: "u",
      displayName: "U", role: "participant", canPublish: true,
      canSubscribe: true, roomAdmin: false, ttlSeconds: 600 }, NOW);
    const c = verifyHs256(t, SECRET, NOW_SEC);
    expect((c?.video as { room: string }).room).toBe("m1_a_b");
    expect(c?.iss).toBe("APIkey");
  });

  it("livekit_http_errors", async () => {
    const w = world([() => ({ status: 503, headers: {}, body: "" }),
      () => ({ status: 400, headers: {}, body: "" }),
      () => new HttpFailure("TIMEOUT")]);
    const close = () => w.media.closeRoom("r");
    expect(await close()).toEqual({ status: "failed", retryable: true,
      code: "HTTP_503" });
    expect(await close()).toEqual({ status: "failed", retryable: false,
      code: "HTTP_400" });
    expect(await close()).toEqual({ status: "failed", retryable: true,
      code: "TIMEOUT" });
  });

  it("livekit_audio_only_egress", async () => {
    const w = world([() => ({ status: 200, headers: {},
      body: JSON.stringify({ egress_id: "EG_1" }) })]);
    const s = await w.media.startAudioRecording("m1_a_b");
    expect(s.status).toBe("ok");
    const body = JSON.parse(w.requests[0]!.body!);
    expect(body.audio_only).toBe(true);
    expect(Object.keys(body).sort()).toEqual(["audio_only", "file_outputs",
      "room_name"]);
    expect(body.file_outputs[0].file_type).toBe("OGG");
    expect(JSON.stringify(body)).not.toMatch(/video|layout|image/i);
    if (s.status === "ok") {
      expect(s.providerRecordingId).toMatch(/^EG_1:m1_a_b-\d+\.ogg$/);
    }
  });

  it("livekit_webhook_verify", () => {
    const w = world();
    const raw = JSON.stringify({ event: "participant_joined", id: "EV_1",
      createdAt: "1772430000", room: { name: "m1_a_b" },
      participant: { identity: "u1" } });
    const sha256 = createHash("sha256").update(raw).digest("base64");
    const auth = signHs256({ iss: "APIkey", sha256, nbf: NOW_SEC,
      exp: NOW_SEC + 300 }, SECRET);
    expect(w.media.verifyWebhook(raw, auth)).toBe(true);
    expect(w.media.verifyWebhook(raw.replace("u1", "u2"), auth)).toBe(false);
    expect(w.media.verifyWebhook(raw, undefined)).toBe(false);
    expect(w.media.parseWebhook(JSON.parse(raw))).toEqual({
      kind: "participant-joined", eventId: "EV_1", room: "m1_a_b",
      identity: "u1", at: new Date(1772430000_000).toISOString() });
    expect(w.media.parseWebhook({ event: "egress_ended", id: "EV_2",
      egressInfo: { egressId: "EG_1", roomName: "m1_a_b",
        fileResults: [{ filename: "/data/../m1_a_b-1.ogg" }] } }))
      .toMatchObject({ kind: "recording-ended",
        providerRecordingId: "EG_1:m1_a_b-1.ogg" });
    expect(w.media.parseWebhook({ event: "track_published", id: "E3" }))
      .toEqual({ kind: "other", eventId: "E3" });
  });

  it("livekit_fetch_and_delete", async () => {
    const w = world();
    writeFileSync(join(w.egressDir, "m1_a_b-7.ogg"), "OggS audio");
    const f = await w.media.fetchRecording("EG_1:m1_a_b-7.ogg");
    expect(f.status).toBe("ok");
    if (f.status === "ok") {
      expect(Buffer.from(f.bytes).toString()).toBe("OggS audio");
    }
    expect(await w.media.deleteRecording("EG_1:m1_a_b-7.ogg"))
      .toEqual({ status: "ok" });
    expect(readdirSync(w.egressDir)).toEqual([]);
    expect((await w.media.fetchRecording("EG_1:../../etc/passwd")).status)
      .toBe("failed");
  });

  it("wire_needs_ready_processor", () => {
    const cfg = { clearanceRef: null, whisper: null,
      livekit: { url: "https://media.example.test", apiKey: "k",
        apiSecret: SECRET, egressDir: "/tmp/x" } };
    const http = { send: async () => ({ status: 200, headers: {},
      body: "" }) };
    expect(() => buildMeetingPorts(cfg, { http, now: () => NOW }))
      .toThrow("livekit-self-hosted processor checklist is not done");
    const ready: ProcessorEntry[] = MEETING_PROCESSORS.map((p) =>
      p.id !== "livekit-self-hosted" ? p : { ...p,
        regionStatus: "confirmed", checklist: Object.fromEntries(
          CHECKLIST_KEYS.map((k) => [k, "done"])) as
          ProcessorEntry["checklist"] });
    const p = buildMeetingPorts(cfg, { http, now: () => NOW,
      register: ready });
    expect(p.media.id).toBe("livekit-self-hosted");
    expect(p.media.recordingSupported).toBe(true);
    expect(p.launch.open).toBe(false);
  });
});
