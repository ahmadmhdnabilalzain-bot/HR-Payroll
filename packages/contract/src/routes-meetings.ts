import {
  MeetingCompliance,
  MeetingSettings,
  MeetingSettingsUpdate,
} from "./meeting-settings";
import {
  Meeting,
  MeetingCreate,
  MeetingList,
  MeetingQuery,
  MeetingUpdate,
} from "./meetings";
import { IcsText } from "./calendar";
import {
  JoinResult,
  LockRequest,
  ParticipantParams,
  RoomState,
} from "./meeting-room";
import { IdParams, NoContent } from "./primitives";
import { ConsentUpdate, MyConsent } from "./meeting-consent";
import {
  Recording,
  RecordingAudio,
  RecordingList,
  RecordingParams,
} from "./meeting-recording";
import { SpeakerMapUpdate, Transcript } from "./meeting-transcript";
import { MeetingSummary } from "./meeting-summary";
import {
  ALL_ROLES,
  OWNER,
  PAYROLL,
  pub,
  ten,
  type RouteDef,
} from "./route-def";

const one = { params: IdParams };
const who = { params: ParticipantParams };

/** Task 1: company settings and the compliance page. */
const SETTINGS: readonly RouteDef[] = [
  ten(PAYROLL, { id: "getMeetingSettings", method: "GET",
    path: "/v1/meeting-settings", response: MeetingSettings }),
  ten(OWNER, { id: "putMeetingSettings", method: "PUT",
    path: "/v1/meeting-settings", body: MeetingSettingsUpdate,
    response: MeetingSettings, mfa: true }),
  ten(PAYROLL, { id: "getMeetingCompliance", method: "GET",
    path: "/v1/meeting-compliance", response: MeetingCompliance }),
];

/**
 * Task 2: scheduling and the participant's own invite. Every role may
 * take part; what each sees is decided by participation, not role.
 */
const SCHEDULE: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "listMeetings", method: "GET",
    path: "/v1/meetings", query: MeetingQuery, response: MeetingList }),
  ten(ALL_ROLES, { id: "createMeeting", method: "POST",
    path: "/v1/meetings", body: MeetingCreate, response: Meeting,
    status: 201 }),
  ten(ALL_ROLES, { id: "getMeeting", method: "GET",
    path: "/v1/meetings/{id}", ...one, response: Meeting }),
  ten(ALL_ROLES, { id: "updateMeeting", method: "PATCH",
    path: "/v1/meetings/{id}", ...one, body: MeetingUpdate,
    response: Meeting }),
  ten(ALL_ROLES, { id: "cancelMeeting", method: "POST",
    path: "/v1/meetings/{id}/cancel", ...one, response: Meeting }),
  ten(ALL_ROLES, { id: "getMeetingInvite", method: "GET",
    path: "/v1/meetings/{id}/invite.ics", ...one, response: IcsText,
    contentType: "text/calendar" }),
];

const room = (id: string, path: string, extra: object = {}) =>
  ten(ALL_ROLES, { id, method: "POST", path: `/v1/meetings/{id}${path}`,
    ...one, response: RoomState, ...extra });
const control = (id: string, verb: string) =>
  ten(ALL_ROLES, { id, method: "POST",
    path: `/v1/meetings/{id}/participants/{userId}/${verb}`, ...who,
    response: RoomState });

/**
 * Task 3: join tokens, the lobby, host controls and the media server's
 * signed webhook. Host-only checks are made per meeting, not by role.
 */
const ROOM: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "joinMeeting", method: "POST",
    path: "/v1/meetings/{id}/join", ...one, response: JoinResult }),
  ten(ALL_ROLES, { id: "getMeetingRoom", method: "GET",
    path: "/v1/meetings/{id}/room", ...one, response: RoomState }),
  control("admitParticipant", "admit"),
  control("denyParticipant", "deny"),
  control("removeParticipant", "remove"),
  control("muteParticipant", "mute"),
  room("muteAll", "/mute-all"),
  room("lockMeeting", "/lock", { body: LockRequest }),
  room("endMeeting", "/end"),
  room("leaveMeeting", "/leave"),
  pub({ id: "mediaWebhook", method: "POST",
    path: "/v1/media-webhooks/meetings", response: NoContent,
    rawBody: true, status: 204 }),
];

/**
 * Task 5: each person's own consent and consent-gated audio recording.
 * Downloads need MFA and are attachments only.
 */
const RECORDING: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "getMyConsent", method: "GET",
    path: "/v1/meetings/{id}/consent", ...one, response: MyConsent }),
  ten(ALL_ROLES, { id: "putMyConsent", method: "PUT",
    path: "/v1/meetings/{id}/consent", ...one, body: ConsentUpdate,
    response: MyConsent }),
  ten(ALL_ROLES, { id: "startRecording", method: "POST",
    path: "/v1/meetings/{id}/recording/start", ...one,
    response: Recording }),
  ten(ALL_ROLES, { id: "stopRecording", method: "POST",
    path: "/v1/meetings/{id}/recording/stop", ...one,
    response: Recording }),
  ten(ALL_ROLES, { id: "listRecordings", method: "GET",
    path: "/v1/meetings/{id}/recordings", ...one,
    response: RecordingList }),
  ten(ALL_ROLES, { id: "downloadRecording", method: "GET",
    path: "/v1/meetings/{id}/recordings/{recordingId}/audio",
    params: RecordingParams, response: RecordingAudio,
    contentType: "binary", mfa: true }),
];

/** Task 6: transcripts, started by the organiser (Ruling 15). */
const TRANSCRIPT: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "requestTranscript", method: "POST",
    path: "/v1/meetings/{id}/recordings/{recordingId}/transcribe",
    params: RecordingParams, response: Transcript, status: 201 }),
  ten(ALL_ROLES, { id: "getTranscript", method: "GET",
    path: "/v1/meetings/{id}/transcript", ...one, response: Transcript }),
  ten(ALL_ROLES, { id: "putSpeakerMap", method: "PUT",
    path: "/v1/meetings/{id}/transcript/speakers", ...one,
    body: SpeakerMapUpdate, response: Transcript }),
];

/** Task 7: quote-anchored notes, started by the organiser. */
const SUMMARY: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "requestSummary", method: "POST",
    path: "/v1/meetings/{id}/summary", ...one, response: MeetingSummary,
    status: 201 }),
  ten(ALL_ROLES, { id: "getSummary", method: "GET",
    path: "/v1/meetings/{id}/summary", ...one, response: MeetingSummary }),
];

/**
 * Plan 14: in-app meetings. No route is callable with an API key (none
 * is in API_KEY_SCOPES) and none is DELETE.
 */
export const MEETING_ROUTES: readonly RouteDef[] = [
  ...SETTINGS,
  ...SCHEDULE,
  ...ROOM,
  ...RECORDING,
  ...TRANSCRIPT,
  ...SUMMARY,
];
