import type { Hitter } from "./api-flow";
import type { makeApp } from "./test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

export interface MeetingFlowUsers {
  /** Owner with an MFA session. */
  owner: string;
  /** An employee user (participant) and its user id. */
  emp: string;
  empUserId: string;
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
