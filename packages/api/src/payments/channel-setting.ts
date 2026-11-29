import {
  DEFAULT_CHANNEL,
  channelFor,
  parseChannelSetting,
  type ChannelSetting,
} from "@payroll/engine";
import type {
  PaymentChannelInput,
  PaymentChannelSetting,
} from "@payroll/contract";
import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";

/**
 * The company's payment channel: the setting `channel` of the module
 * `payments` in the tenant module settings (LEDGER 24cb). No row means
 * the default, a file download, which sends nothing. The setting holds
 * a kind, a display name and (demo channel) the lines it returns; it
 * never holds a credential, only (later) the NAME of a secret.
 */
const MODULE = "payments";

interface Row { settings: { channel?: unknown }; updated_at: string }

export interface Stored { setting: ChannelSetting; at: string | null }

export async function readChannel(tx: Db, companyId: string):
  Promise<Stored> {
  const [r] = await tx.query<Row>(
    `SELECT settings, updated_at FROM tenant_module_settings
     WHERE company_id = $1 AND module_id = $2`, [companyId, MODULE]);
  if (r === undefined || r.settings.channel === undefined) {
    return { setting: DEFAULT_CHANNEL, at: null };
  }
  // A stored value this code does not accept is a loud error, never a
  // quiet fallback to some other channel.
  const p = parseChannelSetting(r.settings.channel);
  if (!p.ok) throw new Error(`stored payment channel has a bad ${p.field}`);
  return { setting: p.setting, at: new Date(r.updated_at).toISOString() };
}

export function channelView(s: Stored): PaymentChannelSetting {
  const d = channelFor(s.setting).describe();
  return { configured: s.at !== null, id: s.setting.id as
    PaymentChannelSetting["id"], name: s.setting.name,
  rejectLines: [...(s.setting.rejectLines ?? [])],
  fundsShort: s.setting.fundsShort === true,
  simulated: d.simulated, referenceTyped: d.referenceTyped, setAt: s.at };
}

export const getPaymentChannel = async (ctx: ReqCtx):
  Promise<PaymentChannelSetting> =>
  channelView(await readChannel(ctx.tx, ctx.tenant!.companyId));

export async function putPaymentChannel(ctx: ReqCtx<PaymentChannelInput>):
  Promise<PaymentChannelSetting> {
  const c = ctx.tenant!.companyId;
  const p = parseChannelSetting(ctx.body);
  if (!p.ok) {
    throw new ApiError("VALIDATION_FAILED", "The channel is not valid",
      { field: p.field });
  }
  const at = ctx.deps.now().toISOString();
  await ctx.tx.query(
    `INSERT INTO tenant_module_settings (company_id, module_id,
       schema_version, settings, updated_at)
     VALUES ($1, $2, 1, $3::jsonb, $4)
     ON CONFLICT (company_id, module_id) DO UPDATE
       SET settings = tenant_module_settings.settings || EXCLUDED.settings,
         updated_at = EXCLUDED.updated_at`,
    [c, MODULE, JSON.stringify({ channel: p.setting }), at]);
  await appendAudit(ctx.tx, { companyId: c, at,
    actorUserId: ctx.user!.id, action: "payments.channel-set",
    entityType: "payment-channel", entityId: c, data: {
      payChannel: p.setting.id,
      rejectLineCount: (p.setting.rejectLines ?? []).length,
      payFundsShort: p.setting.fundsShort === true } });
  return channelView(await readChannel(ctx.tx, c));
}
