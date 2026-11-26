import { createHmac } from "node:crypto";
import type {
  LanguageModel,
  MediaEvent,
  MediaGrant,
  MediaOutcome,
  MediaProvider,
  MeetingPorts,
  Transcriber,
  TranscriptSegmentRaw,
} from "../../src/meetings/ports";
import {
  notConfiguredLanguage,
  notConfiguredMedia,
  notConfiguredTranscriber,
} from "../../src/meetings/adapters/not-configured";

const SECRET = "fake-media-webhook-secret-0123456789";
const sign = (s: string) => createHmac("sha256", SECRET).update(s)
  .digest("hex");

type Method = Exclude<keyof MediaProvider, "id" | "configured" |
  "recordingSupported" | "serverUrl">;

export interface FakeMedia extends MediaProvider {
  calls: { method: string; args: unknown[] }[];
  rooms: Set<string>;
  /** Audio held at the provider, by provider recording id. */
  recordings: Map<string, Uint8Array>;
  failNext(method: Method, outcome: MediaOutcome): void;
  /** A signed webhook delivery for `e`. */
  event(e: MediaEvent): { rawBody: string; authorization: string };
  decodeToken(t: string): MediaGrant;
  methods(): string[];
}

/** The plain audio the fake provider records (test oracle). */
export const fakeAudio = (n: number) =>
  new TextEncoder().encode(`OggS fake audio ${n}`);

function fakeMedia(recording: boolean): FakeMedia {
  const fails = new Map<string, MediaOutcome[]>();
  let n = 0;
  const m = {} as FakeMedia;
  const log = (method: string, args: unknown[]) => {
    m.calls.push({ method, args });
    const f = fails.get(method)?.shift();
    return f;
  };
  Object.assign(m, {
    id: "fake-media", configured: true, recordingSupported: recording,
    serverUrl: "wss://media.example.test",
    calls: [], rooms: new Set<string>(), recordings: new Map(),
    failNext(method: string, o: MediaOutcome) {
      fails.set(method, [...(fails.get(method) ?? []), o]);
    },
    methods: () => m.calls.map((c) => c.method),
    async createRoom(r: { room: string }) {
      const f = log("createRoom", [r]);
      if (f) return f;
      m.rooms.add(r.room);
      return { status: "ok" };
    },
    mintJoinToken(g: MediaGrant) {
      m.calls.push({ method: "mintJoinToken", args: [g] });
      const body = Buffer.from(JSON.stringify(g)).toString("base64url");
      return `${body}.${sign(body)}`;
    },
    decodeToken(t: string) {
      const [body, mac] = t.split(".");
      if (mac !== sign(body!)) throw new Error("bad fake token");
      return JSON.parse(Buffer.from(body!, "base64url").toString());
    },
    async startAudioRecording(room: string) {
      const f = log("startAudioRecording", [room]);
      if (f) return f.status === "ok" ? { status: "failed",
        retryable: false, code: "X" } : f;
      n += 1;
      const id = `rec-${n}`;
      m.recordings.set(id, fakeAudio(n));
      return { status: "ok", providerRecordingId: id };
    },
    async fetchRecording(id: string) {
      const f = log("fetchRecording", [id]);
      if (f) return f.status === "ok" ? { status: "failed",
        retryable: true, code: "X" } : f;
      const bytes = m.recordings.get(id);
      if (bytes === undefined) {
        return { status: "failed", retryable: false, code: "GONE" };
      }
      return { status: "ok", bytes, contentType: "audio/ogg" };
    },
    async deleteRecording(id: string) {
      const f = log("deleteRecording", [id]);
      if (f) return f;
      m.recordings.delete(id);
      return { status: "ok" };
    },
    verifyWebhook: (raw: string, auth: string | undefined) =>
      auth !== undefined && auth === sign(raw),
    parseWebhook: (json: unknown) => json as MediaEvent,
    event: (e: MediaEvent) => {
      const rawBody = JSON.stringify(e);
      return { rawBody, authorization: sign(rawBody) };
    },
  });
  for (const method of ["removeParticipant", "muteParticipant",
    "closeRoom", "broadcast", "stopRecording"] as const) {
    (m as unknown as Record<string, unknown>)[method] =
      async (...args: unknown[]) => log(method, args) ?? { status: "ok" };
  }
  return m;
}

export interface FakeTranscriber extends Transcriber {
  calls: { contentType: string; languageHints: string[];
    bytes: Uint8Array }[];
  script(r: TranscriptSegmentRaw[] | { status: "failed";
    retryable: boolean; code: string }): void;
}

function fakeTranscriber(): FakeTranscriber {
  const queue: Parameters<FakeTranscriber["script"]>[0][] = [];
  const t: FakeTranscriber = { id: "fake-asr", configured: true, calls: [],
    script: (r) => void queue.push(r),
    async transcribe(a) {
      t.calls.push({ ...a });
      const next = queue.shift() ?? [];
      return Array.isArray(next) ? { status: "ok", segments: next } : next;
    } };
  return t;
}

export interface FakeLanguageModel extends LanguageModel {
  /** Every system and user prompt sent, joined by a newline. */
  prompts: string[];
  script(text: string | { status: "failed"; retryable: boolean;
    code: string }): void;
}

function fakeLanguage(): FakeLanguageModel {
  const queue: Parameters<FakeLanguageModel["script"]>[0][] = [];
  const l: FakeLanguageModel = { id: "fake-lm", configured: true,
    prompts: [], script: (r) => void queue.push(r),
    async complete(r) {
      l.prompts.push(`${r.system}\n${r.user}`);
      const next = queue.shift() ?? '{"points":[],"actions":[]}';
      return typeof next === "string"
        ? { status: "ok", text: next, model: "fake-lm-1" } : next;
    } };
  return l;
}

export interface FakeMeetings {
  ports: MeetingPorts;
  media: FakeMedia;
  transcriber: FakeTranscriber;
  language: FakeLanguageModel;
}

export interface FakeMeetingOpts {
  launchOpen?: boolean;
  media?: boolean;
  recording?: boolean;
  transcriber?: boolean;
  language?: boolean;
}

/** Every meeting port as a fake; all on unless `opts` says. */
export function fakeMeetings(opts: FakeMeetingOpts = {}): FakeMeetings {
  const media = fakeMedia(opts.recording ?? true);
  const transcriber = fakeTranscriber();
  const language = fakeLanguage();
  const ports: MeetingPorts = {
    media: opts.media === false ? notConfiguredMedia() : media,
    transcriber: opts.transcriber === false ? notConfiguredTranscriber()
      : transcriber,
    language: opts.language === false ? notConfiguredLanguage() : language,
    launch: opts.launchOpen === false ? { open: false, reference: null }
      : { open: true, reference: "TEST-CLEARANCE-REF" },
  };
  return { ports, media, transcriber, language };
}
