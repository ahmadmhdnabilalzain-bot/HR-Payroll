import { randomHex } from "../../lib/secrets";

/**
 * Signing for the demo webhooks. The header is the server's own form:
 * `v1=<hex HMAC-SHA256 of id.timestamp.body>`, with the id, timestamp
 * and body sent as x-webhook-id, x-webhook-timestamp and
 * x-webhook-signature.
 *
 * The signing secret is random (32 bytes from the CSPRNG), made once when
 * the endpoint is created and shown once in the add panel. The store keeps
 * only its SHA-256 digest and its last four characters. Nothing can
 * re-derive it, so a signature is checked only with a secret the user
 * pastes in.
 */

/** A receiver rejects a timestamp older than this many seconds. */
export const MAX_AGE_SECONDS = 300;

export const SECRET_PREFIX = "whsec_demo_";

/** A new signing secret: 32 random bytes, hex encoded. Shown once. */
export function newWebhookSecret(): string {
  return `${SECRET_PREFIX}${randomHex(32)}`;
}

/** The masked form shown everywhere after the once-only panel. */
export function maskSecret(secret: string): string {
  return `whsec_…${secret.slice(-4)}`;
}

/**
 * Seconds since the epoch for a demo time such as "2026-10-27T09:50"
 * (an offset, if present, is ignored: the demo runs in one zone). Pure
 * arithmetic, so no clock is read.
 */
export function epochOf(at: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/
    .exec(at);
  if (m === null) return 0;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const adj = mo <= 2 ? 1 : 0;
  const era = Math.floor((y - adj) / 400);
  const yoe = (y - adj) - era * 400;
  const doy = Math.floor((153 * (mo + (mo > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  const days = era * 146097 + doe - 719468;
  return days * 86400 + Number(m[4]) * 3600 + Number(m[5]) * 60 +
    Number(m[6] ?? 0);
}

export interface Wire {
  headers: { name: string; value: string }[];
  body: string;
}

/** The body is thin: ids and a type, no names and no amounts. */
export function thinBody(p: { eventId: string; type: string; at: string;
  entityType: string; entityId: string;
  outcome?: string | undefined }): string {
  const data: Record<string, string> = { entityType: p.entityType,
    entityId: p.entityId };
  if (p.outcome !== undefined) data.outcome = p.outcome;
  return JSON.stringify({ id: p.eventId, type: p.type, createdAt: p.at,
    companyId: "cmp-demo", data });
}

/** Bytes an HMAC is taken over, in the server's order. */
export function signedText(id: string, ts: string, body: string): string {
  return `${id}.${ts}.${body}`;
}

export async function hmacHex(secret: string, text: string)
  : Promise<string | null> {
  const subtle = globalThis.crypto?.subtle;
  if (subtle === undefined) return null;
  const enc = new TextEncoder();
  const key = await subtle.importKey("raw", enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await subtle.sign("HMAC", key, enc.encode(text));
  return [...new Uint8Array(mac)].map((b) => b.toString(16)
    .padStart(2, "0")).join("");
}

/** The x-webhook-signature value for a body, or null without crypto. */
export async function signatureFor(secret: string, id: string, ts: string,
  body: string): Promise<string | null> {
  const hex = await hmacHex(secret, signedText(id, ts, body));
  return hex === null ? null : `v1=${hex}`;
}

/**
 * True when the header's v1 value is the signature of the body under
 * the secret. Null when this browser cannot run HMAC (no crypto.subtle
 * outside a secure page).
 */
export async function signatureMatches(secret: string, id: string,
  ts: string, body: string, header: string): Promise<boolean | null> {
  const want = await signatureFor(secret, id, ts, body);
  if (want === null) return null;
  return want === header;
}
