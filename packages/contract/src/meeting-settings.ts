import { z } from "zod";
import {
  MEETINGS_LAUNCH_CHECKLIST,
  ProcessorEntry,
} from "./meeting-processors";

/** Company switches for meetings (Plan 14 Task 1). */
export const MeetingSettingsBody = z.object({
  meetingsEnabled: z.boolean(),
  recordingAllowed: z.boolean(),
  transcriptionAllowed: z.boolean(),
  summariesAllowed: z.boolean(),
  /** No default: PDPL sets no period (Art 5(7)); the owner chooses. */
  retentionDays: z.number().int().min(1).max(3650).nullable(),
  lobbyByDefault: z.boolean(),
});
export type MeetingSettingsBody = z.infer<typeof MeetingSettingsBody>;

/** Everything off and no retention until the owner chooses one. */
export const MEETING_DEFAULTS: MeetingSettingsBody = {
  meetingsEnabled: false,
  recordingAllowed: false,
  transcriptionAllowed: false,
  summariesAllowed: false,
  retentionDays: null,
  lobbyByDefault: true,
};

export const MEETING_SETTINGS_NOTE = "Product defaults, not law. PDPL " +
  "sets no retention period: choose one before recording or " +
  "transcripts can be switched on.";

/**
 * The launch gate (Ruling 1). Closed until the owner records the
 * written telecom clearance reference; nothing here takes a position
 * on the telecom rules.
 */
export const MEETINGS_BLOCKED_NOTE = "Meetings are switched off for " +
  "every company until the UAE telecom regulator's (TDRA) rules on " +
  "in-app voice and video are checked. This is a launch blocker, not a " +
  "setting.";

/** Open: says only that a reference was recorded, nothing more. */
export const MEETINGS_GATE_RECORDED_NOTE = "A telecom clearance " +
  "reference is recorded for this installation. The owner may switch " +
  "meetings on in settings.";

export const LaunchState = z.object({
  open: z.boolean(),
  note: z.string(),
});
export type LaunchState = z.infer<typeof LaunchState>;

const ProviderState = z.enum(["configured", "not-configured"]);

export const MeetingProviders = z.object({
  media: ProviderState,
  recording: ProviderState,
  transcription: ProviderState,
  language: ProviderState,
});
export type MeetingProviders = z.infer<typeof MeetingProviders>;

export const MeetingSettings = MeetingSettingsBody.extend({
  version: z.number().int().min(0),
  launch: LaunchState,
  providers: MeetingProviders,
  note: z.literal(MEETING_SETTINGS_NOTE),
});
export type MeetingSettings = z.infer<typeof MeetingSettings>;

export const MeetingSettingsUpdate = MeetingSettingsBody.extend({
  expectedVersion: z.number().int().min(0),
});
export type MeetingSettingsUpdate = z.infer<typeof MeetingSettingsUpdate>;

const ChecklistItem = z.object({ key: z.string(), text: z.string() });

export const MeetingCompliance = z.object({
  launch: LaunchState,
  processors: z.array(ProcessorEntry),
  configured: z.object({
    media: z.string().nullable(),
    transcription: z.string().nullable(),
    language: z.string().nullable(),
  }),
  checklist: z.array(ChecklistItem)
    .length(MEETINGS_LAUNCH_CHECKLIST.length),
  /** Task 9: how the media server is meant to be hosted. */
  hostingNote: z.string(),
});
export type MeetingCompliance = z.infer<typeof MeetingCompliance>;
