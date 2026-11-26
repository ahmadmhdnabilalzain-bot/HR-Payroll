import type { Recipient } from "../channels/notify";
import type { Db } from "../db/db";
import { dubaiDate } from "../time/dubai";

/** Plan 14 domain events (no title, quote or content: Ruling 27). */
export type MeetingEvent =
  | { type: "meeting.invited" | "meeting.cancelled"; meetingId: string;
    userIds: string[]; organiserUserId: string; startsAt: string }
  | { type: "meeting.items-ready"; meetingId: string; userIds: string[];
    startsAt: string };

/** Human, unrevoked members of the company among `ids`. */
async function members(tx: Db, c: string, ids: string[]) {
  if (ids.length === 0) return [];
  const rows = await tx.query<{ user_id: string }>(
    `SELECT m.user_id FROM memberships m JOIN users u ON u.id = m.user_id
     WHERE m.company_id = $1 AND u.kind = 'human' AND m.revoked_at IS NULL
       AND m.user_id = ANY ($2::uuid[]) ORDER BY m.user_id`,
    [c, `{${ids.join(",")}}`]);
  return rows.map((r) => r.user_id);
}

async function displayName(tx: Db, userId: string): Promise<string> {
  const [u] = await tx.query<{ display_name: string }>(
    "SELECT display_name FROM users WHERE id = $1", [userId]);
  return u?.display_name ?? "";
}

/** Dubai clock time `HH:MM` (UTC+4, no daylight saving). */
export function dubaiHhMm(at: Date): string {
  return new Date(at.getTime() + 4 * 3600_000).toISOString().slice(11, 16);
}

/** Who hears about a meeting event, with the template variables. */
export async function meetingRecipients(tx: Db, c: string, e: MeetingEvent)
  : Promise<Recipient[]> {
  const at = new Date(e.startsAt);
  const link = { routeId: "getMeeting", id: e.meetingId };
  const users = await members(tx, c, e.userIds);
  if (e.type === "meeting.items-ready") {
    return users.map((userId) => ({ userId, kind: "meeting-items-ready",
      vars: { date: dubaiDate(at) }, link }));
  }
  const organiser = await displayName(tx, e.organiserUserId);
  if (e.type === "meeting.cancelled") {
    return users.map((userId) => ({ userId, kind: "meeting-cancelled",
      vars: { organiser, date: dubaiDate(at) }, link }));
  }
  return users.map((userId) => ({ userId, kind: "meeting-invited",
    vars: { organiser, date: dubaiDate(at), time: dubaiHhMm(at) }, link }));
}
