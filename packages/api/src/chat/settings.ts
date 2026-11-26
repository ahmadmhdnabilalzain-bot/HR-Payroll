import { CHAT_DEFAULTS, type ChatSettings } from "@payroll/contract";
import { assistAudit } from "../assist/audit";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";

export async function chatSettings(tx: Db, companyId: string)
  : Promise<ChatSettings> {
  const [r] = await tx.query<{ version: number; body: object }>(
    "SELECT version, body FROM chat_settings WHERE company_id = $1",
    [companyId]);
  return r === undefined ? { ...CHAT_DEFAULTS, version: 0 }
    : { ...CHAT_DEFAULTS, ...r.body, version: r.version };
}

export const getChatSettings = (ctx: ReqCtx) =>
  chatSettings(ctx.tx, ctx.tenant!.companyId);

/** Owner only, with a version check (409 SETTINGS_VERSION_CONFLICT). */
export async function putChatSettings(ctx: ReqCtx<ChatSettings>)
  : Promise<ChatSettings> {
  const c = ctx.tenant!.companyId;
  const cur = await chatSettings(ctx.tx, c);
  if (cur.version !== ctx.body.version) {
    throw new ApiError("SETTINGS_VERSION_CONFLICT");
  }
  const { version: _v, ...body } = ctx.body;
  const next = cur.version + 1;
  await ctx.tx.query(
    `INSERT INTO chat_settings (company_id, version, body)
     VALUES ($1, $2, $3) ON CONFLICT (company_id)
     DO UPDATE SET version = EXCLUDED.version, body = EXCLUDED.body`,
    [c, next, JSON.stringify(body)]);
  const changed = (Object.keys(body) as (keyof typeof body)[])
    .filter((k) => body[k] !== cur[k]).sort();
  await assistAudit(ctx.tx, { companyId: c,
    at: ctx.deps.now().toISOString(), actorUserId: ctx.user!.id,
    action: "chat.settings-updated", entityType: "company", entityId: c,
    data: { changed } });
  return { ...body, version: next };
}

/** 409 CHAT_DISABLED when the owner switched chat off. */
export async function requireChat(ctx: ReqCtx): Promise<ChatSettings> {
  const s = await chatSettings(ctx.tx, ctx.tenant!.companyId);
  if (!s.enabled) throw new ApiError("CHAT_DISABLED");
  return s;
}
