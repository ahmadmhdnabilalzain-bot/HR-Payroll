import type { ChatFileRef, ChatMessage } from "@payroll/contract";
import type { CompanyKey } from "../crypto/keyring";
import { companyKey } from "../files/files";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";

export interface MessageRow {
  id: string;
  channel_id: string;
  seq: bigint;
  author_user_id: string;
  author_name: string;
  client_id: string;
  body_enc: string | null;
  state: ChatMessage["state"];
  mention_list: string[];
  files: ChatFileRef[];
  created_at: string;
  edited_at: string | null;
}

export const MESSAGE_SELECT = `SELECT m.*, array_to_json(m.mentions)
    AS mention_list, coalesce(u.display_name, '') AS author_name
  FROM chat_messages m LEFT JOIN users u ON u.id = m.author_user_id`;

export const bodyAad = (c: string, id: string) =>
  `${c}:chat_messages:body:${id}`;

export function sealBody(key: CompanyKey, c: string, id: string,
  body: string): string {
  return key.encrypt(bodyAad(c, id), body);
}

/** The wire message; the body only while visible or edited. */
export function toMessage(key: CompanyKey, c: string, r: MessageRow)
  : ChatMessage {
  const shown = r.state === "visible" || r.state === "edited";
  return { id: r.id, channelId: r.channel_id, seq: Number(r.seq),
    author: { userId: r.author_user_id, displayName: r.author_name },
    body: shown && r.body_enc !== null
      ? key.decrypt(bodyAad(c, r.id), r.body_enc) : null,
    state: r.state, mentions: r.mention_list ?? [],
    files: shown ? r.files : [], createdAt: r.created_at,
    editedAt: r.edited_at };
}

export async function loadMessage(ctx: ReqCtx, id: string, lock = false)
  : Promise<MessageRow> {
  const [r] = await ctx.tx.query<MessageRow>(
    `${MESSAGE_SELECT} WHERE m.company_id = $1 AND m.id = $2
     ${lock ? "FOR UPDATE OF m" : ""}`, [ctx.tenant!.companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

export async function messageView(ctx: ReqCtx, r: MessageRow)
  : Promise<ChatMessage> {
  return toMessage(await companyKey(ctx), ctx.tenant!.companyId, r);
}
