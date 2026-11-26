import { BinaryReply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { requireAccess } from "./access";
import { audioAad } from "./collect";
import { audit } from "./meetings";
import { toRow, type RecordingRow } from "./recording-rows";

/**
 * Participants only (not removed), MFA (route): the stored audio,
 * decrypted, always as an attachment, never cached.
 */
export async function downloadRecording(ctx: ReqCtx, id: string,
  recordingId: string): Promise<BinaryReply> {
  const a = await requireAccess(ctx, id);
  const c = a.meeting.company_id;
  const [row] = await ctx.tx.query<RecordingRow>(
    `SELECT * FROM meeting_recordings WHERE company_id = $1
     AND meeting_id = $2 AND id = $3`, [c, id, recordingId]);
  if (row === undefined) throw new ApiError("NOT_FOUND");
  const r = toRow(row);
  if (r.status !== "stored" || r.blob_key === null ||
    r.erase_requested_at !== null) {
    throw new ApiError("RECORDING_NOT_STORED");
  }
  const sealed = await ctx.deps.blobs.get(r.blob_key);
  if (sealed === null) throw new ApiError("RECORDING_NOT_STORED");
  const [co] = await ctx.tx.query<{ dek_wrapped: string }>(
    "SELECT dek_wrapped FROM companies WHERE id = $1", [c]);
  const plain = ctx.deps.keyring.companyKey(co!.dek_wrapped, c)
    .decryptBytes(audioAad(c, r.id), sealed);
  await audit(ctx, "meeting.recording-downloaded", id);
  return new BinaryReply(plain, r.content_type ?? "audio/ogg",
    `meeting-recording-${r.id}`);
}
