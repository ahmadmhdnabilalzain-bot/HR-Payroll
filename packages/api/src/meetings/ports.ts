/**
 * Plan 14 ports (types only). Media (the meeting server), speech to
 * text and the language model are outside services; tests use fakes
 * and production starts "not configured" (Rulings 6, 20). Our API
 * never carries audio or video (Ruling 7).
 */
export type MeetingRole = "host" | "cohost" | "participant";

/** What one join token allows. */
export interface MediaGrant {
  room: string;
  identity: string;
  displayName: string;
  role: MeetingRole;
  canPublish: boolean;
  canSubscribe: boolean;
  roomAdmin: boolean;
  ttlSeconds: number;
}

export type MediaEvent =
  | { kind: "participant-joined" | "participant-left"; eventId: string;
    room: string; identity: string; at: string }
  | { kind: "recording-ended"; eventId: string; room: string;
    providerRecordingId: string; at: string }
  | { kind: "room-finished"; eventId: string; room: string; at: string }
  | { kind: "other"; eventId: string };

export type MediaOutcome =
  | { status: "ok" }
  | { status: "failed"; retryable: boolean; code: string }
  | { status: "not-configured" };

export type RecordingStart = { status: "ok"; providerRecordingId: string }
  | Exclude<MediaOutcome, { status: "ok" }>;

export type RecordingFetch = { status: "ok"; bytes: Uint8Array;
  contentType: "audio/ogg" | "audio/mp4" }
  | Exclude<MediaOutcome, { status: "ok" }>;

export interface MediaProvider {
  readonly id: string;
  readonly configured: boolean;
  readonly recordingSupported: boolean;
  /** Where clients connect (wss://...); empty when not configured. */
  readonly serverUrl: string;
  createRoom(r: { room: string; maxParticipants: number;
    emptyTimeoutSeconds: number }): Promise<MediaOutcome>;
  mintJoinToken(g: MediaGrant, now: Date): string;
  removeParticipant(room: string, identity: string): Promise<MediaOutcome>;
  muteParticipant(room: string, identity: string): Promise<MediaOutcome>;
  closeRoom(room: string): Promise<MediaOutcome>;
  broadcast(room: string, data: { type: "recording-state";
    active: boolean }): Promise<MediaOutcome>;
  /** Audio only: video, images and screens are never recorded. */
  startAudioRecording(room: string): Promise<RecordingStart>;
  stopRecording(providerRecordingId: string): Promise<MediaOutcome>;
  fetchRecording(providerRecordingId: string): Promise<RecordingFetch>;
  deleteRecording(providerRecordingId: string): Promise<MediaOutcome>;
  verifyWebhook(rawBody: string, authorization: string | undefined)
    : boolean;
  parseWebhook(json: unknown): MediaEvent;
}

export interface TranscriptSegmentRaw {
  startMs: number;
  endMs: number;
  speakerLabel: string | null;
  text: string;
  language: "ar" | "en" | "mixed" | "unknown";
}

export type Failed = { status: "failed"; retryable: boolean; code: string };
export type NotConfigured = { status: "not-configured" };

export interface Transcriber {
  readonly id: string;
  readonly configured: boolean;
  transcribe(a: { bytes: Uint8Array; contentType: string;
    languageHints: string[] }): Promise<{ status: "ok";
    segments: TranscriptSegmentRaw[] } | Failed | NotConfigured>;
}

export interface LanguageModel {
  readonly id: string;
  readonly configured: boolean;
  complete(r: { system: string; user: string;
    jsonSchema: Record<string, unknown>; maxOutputTokens: number })
    : Promise<{ status: "ok"; text: string; model: string } | Failed |
      NotConfigured>;
}

/** Ruling 1: closed unless a written clearance reference is set. */
export interface LaunchGate {
  open: boolean;
  reference: string | null;
}

export interface MeetingPorts {
  media: MediaProvider;
  transcriber: Transcriber;
  language: LanguageModel;
  launch: LaunchGate;
}
