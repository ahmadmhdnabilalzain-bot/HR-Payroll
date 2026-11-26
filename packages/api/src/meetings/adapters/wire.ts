import {
  MEETING_PROCESSORS,
  processorReady,
  type ProcessorEntry,
} from "@payroll/contract";
import type { HttpClient } from "../../channels/ports";
import type { MeetingConfig } from "../../config-meetings";
import type { MeetingPorts } from "../ports";
import { notConfiguredMeetingPorts } from "./not-configured";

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

/** Builds from not-configured, swapping in what is set and ready. */
export interface WireDeps {
  http: HttpClient;
  now: () => Date;
  register?: readonly ProcessorEntry[];
}

/**
 * The production meeting ports (main.ts and deploy/serve.ts only).
 * The launch gate opens only when the clearance reference is set.
 */
export function buildMeetingPorts(cfg: MeetingConfig, d: WireDeps)
  : MeetingPorts {
  const p = notConfiguredMeetingPorts();
  if (cfg.clearanceRef !== null) {
    p.launch = { open: true, reference: cfg.clearanceRef };
  }
  if (cfg.livekit !== null) {
    requireReady("livekit-self-hosted", d.register);
  }
  if (cfg.whisper !== null) {
    requireReady("whisper-self-hosted", d.register);
  }
  return p;
}
