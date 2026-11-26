import {
  TALENT_DEFAULTS,
  TALENT_DEFAULTS_NOTE,
  type TalentSettings,
  type TalentSettingsBody,
  type TalentSettingsUpdate,
} from "@payroll/contract";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { audit } from "./audit";
import { co, nowIso } from "./ctx";
import { loadScale } from "./scales";

/** The company's settings; no row yet: version 0 and the defaults. */
export async function getTalentSettings(tx: Db, companyId: string)
  : Promise<TalentSettings> {
  const [r] = await tx.query<{ version: number; body: TalentSettingsBody }>(
    "SELECT version, body FROM talent_settings WHERE company_id = $1",
    [companyId]);
  const body = r === undefined ? TALENT_DEFAULTS
    : { ...TALENT_DEFAULTS, ...r.body };
  return { ...body, version: r?.version ?? 0, note: TALENT_DEFAULTS_NOTE };
}

const KEYS = Object.keys(TALENT_DEFAULTS) as (keyof TalentSettingsBody)[];

function changed(a: TalentSettingsBody, b: TalentSettingsBody): string[] {
  return KEYS.filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
}

/** Owner only (route); optimistic version; the skill scale is active. */
export async function putTalentSettings(ctx: ReqCtx<TalentSettingsUpdate>)
  : Promise<TalentSettings> {
  const { version, ...body } = ctx.body;
  // Parallel writers queue on the row; the loser sees a new version.
  const cur = await getTalentSettings(ctx.tx, co(ctx));
  if (cur.version !== version) {
    throw new ApiError("SETTINGS_VERSION_CONFLICT");
  }
  if (body.skillScaleId !== null) {
    const s = await loadScale(ctx.tx, co(ctx), body.skillScaleId);
    if (s.status !== "active") throw new ApiError("NOT_FOUND");
  }
  const rows = await ctx.tx.query(
    `INSERT INTO talent_settings (company_id, version, body, updated_by,
       updated_at) VALUES ($1, 1, $2, $3, $4)
     ON CONFLICT (company_id) DO UPDATE SET version =
       talent_settings.version + 1, body = $2, updated_by = $3,
       updated_at = $4 WHERE talent_settings.version = $5
     RETURNING version`,
    [co(ctx), JSON.stringify(body), ctx.user!.id, nowIso(ctx), version]);
  if (rows.length === 0) throw new ApiError("SETTINGS_VERSION_CONFLICT");
  await audit(ctx, "talent.settings.updated", "talent-settings", null,
    { changed: changed(cur, body) });
  return getTalentSettings(ctx.tx, co(ctx));
}
