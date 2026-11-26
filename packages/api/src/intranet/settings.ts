import {
  INTRANET_DEFAULTS,
  type IntranetSettings,
} from "@payroll/contract";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { intranetAudit } from "./access";

export async function intranetSettings(tx: Db, companyId: string)
  : Promise<IntranetSettings> {
  const [r] = await tx.query<{ version: number; body: object }>(
    "SELECT version, body FROM intranet_settings WHERE company_id = $1",
    [companyId]);
  return r === undefined ? { ...INTRANET_DEFAULTS, version: 0 }
    : { ...INTRANET_DEFAULTS, ...r.body, version: r.version };
}

export const getIntranetSettings = (ctx: ReqCtx) =>
  intranetSettings(ctx.tx, ctx.tenant!.companyId);

/** Owner only, with a version check (409 SETTINGS_VERSION_CONFLICT). */
export async function putIntranetSettings(ctx: ReqCtx<IntranetSettings>)
  : Promise<IntranetSettings> {
  const c = ctx.tenant!.companyId;
  const cur = await intranetSettings(ctx.tx, c);
  if (cur.version !== ctx.body.version) {
    throw new ApiError("SETTINGS_VERSION_CONFLICT");
  }
  const { version: _v, ...body } = ctx.body;
  const next = cur.version + 1;
  await ctx.tx.query(
    `INSERT INTO intranet_settings (company_id, version, body)
     VALUES ($1, $2, $3) ON CONFLICT (company_id)
     DO UPDATE SET version = EXCLUDED.version, body = EXCLUDED.body`,
    [c, next, JSON.stringify(body)]);
  const changed = (Object.keys(body) as (keyof typeof body)[])
    .filter((k) => body[k] !== cur[k]).sort();
  await intranetAudit(ctx, "intranet.settings-updated", "company", c,
    { changed });
  return { ...body, version: next };
}
