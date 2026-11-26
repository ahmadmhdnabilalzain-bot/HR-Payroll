import type { JoinResult } from "@payroll/contract";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import type { Access } from "./access";
import { admissionBlocked, purposesOf } from "./consent-rules";
import type { MediaEvent } from "./ports";
import { activeRecording, meetingConsent } from "./recording-rows";
import { stopActive } from "./stop";

async function blocked(tx: Db, a: Access, userId: string)
  : Promise<boolean> {
  const c = a.meeting.company_id;
  const r = await activeRecording(tx, c, a.meeting.id);
  if (r === null) return false;
  const consent = await meetingConsent(tx, c, a.meeting.id);
  return admissionBlocked({ recordingActive: true,
    userConsent: purposesOf(consent, userId) });
}

/** Join: nobody without recording consent enters while it runs. */
export async function consentAdmission(ctx: ReqCtx, a: Access)
  : Promise<JoinResult | null> {
  return await blocked(ctx.tx, a, ctx.user!.id)
    ? { state: "waiting", reason: "recording-consent-required" } : null;
}

/** Admit: a host cannot let them in either (Ruling 13). */
export async function consentAdmit(ctx: ReqCtx, a: Access, userId: string)
  : Promise<void> {
  if (await blocked(ctx.tx, a, userId)) {
    throw new ApiError("RECORDING_CONSENT_MISSING", undefined,
      { count: "1" });
  }
}

/** Ending the meeting stops a running recording first. */
export async function stopOnEnd(ctx: ReqCtx, a: Access): Promise<void> {
  const r = await activeRecording(ctx.tx, a.meeting.company_id,
    a.meeting.id);
  if (r === null) return;
  const err = await stopActive({ tx: ctx.tx, deps: ctx.deps,
    actorUserId: ctx.user!.id }, a.meeting, r, "meeting-ended");
  if (err !== null) throw err;
}

/**
 * The provider finished writing a recording: it is ready to collect.
 * One it ended on its own (room closed) is stopped with reason
 * `provider`. An unknown id is ignored.
 */
export async function onRecordingEnded(tx: Db, _deps: HandlerDeps,
  c: string, meetingId: string,
  e: Extract<MediaEvent, { kind: "recording-ended" }>): Promise<void> {
  const egress = e.providerRecordingId.split(":")[0]!;
  await tx.query(
    `UPDATE meeting_recordings SET stopped_at = coalesce(stopped_at, $4),
       status = CASE WHEN status IN ('starting', 'active') THEN 'stopping'
         ELSE status END,
       stop_reason = coalesce(stop_reason, 'provider')
     WHERE company_id = $1 AND meeting_id = $2
       AND split_part(provider_recording_id, ':', 1) = $3`,
    [c, meetingId, egress, e.at]);
}
