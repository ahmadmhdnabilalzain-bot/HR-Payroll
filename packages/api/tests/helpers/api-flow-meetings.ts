import type { Hitter } from "./api-flow";
import { roomName } from "../../src/meetings/room-name";
import { collectRecordings } from "../../src/meetings/collect";
import { jobs } from "./meeting-world";
import { runTranscriptions } from "../../src/meetings/transcribe";
import { SEGMENTS } from "./meeting-ai";
import { runExtractions } from "../../src/meetings/summarise";
import { THREE_ITEMS } from "./meeting-ai-summary";
import type { makeApp } from "./test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

export interface MeetingFlowUsers {
  /** Owner with an MFA session. */
  owner: string;
  /** An employee user (participant) and its user id. */
  emp: string;
  empUserId: string;
  /** A second owner (MFA), used as a second invitee. */
  owner2: string;
  owner2UserId: string;
  company: string;
}

/** One happy-path call per Plan 14 route (each task appends). */
export async function meetingFlow(_ctx: Ctx, hit: Hitter,
  u: MeetingFlowUsers): Promise<void> {
  const c = u.company;
  const s = await hit("getMeetingSettings", u.owner, c);
  await hit("putMeetingSettings", u.owner, c, {}, { meetingsEnabled: true,
    recordingAllowed: true, transcriptionAllowed: true,
    summariesAllowed: true, retentionDays: 30, lobbyByDefault: true,
    expectedVersion: s.body.version });
  await hit("getMeetingCompliance", u.owner, c);
  await schedule(hit, u);
  await roomFlow(_ctx, hit, u);
  const rec = await recordingFlow(_ctx, hit, u);
  await transcriptFlow(_ctx, hit, u, rec);
}

async function transcriptFlow(ctx: Ctx, hit: Hitter, u: MeetingFlowUsers,
  rec: { id: string; recordingId: string }) {
  const c = u.company;
  ctx.meet.transcriber.script(SEGMENTS);
  await hit("requestTranscript", u.owner, c, rec);
  const j = jobs(ctx);
  await runTranscriptions(j.enter, j.jobDeps);
  await hit("getTranscript", u.emp, c, { id: rec.id });
  await hit("putSpeakerMap", u.owner, c, { id: rec.id }, { map: [
    { label: "Speaker ?", userId: u.empUserId }] });
  ctx.meet.language.script(THREE_ITEMS);
  await hit("requestSummary", u.owner, c, { id: rec.id });
  await runExtractions(j.enter, j.jobDeps);
  await hit("getSummary", u.emp, c, { id: rec.id });
}

const CONSENT = (record: boolean) => ({ noticeVersion: "meetings-consent-v1",
  purposes: { record, transcribe: record, summarise: record } });

/** A recorded meeting; returns its id and the stored recording's id. */
export async function recordingFlow(ctx: Ctx, hit: Hitter,
  u: MeetingFlowUsers): Promise<{ id: string; recordingId: string }> {
  const c = u.company;
  const startsAt = new Date(ctx.clock.now.getTime() + 5 * 60_000)
    .toISOString();
  const m = await hit("createMeeting", u.owner, c, {}, { title: "Rec",
    startsAt, durationMinutes: 30, participantUserIds: [u.empUserId],
    recordingMode: "with-consent", lobby: false });
  const id = m.body.id as string;
  await hit("joinMeeting", u.owner, c, { id });
  await hit("joinMeeting", u.emp, c, { id });
  await hit("putMyConsent", u.owner, c, { id }, CONSENT(true));
  await hit("putMyConsent", u.emp, c, { id }, CONSENT(true));
  await hit("getMyConsent", u.emp, c, { id });
  const r = await hit("startRecording", u.owner, c, { id });
  await hit("stopRecording", u.owner, c, { id });
  // The fake provider's newest recording is this one.
  const pid = [...ctx.meet.media.recordings.keys()].at(-1)!;
  const e = { kind: "recording-ended", eventId: `flow-${r.body.id}`,
    room: roomName(c, id), providerRecordingId: pid, at: startsAt };
  const signed = ctx.meet.media.event(e as never);
  await hit("mediaWebhook", null, null, {}, e,
    { headers: { authorization: signed.authorization } });
  const j = jobs(ctx);
  await collectRecordings(j.enter, j.jobDeps);
  await hit("listRecordings", u.emp, c, { id });
  await hit("downloadRecording", u.owner, c, { id,
    recordingId: r.body.id });
  return { id, recordingId: r.body.id as string };
}

async function roomFlow(ctx: Ctx, hit: Hitter, u: MeetingFlowUsers) {
  const c = u.company;
  const startsAt = new Date(ctx.clock.now.getTime() + 5 * 60_000)
    .toISOString();
  const m = await hit("createMeeting", u.owner, c, {}, { title: "Room",
    startsAt, durationMinutes: 30,
    participantUserIds: [u.empUserId, u.owner2UserId] });
  const id = m.body.id as string;
  const p = (userId: string) => ({ id, userId });
  await hit("joinMeeting", u.owner, c, { id });
  await hit("joinMeeting", u.emp, c, { id });
  await hit("joinMeeting", u.owner2, c, { id });
  await hit("getMeetingRoom", u.owner, c, { id });
  await hit("admitParticipant", u.owner, c, p(u.empUserId));
  await hit("denyParticipant", u.owner, c, p(u.owner2UserId));
  await hit("muteParticipant", u.owner, c, p(u.empUserId));
  await hit("muteAll", u.owner, c, { id });
  await hit("lockMeeting", u.owner, c, { id }, { locked: true });
  await hit("leaveMeeting", u.owner2, c, { id });
  await hit("removeParticipant", u.owner, c, p(u.empUserId));
  const e = { kind: "room-finished", eventId: "flow-1",
    room: roomName(c, id), at: startsAt };
  const signed = ctx.meet.media.event(e as never);
  await hit("mediaWebhook", null, null, {}, e,
    { headers: { authorization: signed.authorization } });
  const n = await hit("createMeeting", u.owner, c, {}, { title: "End",
    startsAt, durationMinutes: 30, participantUserIds: [u.empUserId] });
  await hit("joinMeeting", u.owner, c, { id: n.body.id });
  await hit("endMeeting", u.owner, c, { id: n.body.id });
}

const START = "2026-06-01T06:00:00.000Z";

async function schedule(hit: Hitter, u: MeetingFlowUsers) {
  const c = u.company;
  const m = await hit("createMeeting", u.owner, c, {}, { title: "Sync",
    startsAt: START, durationMinutes: 30, participantUserIds: [u.empUserId],
    recordingMode: "with-consent" });
  const id = m.body.id as string;
  await hit("listMeetings", u.emp, c);
  await hit("getMeeting", u.emp, c, { id });
  await hit("updateMeeting", u.owner, c, { id }, { durationMinutes: 45 });
  await hit("getMeetingInvite", u.emp, c, { id });
  const x = await hit("createMeeting", u.owner, c, {}, { title: "Drop",
    startsAt: START, durationMinutes: 15, participantUserIds: [u.empUserId] });
  await hit("cancelMeeting", u.owner, c, { id: x.body.id });
}
