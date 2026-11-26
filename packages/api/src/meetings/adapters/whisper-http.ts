/**
 * The self-hosted Whisper-compatible transcriber (Ruling 20).
 * UNVERIFIED: the OpenAI-compatible server shape (POST
 * /v1/audio/transcriptions, multipart fields `file`,
 * `response_format=verbose_json`, `timestamp_granularities[]=segment`;
 * response `{ language, segments: [{ start, end, text }] }` in
 * seconds). Kept to this one file.
 */
import { HttpFailure, type HttpClient } from "../../channels/ports";
import type { Transcriber, TranscriptSegmentRaw } from "../ports";

const enc = new TextEncoder();

/** A multipart body (fields, then the audio file). */
export function multipart(boundary: string, fields: [string, string][],
  file: { name: string; type: string; bytes: Uint8Array }): Uint8Array {
  const parts: Uint8Array[] = [];
  for (const [k, v] of fields) {
    parts.push(enc.encode(`--${boundary}\r\nContent-Disposition: ` +
      `form-data; name="${k}"\r\n\r\n${v}\r\n`));
  }
  parts.push(enc.encode(`--${boundary}\r\nContent-Disposition: form-data; ` +
    `name="file"; filename="${file.name}"\r\nContent-Type: ${file.type}` +
    "\r\n\r\n"), file.bytes, enc.encode(`\r\n--${boundary}--\r\n`));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

type Lang = TranscriptSegmentRaw["language"];
const LANG: Record<string, Lang> = { ar: "ar", arabic: "ar", en: "en",
  english: "en" };

function segments(body: string): TranscriptSegmentRaw[] | null {
  let j: { language?: unknown; segments?: unknown };
  try {
    j = JSON.parse(body);
  } catch {
    return null;
  }
  if (!Array.isArray(j.segments)) return null;
  const language = LANG[String(j.language ?? "").toLowerCase()] ??
    "unknown";
  return (j.segments as { start?: unknown; end?: unknown;
    text?: unknown }[]).map((s) => ({
    startMs: Math.round(Number(s.start ?? 0) * 1000),
    endMs: Math.round(Number(s.end ?? 0) * 1000),
    speakerLabel: null, text: String(s.text ?? "").trim(), language }));
}

export function whisperHttpTranscriber(cfg: { url: string },
  http: HttpClient): Transcriber {
  return { id: "whisper-self-hosted", configured: true,
    async transcribe(a) {
      const boundary = "payroll-asr-boundary";
      // No `language` field: forcing one language would hurt mixed
      // Arabic and English speech; the hints stay for other adapters.
      const body = multipart(boundary, [
        ["response_format", "verbose_json"],
        ["timestamp_granularities[]", "segment"]],
      { name: "audio.ogg", type: a.contentType, bytes: a.bytes });
      try {
        const r = await http.send({ method: "POST",
          url: `${cfg.url}/v1/audio/transcriptions`, timeoutMs: 600_000,
          maxResponseBytes: 8 * 1024 * 1024,
          headers: { "content-type":
            `multipart/form-data; boundary=${boundary}` },
          bodyBytes: body });
        if (r.status < 200 || r.status > 299) {
          return { status: "failed", retryable: r.status >= 500,
            code: `HTTP_${r.status}` };
        }
        const s = segments(r.body);
        return s === null ? { status: "failed", retryable: false,
          code: "BAD_RESPONSE" } : { status: "ok", segments: s };
      } catch (e) {
        if (e instanceof HttpFailure) {
          return { status: "failed", retryable: true, code: e.code };
        }
        throw e;
      }
    } };
}
