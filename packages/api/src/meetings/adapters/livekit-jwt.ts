import { createHmac, timingSafeEqual } from "node:crypto";
import type { MediaGrant } from "../ports";

/**
 * Pure HS256 JSON Web Tokens over node:crypto (Ruling 5: no new
 * dependency). Only HS256 is accepted; `exp` and `nbf` are checked
 * with ten seconds of clock skew.
 */
const SKEW = 10;
const HEADER = { alg: "HS256", typ: "JWT" };

const b64 = (s: string | Buffer) => Buffer.from(s).toString("base64url");
const mac = (data: string, secret: string) =>
  createHmac("sha256", secret).update(data).digest("base64url");

export function signHs256(claims: Record<string, unknown>, secret: string)
  : string {
  const head = `${b64(JSON.stringify(HEADER))}.${b64(JSON.stringify(
    claims))}`;
  return `${head}.${mac(head, secret)}`;
}

function json(part: string): Record<string, unknown> | null {
  try {
    const v = JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
    return v !== null && typeof v === "object" && !Array.isArray(v)
      ? v as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

function sameText(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function inTime(c: Record<string, unknown>, nowSec: number): boolean {
  if (typeof c.exp !== "number" || nowSec > c.exp + SKEW) return false;
  return typeof c.nbf !== "number" || nowSec + SKEW >= c.nbf;
}

/** The claims of a valid, current HS256 token signed with `secret`. */
export function verifyHs256(token: string, secret: string, nowSec: number)
  : Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [h, p, sig] = parts as [string, string, string];
  const head = json(h);
  if (head === null || head.alg !== "HS256") return null;
  if (!sameText(sig, mac(`${h}.${p}`, secret))) return null;
  const claims = json(p);
  return claims !== null && inTime(claims, nowSec) ? claims : null;
}

// UNVERIFIED: LiveKit access-token claim names (iss, sub, name, video).
export function joinClaims(g: MediaGrant, apiKey: string, nowSec: number)
  : Record<string, unknown> {
  return { iss: apiKey, sub: g.identity, name: g.displayName, nbf: nowSec,
    exp: nowSec + g.ttlSeconds,
    video: { room: g.room, roomJoin: true, canPublish: g.canPublish,
      canSubscribe: g.canSubscribe, canPublishData: true,
      roomAdmin: g.roomAdmin } };
}

/** A one-minute token for our own server-to-server calls. */
export function serverClaims(apiKey: string, nowSec: number,
  grants: { roomCreate?: boolean; roomAdmin?: boolean;
    roomRecord?: boolean; room?: string }): Record<string, unknown> {
  return { iss: apiKey, nbf: nowSec, exp: nowSec + 60, video: grants };
}
