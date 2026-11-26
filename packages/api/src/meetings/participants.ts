import type { Db } from "../db/db";
import { ApiError } from "../http/errors";
import type { MeetingRole } from "./ports";

/**
 * Only human, unrevoked members of this company can be invited
 * (Ruling 9: no guests). 422 names the ids that are not.
 */
export async function assertMembers(tx: Db, companyId: string,
  userIds: string[]): Promise<void> {
  if (userIds.length === 0) return;
  const rows = await tx.query<{ user_id: string }>(
    `SELECT m.user_id FROM memberships m JOIN users u ON u.id = m.user_id
     WHERE m.company_id = $1 AND u.kind = 'human' AND m.revoked_at IS NULL
       AND m.user_id = ANY ($2::uuid[])`,
    [companyId, `{${userIds.join(",")}}`]);
  const ok = new Set(rows.map((r) => r.user_id));
  const bad = userIds.filter((id) => !ok.has(id));
  if (bad.length > 0) {
    throw new ApiError("PARTICIPANT_NOT_MEMBER", undefined,
      { userIds: bad });
  }
}

/** The invitee list without the organiser (never counted twice). */
export function invitees(organiser: string, ids: string[]): string[] {
  return [...new Set(ids)].filter((id) => id !== organiser);
}

export const roleOf = (cohosts: string[] | undefined, id: string)
  : MeetingRole => cohosts?.includes(id) ? "cohost" : "participant";

/** Adds or re-invites; a removed person comes back as `invited`. */
export async function upsertInvitee(tx: Db, c: string, meetingId: string,
  userId: string, role: MeetingRole): Promise<void> {
  await tx.query(
    `INSERT INTO meeting_participants (company_id, meeting_id, user_id,
       role, status) VALUES ($1, $2, $3, $4, 'invited')
     ON CONFLICT (meeting_id, user_id) DO UPDATE SET role = $4,
       status = CASE WHEN meeting_participants.status = 'removed'
         THEN 'invited' ELSE meeting_participants.status END`,
    [c, meetingId, userId, role]);
}

/** Invitees now listed (not removed), excluding the organiser. */
export async function currentInvitees(tx: Db, c: string,
  meetingId: string, organiser: string): Promise<string[]> {
  const rows = await tx.query<{ user_id: string }>(
    `SELECT user_id FROM meeting_participants WHERE company_id = $1
     AND meeting_id = $2 AND status <> 'removed' AND user_id <> $3
     ORDER BY user_id`, [c, meetingId, organiser]);
  return rows.map((r) => r.user_id);
}
