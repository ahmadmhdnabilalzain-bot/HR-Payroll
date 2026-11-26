import { describe, expect, it } from "vitest";
import type { HttpRequest, HttpResponse } from "../src/channels/ports";
import { whisperHttpTranscriber } from "../src/meetings/adapters/whisper-http";

function world(res: HttpResponse) {
  const requests: HttpRequest[] = [];
  const t = whisperHttpTranscriber({ url: "https://asr.example.test" },
    { send: async (r) => {
      requests.push(r);
      return res;
    } });
  return { t, requests };
}

const AUDIO = { bytes: new TextEncoder().encode("OggS"),
  contentType: "audio/ogg", languageHints: ["ar-AE", "en"] };

describe("Whisper-compatible transcriber", () => {
  it("posts multipart verbose_json and maps seconds to ms", async () => {
    const w = world({ status: 200, headers: {}, body: JSON.stringify({
      language: "arabic", segments: [{ start: 1.5, end: 3, text: " hi " }] })
    });
    const r = await w.t.transcribe(AUDIO);
    const q = w.requests[0]!;
    expect(q.method).toBe("POST");
    expect(q.url).toBe("https://asr.example.test/v1/audio/transcriptions");
    expect(q.headers["content-type"]).toMatch(/^multipart\/form-data/);
    const body = Buffer.from(q.bodyBytes!).toString();
    expect(body).toContain("verbose_json");
    expect(body).toContain("timestamp_granularities[]");
    expect(body).toContain("OggS");
    expect(r).toEqual({ status: "ok", segments: [{ startMs: 1500,
      endMs: 3000, speakerLabel: null, text: "hi", language: "ar" }] });
  });
  it("500 is failed and retryable; junk is not retryable", async () => {
    expect(await world({ status: 500, headers: {}, body: "" }).t
      .transcribe(AUDIO)).toEqual({ status: "failed", retryable: true,
      code: "HTTP_500" });
    expect(await world({ status: 200, headers: {}, body: "nope" }).t
      .transcribe(AUDIO)).toMatchObject({ status: "failed",
      retryable: false });
  });
});
