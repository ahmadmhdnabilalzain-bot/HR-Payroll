import {
  CONSENT_NOTICE,
  CONSENT_NOTICE_VERSION,
  ConsentPurpose,
  type ConsentUpdate,
  type MyConsent,
} from "@payroll/contract";
import { canonicalJson, sha256Hex } from "../audit/canonical";
import { Refuse, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { requireAccess, type Access } from "./access";
import { purposesOf, type Purposes } from "./consent-rules";
import { audit } from "./meetings";
import { activeRecording, meetingConsent } from "./recording-rows";
import { settingsRow } from "./settings-row";
import { stopActive } from "./stop";
import { eraseDerived } from "./derived-erase";

/** SHA-256 of the exact English and Arabic text the person was shown. */
export const NOTICE_HASH = sha256Hex(canonicalJson({ en: CONSENT_NOTICE.en,
  ar: CONSENT_NOTICE.ar }));

const PURPOSES = ConsentPurpose.options;

async function myConsent(ctx: ReqCtx, a: Access): Promise<MyConsent> {
  const c = a.meeting.company_id;
  const mine = purposesOf(await meetingConsent(ctx.tx, c, a.meeting.id),
    ctx.user!.id);
  const [last] = await ctx.tx.query<{ at: string }>(
    `SELECT at FROM meeting_consents WHERE company_id = $1
     AND meeting_id = $2 AND user_id = $3 ORDER BY seq DESC LIMIT 1`,
    [c, a.meeting.id, ctx.user!.id]);
  return { meetingId: a.meeting.id, noticeVersion: CONSENT_NOTICE_VERSION,
    purposes: mine, updatedAt: last?.at ?? null, notice: CONSENT_NOTICE,
    retentionDays: (await settingsRow(ctx.tx, c)).body.retentionDays };
}

export async function getMyConsent(ctx: ReqCtx, id: string)
  : Promise<MyConsent> {
  return myConsent(ctx, await requireAccess(ctx, id));
}

async function writeRows(ctx: ReqCtx, a: Access, before: Purposes,
  after: Purposes): Promise<{ granted: ConsentPurpose[];
    withdrawn: ConsentPurpose[] }> {
  const changed = PURPOSES.filter((p) => before[p] !== after[p]);
  for (const p of changed) {
    await ctx.tx.query(
      `INSERT INTO meeting_consents (id, company_id, meeting_id, user_id,
         purpose, action, notice_version, notice_hash, at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [ctx.deps.newId(), a.meeting.company_id, a.meeting.id, ctx.user!.id,
        p, after[p] ? "granted" : "withdrawn", CONSENT_NOTICE_VERSION,
        NOTICE_HASH, ctx.deps.now().toISOString()]);
  }
  return { granted: changed.filter((p) => after[p]),
    withdrawn: changed.filter((p) => !after[p]) };
}

/**
 * Withdrawing `record` while a recording that includes the caller
 * runs stops it in this request. When the provider will not stop, the
 * caller is removed from the room instead (their voice must not be
 * recorded) and the request answers 502 after committing.
 */
async function stopForMe(ctx: ReqCtx, a: Access)
  : Promise<ApiError | null> {
  const r = await activeRecording(ctx.tx, a.meeting.company_id,
    a.meeting.id);
  if (r === null || !r.participant_user_ids.includes(ctx.user!.id)) {
    return null;
  }
  const err = await stopActive({ tx: ctx.tx, deps: ctx.deps,
    actorUserId: ctx.user!.id }, a.meeting, r, "consent-withdrawn");
  if (err === null) return null;
  await ctx.tx.query(
    `UPDATE meeting_participants SET status = 'left', left_at = $4
     WHERE company_id = $1 AND meeting_id = $2 AND user_id = $3`,
    [a.meeting.company_id, a.meeting.id, ctx.user!.id,
      ctx.deps.now().toISOString()]);
  await ctx.deps.meetings.media.removeParticipant(a.meeting.room_name,
    ctx.user!.id);
  return err;
}

/**
 * Every recording that includes the caller is to be erased with all
 * that was made from it (Ruling 22). One still running (the provider
 * would not stop) keeps its status, so the banner stays true, and is
 * erased once it stops.
 */
async function eraseMine(ctx: ReqCtx, a: Access): Promise<void> {
  const args = [a.meeting.company_id, a.meeting.id, ctx.user!.id,
    ctx.deps.now().toISOString()];
  await ctx.tx.query(
    `UPDATE meeting_recordings SET
       erase_requested_at = coalesce(erase_requested_at, $4),
       status = CASE WHEN status IN ('starting', 'active') THEN status
         ELSE 'erasing' END
     WHERE company_id = $1 AND meeting_id = $2
       AND $3::uuid = ANY (participant_user_ids) AND status <> 'purged'`,
    args);
}

/**
 * A person's own consent (participants, not removed). Never a
 * condition of joining. Each change is one append-only row.
 */
export async function putMyConsent(ctx: ReqCtx<ConsentUpdate>, id: string)
  : Promise<MyConsent | Refuse> {
  const a = await requireAccess(ctx, id, { lock: true });
  if (ctx.body.noticeVersion !== CONSENT_NOTICE_VERSION) {
    throw new ApiError("CONSENT_NOTICE_OUTDATED");
  }
  const before = purposesOf(await meetingConsent(ctx.tx,
    a.meeting.company_id, id), ctx.user!.id);
  const { granted, withdrawn } = await writeRows(ctx, a, before,
    ctx.body.purposes);
  const v = { noticeVersion: CONSENT_NOTICE_VERSION };
  if (granted.length > 0) await audit(ctx, "meeting.consent-granted", id,
    { consentPurposes: granted, ...v });
  if (withdrawn.length > 0) await audit(ctx, "meeting.consent-withdrawn",
    id, { consentPurposes: withdrawn, ...v });
  let err: ApiError | null = null;
  if (withdrawn.includes("record")) {
    err = await stopForMe(ctx, a);
    await eraseMine(ctx, a);
  }
  await eraseDerived(ctx, a, withdrawn);
  return err !== null ? new Refuse(err) : myConsent(ctx, a);
}
