import type { ParticipantStatus } from "@payroll/contract";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import type { MeetingRole } from "./ports";

export interface MeetingRow {
  id: string;
  company_id: string;
  organiser_user_id: string;
  title_enc: string;
  starts_at: string;
  duration_minutes: number;
  status: "scheduled" | "live" | "ended" | "cancelled";
  recording_mode: "off" | "with-consent";
  lobby: boolean;
  locked: boolean;
  sequence: number;
  room_name: string;
  created_at: string;
  ended_at: string | null;
}

export interface Access {
  meeting: MeetingRow;
  role: MeetingRole;
  status: ParticipantStatus;
}

/**
 * The caller's place in a meeting, or null when they are not in it.
 * `lock` takes the meeting row FOR UPDATE: every change to who is in
 * the room, consent or recording serialises on it (Review Focus 1).
 */
export async function meetingAccess(tx: Db, companyId: string,
  meetingId: string, userId: string, lock = false)
  : Promise<Access | null> {
  const [m] = await tx.query<MeetingRow>(
    `SELECT * FROM meetings WHERE company_id = $1 AND id = $2
     ${lock ? "FOR UPDATE" : ""}`, [companyId, meetingId]);
  if (m === undefined) return null;
  const [p] = await tx.query<{ role: MeetingRole;
    status: ParticipantStatus }>(
    `SELECT role, status FROM meeting_participants WHERE company_id = $1
     AND meeting_id = $2 AND user_id = $3`, [companyId, meetingId, userId]);
  if (m.organiser_user_id === userId) {
    return { meeting: m, role: "host", status: p?.status ?? "admitted" };
  }
  return p === undefined ? null
    : { meeting: m, role: p.role, status: p.status };
}

export interface AccessOpts {
  /** Host or co-host only (others in the meeting get 403). */
  host?: boolean;
  /** The organiser only (others in the meeting get 403). */
  organiser?: boolean;
  /** A removed participant sees nothing (404); default true. */
  notRemoved?: boolean;
  lock?: boolean;
}

/**
 * Participants only (Ruling 23): a company role grants nothing here,
 * so owner and hr who are not in the meeting get 404 like anyone.
 */
export async function requireAccess(ctx: ReqCtx, meetingId: string,
  opts: AccessOpts = {}): Promise<Access> {
  const a = await meetingAccess(ctx.tx, ctx.tenant!.companyId, meetingId,
    ctx.user!.id, opts.lock ?? false);
  if (a === null) throw new ApiError("NOT_FOUND");
  if ((opts.notRemoved ?? true) && a.status === "removed") {
    throw new ApiError("NOT_FOUND");
  }
  if (opts.host && a.role === "participant") {
    throw new ApiError("FORBIDDEN");
  }
  if (opts.organiser && a.meeting.organiser_user_id !== ctx.user!.id) {
    throw new ApiError("FORBIDDEN");
  }
  return a;
}
