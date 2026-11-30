import type {
  PayLeaverSettings,
  PayLeaverSettingsInput,
} from "@payroll/contract";
import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";

/**
 * The company's leaver setting (LEDGER 24av): whether a leaver's
 * settlement net joins the salary file as its own line. Versioned and
 * insert-only; no row means off. A run reads it when it is made and
 * freezes it in its snapshot.
 */
interface Row { version: number; settlement_in_file: boolean;
  set_by: string; set_at: string }

const LATEST = `SELECT version, settlement_in_file, set_by, set_at
  FROM pay_leaver_settings WHERE company_id = $1
  ORDER BY version DESC LIMIT 1`;

export async function loadSettlementInFile(tx: Db, companyId: string)
  : Promise<boolean> {
  const [r] = await tx.query<Row>(LATEST, [companyId]);
  return r?.settlement_in_file === true;
}

async function view(tx: Db, companyId: string): Promise<PayLeaverSettings> {
  const [r] = await tx.query<Row>(LATEST, [companyId]);
  return r === undefined ? { settlementInFile: false, version: 0,
    setBy: null, setAt: null }
    : { settlementInFile: r.settlement_in_file, version: r.version,
      setBy: r.set_by, setAt: new Date(r.set_at).toISOString() };
}

export const getPayLeaverSettings = (ctx: ReqCtx):
  Promise<PayLeaverSettings> => view(ctx.tx, ctx.tenant!.companyId);

export async function putPayLeaverSettings(
  ctx: ReqCtx<PayLeaverSettingsInput>): Promise<PayLeaverSettings> {
  const { tx, body } = ctx;
  const c = ctx.tenant!.companyId;
  const before = await view(tx, c);
  const at = ctx.deps.now().toISOString();
  await tx.query(
    `INSERT INTO pay_leaver_settings (company_id, version,
       settlement_in_file, set_by, set_at) VALUES ($1, $2, $3, $4, $5)`,
    [c, before.version + 1, body.settlementInFile, ctx.user!.id, at]);
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "pay-leaver-settings.updated",
    entityType: "pay-leaver-settings", entityId: c,
    data: { version: before.version + 1,
      changed: before.settlementInFile === body.settlementInFile
        ? [] : ["settlementInFile"] } });
  return view(tx, c);
}
