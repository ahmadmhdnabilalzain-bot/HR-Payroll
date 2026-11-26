import type { ChatFileInput, ChatFileRef } from "@payroll/contract";
import { BinaryReply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { claimFile, readFile } from "../files/files";
import { inAudience } from "../library/audience";
import { visibleLib, type LibRow } from "../library/view";
import { readable, type ChannelRow } from "./access";
import { loadMessage } from "./message-rows";

const attach = (messageId: string) => `chat:${messageId}`;

/** Every current member's audience facts (employee, department, role). */
async function memberFacts(ctx: ReqCtx, ch: ChannelRow) {
  return ctx.tx.query<{ employee_id: string | null;
    department_id: string | null; role: string }>(
    `SELECT ms.employee_id, e.department_id, ms.role FROM chat_members cm
     JOIN memberships ms ON ms.company_id = cm.company_id
       AND ms.user_id = cm.user_id AND ms.revoked_at IS NULL
     LEFT JOIN employees e ON e.company_id = ms.company_id
       AND e.id = ms.employee_id
     WHERE cm.company_id = $1 AND cm.channel_id = $2
       AND cm.left_at IS NULL`, [ctx.tenant!.companyId, ch.id]);
}

/**
 * A library document may be shared only where every reader may see
 * it: all-staff documents in public channels; in private channels and
 * DMs, every current member must be in its audience (422 otherwise).
 */
async function libraryRef(ctx: ReqCtx, ch: ChannelRow, documentId: string)
  : Promise<ChatFileRef> {
  const d: LibRow = await visibleLib(ctx, documentId);
  const ok = ch.kind === "public" ? d.audience.allStaff
    : (await memberFacts(ctx, ch)).every((m) => inAudience(d.audience, {
      employeeId: m.employee_id, departmentId: m.department_id,
      role: m.role as never }));
  if (!ok) throw new ApiError("CHAT_FILE_AUDIENCE");
  return { kind: "library", documentId: d.id, title: d.title };
}

/** The message's files: own unattached uploads, or library documents. */
export async function attachFiles(ctx: ReqCtx, ch: ChannelRow,
  messageId: string, files: ChatFileInput[]): Promise<ChatFileRef[]> {
  const out: ChatFileRef[] = [];
  for (const f of files) {
    if (f.kind === "library") {
      out.push(await libraryRef(ctx, ch, f.documentId));
      continue;
    }
    const ref = await claimFile(ctx, f.fileId, attach(messageId));
    out.push({ kind: "upload", fileId: ref.id, name: ref.name,
      mime: ref.mime, size: ref.size });
  }
  return out;
}

/** GET .../files/{fileId}: uploads of a message the caller may read. */
export async function downloadChatFile(ctx: ReqCtx<unknown, unknown,
  { id: string; fileId: string }>): Promise<BinaryReply> {
  const m = await loadMessage(ctx, ctx.params.id);
  await readable(ctx, m.channel_id);
  const shown = m.state === "visible" || m.state === "edited";
  const ref = m.files.find((f) => f.kind === "upload" &&
    f.fileId === ctx.params.fileId);
  if (!shown || ref === undefined) throw new ApiError("NOT_FOUND");
  const f = await readFile(ctx, ctx.params.fileId, attach(m.id));
  return new BinaryReply(f.bytes, f.ref.mime, f.ref.name);
}
