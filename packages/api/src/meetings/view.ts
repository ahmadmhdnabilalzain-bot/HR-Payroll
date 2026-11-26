import type {
  Meeting,
  MeetingListItem,
  MeetingParticipant,
} from "@payroll/contract";
import { channelSealer, type ChannelSealer } from "../channels/crypto";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { MeetingRow } from "./access";
import type { MeetingRole } from "./ports";

/** Field crypto for Plan 14 (AAD `<company>:<table>:<column>:<row>`). */
export type MeetingSealer = ChannelSealer;
export const meetingSealer = channelSealer;

export const endsAt = (m: { starts_at: string; duration_minutes: number }) =>
  new Date(new Date(m.starts_at).getTime() + m.duration_minutes * 60_000)
    .toISOString();

export async function participantsOf(tx: Db, companyId: string,
  meetingId: string): Promise<MeetingParticipant[]> {
  return tx.query<MeetingParticipant>(
    `SELECT p.user_id AS "userId", u.display_name AS "displayName",
       p.role, p.status
     FROM meeting_participants p JOIN users u ON u.id = p.user_id
     WHERE p.company_id = $1 AND p.meeting_id = $2
     ORDER BY CASE p.role WHEN 'host' THEN 0 WHEN 'cohost' THEN 1
       ELSE 2 END, u.display_name, p.user_id`, [companyId, meetingId]);
}

function base(s: MeetingSealer, m: MeetingRow, myRole: MeetingRole) {
  return { id: m.id, title: s.open("meetings", "title", m.id, m.title_enc),
    startsAt: m.starts_at, endsAt: endsAt(m),
    durationMinutes: m.duration_minutes, status: m.status,
    organiserUserId: m.organiser_user_id, recordingMode: m.recording_mode,
    lobby: m.lobby, locked: m.locked, sequence: m.sequence, myRole,
    createdAt: m.created_at, endedAt: m.ended_at };
}

export async function meetingView(tx: Db, deps: HandlerDeps,
  m: MeetingRow, myRole: MeetingRole): Promise<Meeting> {
  const s = await meetingSealer(tx, deps, m.company_id);
  return { ...base(s, m, myRole),
    participants: await participantsOf(tx, m.company_id, m.id) };
}

export function listItem(s: MeetingSealer, m: MeetingRow & { n: number },
  myRole: MeetingRole): MeetingListItem {
  return { ...base(s, m, myRole), participantCount: m.n };
}
