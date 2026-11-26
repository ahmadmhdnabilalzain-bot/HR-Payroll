import { ApiError } from "../../http/errors";
import type {
  LanguageModel,
  MediaProvider,
  MeetingPorts,
  Transcriber,
} from "../ports";

const NC = { status: "not-configured" } as const;
const nc = async () => NC;

/** Every media call answers "not configured"; tokens refuse. */
export function notConfiguredMedia(): MediaProvider {
  return {
    id: "not-configured", configured: false, recordingSupported: false,
    serverUrl: "",
    createRoom: nc, removeParticipant: nc, muteParticipant: nc,
    closeRoom: nc, broadcast: nc, startAudioRecording: nc,
    stopRecording: nc, fetchRecording: nc, deleteRecording: nc,
    mintJoinToken() {
      throw new ApiError("MEETING_PROVIDER_NOT_CONFIGURED", undefined,
        { provider: "media" });
    },
    verifyWebhook: () => false,
    parseWebhook() {
      throw new ApiError("MEDIA_WEBHOOK_INVALID");
    },
  };
}

export const notConfiguredTranscriber = (): Transcriber => ({
  id: "not-configured", configured: false, transcribe: nc });

export const notConfiguredLanguage = (): LanguageModel => ({
  id: "not-configured", configured: false, complete: nc });

/** The default: no provider, launch gate closed (Ruling 1). */
export function notConfiguredMeetingPorts(): MeetingPorts {
  return { media: notConfiguredMedia(),
    transcriber: notConfiguredTranscriber(),
    language: notConfiguredLanguage(),
    launch: { open: false, reference: null } };
}
