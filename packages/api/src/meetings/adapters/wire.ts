import {
  MEETING_PROCESSORS,
  processorReady,
  type ProcessorEntry,
} from "@payroll/contract";
import type { HttpClient } from "../../channels/ports";
import type { MeetingConfig } from "../../config-meetings";
import type { MeetingPorts } from "../ports";
import { livekitMedia } from "./livekit";
import { notConfiguredMeetingPorts } from "./not-configured";
import { whisperHttpTranscriber } from "./whisper-http";

/**
 * An adapter may be wired only when its register entry is done
 * (Ruling 24); otherwise start-up stops with a message naming it.
 */
export function requireReady(id: string,
  register: readonly ProcessorEntry[] = MEETING_PROCESSORS): void {
  const e = register.find((p) => p.id === id);
  if (e === undefined || !processorReady(e)) {
    throw new Error(`${id} processor checklist is not done`);
  }
}

export interface WireDeps {
  http: HttpClient;
  now: () => Date;
  /** The processor register (tests pass a ready copy). */
  register?: readonly ProcessorEntry[];
}

/**
 * The production meeting ports (main.ts and deploy/serve.ts only):
 * not configured, then each adapter whose group is set and whose
 * processor is ready. The launch gate opens only when the clearance
 * reference is set.
 */
export function buildMeetingPorts(cfg: MeetingConfig, d: WireDeps)
  : MeetingPorts {
  const p = notConfiguredMeetingPorts();
  if (cfg.clearanceRef !== null) {
    p.launch = { open: true, reference: cfg.clearanceRef };
  }
  if (cfg.livekit !== null) {
    requireReady("livekit-self-hosted", d.register);
    p.media = livekitMedia(cfg.livekit, d.http, d.now);
  }
  if (cfg.whisper !== null) {
    requireReady("whisper-self-hosted", d.register);
    p.transcriber = whisperHttpTranscriber(cfg.whisper, d.http);
  }
  return p;
}
