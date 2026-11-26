import { createHash } from "node:crypto";
import type { MediaEvent } from "../ports";
import { verifyHs256 } from "./livekit-jwt";

/**
 * UNVERIFIED: LiveKit webhook signing and body shape. The
 * Authorization header is taken to be an HS256 token signed with the
 * API secret, issued by our API key, whose `sha256` claim is the
 * base64 SHA-256 of the raw body; the body is protobuf JSON with
 * camelCase names (`event`, `id`, `createdAt`, `room.name`,
 * `participant.identity`, `egressInfo.egressId`, `egressInfo.roomName`,
 * `egressInfo.fileResults[].filename`).
 */
export function verifyLivekitWebhook(rawBody: string,
  authorization: string | undefined, key: { apiKey: string;
    apiSecret: string }, nowSec: number): boolean {
  if (authorization === undefined || authorization === "") return false;
  const token = authorization.replace(/^Bearer\s+/i, "");
  const claims = verifyHs256(token, key.apiSecret, nowSec);
  if (claims === null || claims.iss !== key.apiKey) return false;
  const digest = createHash("sha256").update(rawBody).digest("base64");
  return claims.sha256 === digest;
}

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => v !== null && typeof v === "object" &&
  !Array.isArray(v) ? v as Obj : {};
const str = (v: unknown): string => typeof v === "string" ? v : "";

function at(v: unknown): string {
  const n = Number(v);
  return new Date(Number.isFinite(n) && n > 0 ? n * 1000 : 0).toISOString();
}

/** The file name only, never a path (a stored recording reference). */
export function fileBase(path: string): string {
  const b = path.split("/").pop() ?? "";
  return /^[A-Za-z0-9_.-]{1,200}$/.test(b) && !b.startsWith(".") ? b : "";
}

function egress(id: string, j: Obj): MediaEvent {
  const e = obj(j.egressInfo);
  const files = Array.isArray(e.fileResults) ? e.fileResults : [];
  const file = fileBase(str(obj(files[0]).filename));
  const egressId = str(e.egressId);
  if (egressId === "" || file === "") return { kind: "other", eventId: id };
  return { kind: "recording-ended", eventId: id, room: str(e.roomName),
    providerRecordingId: `${egressId}:${file}`, at: at(j.createdAt) };
}

export function parseLivekitWebhook(json: unknown): MediaEvent {
  const j = obj(json);
  const id = str(j.id);
  const room = str(obj(j.room).name);
  const identity = str(obj(j.participant).identity);
  switch (j.event) {
    case "participant_joined":
    case "participant_left":
      return { kind: j.event === "participant_joined" ? "participant-joined"
        : "participant-left", eventId: id, room, identity,
      at: at(j.createdAt) };
    case "room_finished":
      return { kind: "room-finished", eventId: id, room,
        at: at(j.createdAt) };
    case "egress_ended": return egress(id, j);
    default: return { kind: "other", eventId: id };
  }
}
