/**
 * The first real media adapter (Ruling 6): an open-source LiveKit
 * server and egress service run by us in a UAE cloud region. Every
 * provider fact here is UNVERIFIED and kept in this file and its two
 * helpers. Alternatives, each a future single adapter file behind
 * MediaProvider: Jitsi (self-hostable; JWT rooms; recording through
 * Jibri), Twilio Video and Daily (hosted; region and processor terms
 * to check; not self-hostable).
 */
import { MEDIA_HOSTING_NOTE } from "@payroll/contract";
import { readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { HttpFailure, type HttpClient } from "../../channels/ports";
import type {
  MediaOutcome,
  MediaProvider,
  RecordingFetch,
  RecordingStart,
} from "../ports";
import { joinClaims, serverClaims, signHs256 } from "./livekit-jwt";
import {
  fileBase,
  parseLivekitWebhook,
  verifyLivekitWebhook,
} from "./livekit-webhook";

export const LIVEKIT_HOSTING_NOTE = MEDIA_HOSTING_NOTE;

export interface LivekitConfig {
  url: string;
  apiKey: string;
  apiSecret: string;
  egressDir: string;
}

type Grants = Parameters<typeof serverClaims>[2];
type Call = { ok: true; json: Record<string, unknown> } |
  { ok: false; outcome: Extract<MediaOutcome, { status: "failed" }> };

const failed = (retryable: boolean, code: string) =>
  ({ status: "failed", retryable, code }) as const;

function parse(body: string): Record<string, unknown> {
  try {
    const v = JSON.parse(body === "" ? "{}" : body);
    return v !== null && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

const AUDIO = /^[A-Za-z0-9_-]{1,100}:([A-Za-z0-9_.-]{1,200})$/;

export function livekitMedia(cfg: LivekitConfig, http: HttpClient,
  now: () => Date): MediaProvider {
  const sec = () => Math.floor(now().getTime() / 1000);
  // UNVERIFIED: Twirp paths, JSON field names and bodies.
  async function twirp(service: string, method: string,
    body: Record<string, unknown>, grants: Grants): Promise<Call> {
    const token = signHs256(serverClaims(cfg.apiKey, sec(), grants),
      cfg.apiSecret);
    try {
      const r = await http.send({ method: "POST",
        url: `${cfg.url}/twirp/livekit.${service}/${method}`,
        headers: { authorization: `Bearer ${token}`,
          "content-type": "application/json" },
        body: JSON.stringify(body), timeoutMs: 10_000 });
      if (r.status < 200 || r.status > 299) {
        return { ok: false, outcome: failed(r.status >= 500,
          `HTTP_${r.status}`) };
      }
      return { ok: true, json: parse(r.body) };
    } catch (e) {
      if (e instanceof HttpFailure) {
        return { ok: false, outcome: failed(true, e.code) };
      }
      throw e;
    }
  }
  const room = (method: string, body: Record<string, unknown>,
    grants: Grants) => twirp("RoomService", method, body, grants)
    .then((c): MediaOutcome => c.ok ? { status: "ok" } : c.outcome);
  const admin = (r: string): Grants => ({ roomAdmin: true, room: r });

  async function mute(r: string, identity: string): Promise<MediaOutcome> {
    const p = await twirp("RoomService", "GetParticipant",
      { room: r, identity }, admin(r));
    if (!p.ok) return p.outcome;
    const tracks = Array.isArray(p.json.tracks) ? p.json.tracks : [];
    for (const t of tracks as { sid?: string; type?: string }[]) {
      if (t.type !== "AUDIO" || typeof t.sid !== "string") continue;
      const o = await room("MutePublishedTrack", { room: r, identity,
        track_sid: t.sid, muted: true }, admin(r));
      if (o.status !== "ok") return o;
    }
    return { status: "ok" };
  }

  async function startAudio(r: string): Promise<RecordingStart> {
    const file = `${r}-${now().getTime()}.ogg`;
    const c = await twirp("Egress", "StartRoomCompositeEgress", {
      room_name: r, audio_only: true,
      file_outputs: [{ file_type: "OGG",
        filepath: `${cfg.egressDir}/${file}` }] },
    { roomRecord: true, room: r });
    if (!c.ok) return c.outcome;
    const id = typeof c.json.egress_id === "string" ? c.json.egress_id : "";
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) {
      return failed(false, "EGRESS_ID_MISSING");
    }
    // The id carries the file name: collection needs no adapter state.
    return { status: "ok", providerRecordingId: `${id}:${file}` };
  }

  /** The stored file under egressDir, or null for a bad reference. */
  const pathOf = (ref: string): string | null => {
    const m = AUDIO.exec(ref);
    const base = m === null ? "" : fileBase(m[1]!);
    return base === "" ? null : join(cfg.egressDir, base);
  };

  async function fetchAudio(ref: string): Promise<RecordingFetch> {
    const path = pathOf(ref);
    if (path === null) return failed(false, "BAD_REFERENCE");
    try {
      return { status: "ok", bytes: new Uint8Array(await readFile(path)),
        contentType: "audio/ogg" };
    } catch {
      return failed(true, "FILE_NOT_READY");
    }
  }

  async function deleteAudio(ref: string): Promise<MediaOutcome> {
    const path = pathOf(ref);
    if (path === null) return failed(false, "BAD_REFERENCE");
    await rm(path, { force: true });
    return { status: "ok" };
  }

  return {
    id: "livekit-self-hosted", configured: true, recordingSupported: true,
    serverUrl: cfg.url.replace(/^https:/, "wss:"),
    createRoom: (r) => room("CreateRoom", { name: r.room,
      max_participants: r.maxParticipants,
      empty_timeout: r.emptyTimeoutSeconds }, { roomCreate: true }),
    mintJoinToken: (g, at) => signHs256(joinClaims(g, cfg.apiKey,
      Math.floor(at.getTime() / 1000)), cfg.apiSecret),
    removeParticipant: (r, identity) => room("RemoveParticipant",
      { room: r, identity }, admin(r)),
    muteParticipant: mute,
    closeRoom: (r) => room("DeleteRoom", { room: r }, { roomCreate: true }),
    broadcast: (r, data) => room("SendData", { room: r,
      data: Buffer.from(JSON.stringify(data)).toString("base64"),
      kind: "RELIABLE" }, admin(r)),
    startAudioRecording: startAudio,
    stopRecording: (ref) => twirp("Egress", "StopEgress",
      { egress_id: ref.split(":")[0] }, { roomRecord: true })
      .then((c): MediaOutcome => c.ok ? { status: "ok" } : c.outcome),
    fetchRecording: fetchAudio,
    deleteRecording: deleteAudio,
    verifyWebhook: (raw, auth) => verifyLivekitWebhook(raw, auth, cfg,
      sec()),
    parseWebhook: parseLivekitWebhook,
  };
}
