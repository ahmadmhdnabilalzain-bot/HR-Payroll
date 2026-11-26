import {
  MEDIA_HOSTING_NOTE,
  MEETING_PROCESSORS,
  MEETINGS_LAUNCH_CHECKLIST,
} from "./meeting-processors";
import {
  MEETING_DEFAULTS,
  MEETING_SETTINGS_NOTE,
  MEETINGS_BLOCKED_NOTE,
  type MeetingCompliance,
  type MeetingProviders,
  type MeetingSettings,
} from "./meeting-settings";
import type { Meeting, MeetingListItem } from "./meetings";
import type { RoomState } from "./meeting-room";
import {
  CONSENT_NOTICE,
  RECORDING_BANNER,
  type MyConsent,
} from "./meeting-consent";
import type { Recording } from "./meeting-recording";
import {
  TRANSCRIPT_NOTE,
  type Transcript,
  type TranscriptSegment,
} from "./meeting-transcript";
import {
  SUMMARY_NOTE,
  type ActionItem,
  type Evidence,
  type MeetingSummary,
} from "./meeting-summary";

const ID = "00000000-0000-4000-8000-000000000e01";
const HOST = "00000000-0000-4000-8000-000000000e02";
const GUEST = "00000000-0000-4000-8000-000000000e03";
const AT = "2026-03-02T06:00:00.000Z";

const meeting: Meeting = { id: ID, title: "Weekly planning",
  startsAt: AT, endsAt: "2026-03-02T06:30:00.000Z", durationMinutes: 30,
  status: "scheduled", organiserUserId: HOST, recordingMode: "off",
  lobby: true, locked: false, sequence: 0, myRole: "host",
  createdAt: "2026-03-01T08:00:00.000Z", endedAt: null,
  participants: [
    { userId: HOST, displayName: "Sara", role: "host", status: "admitted" },
    { userId: GUEST, displayName: "Omar", role: "participant",
      status: "invited" }] };
const { participants: _p, ...row } = meeting;
const listItem: MeetingListItem = { ...row, participantCount: 2 };

const roomState: RoomState = { meetingId: ID, status: "live",
  locked: false, recording: { active: false, startedAt: null },
  banner: null, me: { role: "host", status: "admitted" },
  participants: meeting.participants,
  lobby: [{ userId: GUEST, displayName: "Omar", since: AT }] };

const consent: MyConsent = { meetingId: ID,
  noticeVersion: CONSENT_NOTICE.version,
  purposes: { record: true, transcribe: true, summarise: false },
  updatedAt: AT, notice: CONSENT_NOTICE, retentionDays: 30 };

const recording: Recording = { id: "00000000-0000-4000-8000-000000000e04",
  meetingId: ID, status: "stored", startedAt: AT,
  stoppedAt: "2026-03-02T06:25:00.000Z", stopReason: "host",
  participantCount: 2, durationSeconds: 1500, bytes: 240000 };

const segment: TranscriptSegment = { index: 0, startMs: 1000,
  endMs: 4000, speaker: { label: "Speaker ?", userId: null },
  text: "We will send the plan on Thursday.", language: "en" };
const transcript: Transcript = { id: "00000000-0000-4000-8000-000000000e05",
  meetingId: ID, recordingId: recording.id, status: "done",
  provider: "whisper-self-hosted", segments: [segment],
  accuracyNote: TRANSCRIPT_NOTE, completedAt: AT };

const evidence: Evidence = { quote: "send the plan on Thursday",
  segmentFrom: 0, segmentTo: 0, startMs: 1000, endMs: 4000,
  segmentText: segment.text, speakerLabels: ["Speaker ?"] };
const item: ActionItem = { id: "00000000-0000-4000-8000-000000000e06",
  status: "proposed", text: "Send the plan", evidence,
  suggestedAssignee: null, suggestedDue: "Thursday", assigneeUserId: null,
  dueDate: null, taskId: null, decidedBy: null, decidedAt: null,
  edited: false };
const summary: MeetingSummary = {
  id: "00000000-0000-4000-8000-000000000e07", meetingId: ID,
  status: "done", points: [{ id: "00000000-0000-4000-8000-000000000e08",
    text: "The plan goes out on Thursday", evidence }], items: [item],
  rejectedCount: 0, flags: [], note: SUMMARY_NOTE, model: "example-model" };

const providers: MeetingProviders = { media: "not-configured",
  recording: "not-configured", transcription: "not-configured",
  language: "not-configured" };
const launch = { open: false, note: MEETINGS_BLOCKED_NOTE };

const settings: MeetingSettings = { ...MEETING_DEFAULTS, version: 0,
  launch, providers, note: MEETING_SETTINGS_NOTE };

const compliance: MeetingCompliance = { launch,
  processors: [...MEETING_PROCESSORS],
  configured: { media: null, transcription: null, language: null },
  checklist: [...MEETINGS_LAUNCH_CHECKLIST],
  hostingNote: MEDIA_HOSTING_NOTE };

/** One valid example per Plan 14 schema, keyed by schema name. */
export const MEETING_EXAMPLES: Readonly<Record<string, unknown>> = {
  MeetingSettingsBody: MEETING_DEFAULTS,
  MeetingSettings: settings,
  MeetingSettingsUpdate: { ...MEETING_DEFAULTS, expectedVersion: 0 },
  MeetingCompliance: compliance,
  LaunchState: launch,
  MeetingProviders: providers,
  ProcessorEntry: MEETING_PROCESSORS[0],
  MeetingCreate: { title: "Weekly planning", startsAt: AT,
    durationMinutes: 30, participantUserIds: [GUEST] },
  MeetingUpdate: { durationMinutes: 45 },
  MeetingParticipant: meeting.participants[0],
  Meeting: meeting,
  MeetingListItem: listItem,
  MeetingList: { items: [listItem] },
  JoinResult: { state: "admitted", serverUrl: "wss://media.example.test",
    token: "eyJ.example.token", expiresAt: "2026-03-02T06:10:00.000Z",
    role: "host" },
  RecordingBanner: RECORDING_BANNER,
  ConsentNotice: CONSENT_NOTICE,
  MyConsent: consent,
  ConsentUpdate: { noticeVersion: CONSENT_NOTICE.version,
    purposes: { record: true, transcribe: false, summarise: false } },
  Recording: recording,
  RecordingList: { items: [recording] },
  RecordingAudio: "(audio bytes)",
  TranscriptSegment: segment,
  Transcript: transcript,
  SpeakerMapUpdate: { map: [{ label: "Speaker ?", userId: HOST }] },
  Evidence: evidence,
  SummaryPoint: summary.points[0],
  ActionItem: item,
  MeetingSummary: summary,
  RoomState: roomState,
  LockRequest: { locked: true },
};
