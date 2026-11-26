import {
  TAX_NOT_ADVICE,
  TRN_FORMAT_NOTE,
  type TaxProfile,
  type TaxProfileBody,
  type TaxProfileUpdate,
} from "@payroll/contract";
import { tinFromTrn, vatPeriods } from "@payroll/engine";
import { canonicalJson } from "../audit/canonical";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { auditOf, vatAudit } from "./audit";

interface ProfileRow { version: number; body: TaxProfileBody }

function defaults(legalName: string): TaxProfileBody {
  return { legalName, legalNameAr: null, trn: null,
    vatRegisteredFrom: null, firstPeriodStart: null, periodMonths: null,
    defaultEmirate: null, taxGroupMember: false, tradeLicenceNumber: null,
    einvoicingTin: null, lastAccountingPeriodEnd: null,
    lastAccountingPeriodRevenue: null, holidays: [],
    expenseCategoryMap: [] };
}

function view(version: number, body: TaxProfileBody): TaxProfile {
  return { ...body, version,
    tin: body.trn === null ? null : tinFromTrn(body.trn),
    trnNote: TRN_FORMAT_NOTE, note: TAX_NOT_ADVICE };
}

async function companyName(tx: Db, companyId: string): Promise<string> {
  const [r] = await tx.query<{ name: string }>(
    "SELECT name FROM companies WHERE id = $1", [companyId]);
  return r?.name ?? "Company";
}

/**
 * The profile, or version 0 with every nullable field null. `lock`
 * takes the row FOR UPDATE: every VAT write locks it first, so
 * ledger writes, returns and sends serialise per company.
 */
export async function getTaxProfile(tx: Db, companyId: string,
  lock = false): Promise<TaxProfile> {
  const [r] = await tx.query<ProfileRow>(
    `SELECT version, body FROM tax_profiles WHERE company_id = $1
     ${lock ? "FOR UPDATE" : ""}`, [companyId]);
  if (r === undefined) {
    return view(0, defaults(await companyName(tx, companyId)));
  }
  return view(r.version, r.body);
}

export type VatProfile = TaxProfile & { trn: string;
  firstPeriodStart: string; periodMonths: 1 | 3 };

/** A profile that can carry VAT documents; else 422 with `missing`. */
export async function requireVatProfile(tx: Db, companyId: string,
  lock = false): Promise<VatProfile> {
  const p = await getTaxProfile(tx, companyId, lock);
  const missing = [
    ...(p.version === 0 ? ["profile"] : []),
    ...(p.trn === null ? ["trn"] : []),
    ...(p.firstPeriodStart === null ? ["firstPeriodStart"] : []),
    ...(p.periodMonths === null ? ["periodMonths"] : [])];
  if (missing.length > 0) {
    throw new ApiError("TAX_PROFILE_INCOMPLETE", undefined, { missing });
  }
  return p as VatProfile;
}

async function checkMapping(tx: Db, companyId: string,
  map: TaxProfileBody["expenseCategoryMap"]): Promise<void> {
  for (const m of map) {
    const [tax] = await tx.query<{ ok: boolean }>(
      `SELECT status = 'active' AND direction IN ('purchase', 'both')
         AS ok FROM tax_categories WHERE company_id = $1 AND id = $2`,
      [companyId, m.taxCategoryId]);
    const [exp] = await tx.query(
      "SELECT 1 FROM expense_categories WHERE company_id = $1 AND id = $2",
      [companyId, m.expenseCategoryId]);
    if (tax?.ok !== true || exp === undefined) {
      throw new ApiError("TAX_CATEGORY_NOT_FOUND", undefined,
        { fields: ["expenseCategoryMap"] });
    }
  }
}

interface Filed { period_start: string; period_end: string }

const dayAfter = (d: string) =>
  new Date(Date.parse(`${d}T00:00:00Z`) + 86_400_000).toISOString()
    .slice(0, 10);

/**
 * Every day from the earliest filed return up to the new first period
 * lies in a filed return (re-review N9): a calendar that starts later
 * would put the months between on no return.
 */
function leavesGap(filed: readonly Filed[], first: string): boolean {
  const sorted = [...filed].sort((a, b) =>
    a.period_start.localeCompare(b.period_start));
  let covered = sorted[0]?.period_start;
  if (covered === undefined || first <= covered) return false;
  for (const f of sorted) {
    if (f.period_start > covered) break;
    const next = dayAfter(f.period_end);
    if (next > covered) covered = next;
  }
  return first > covered;
}

/**
 * A new calendar may not cut a filed return (review I6): every new
 * period touching a filed return lies inside it; nor leave a gap after
 * one (N9).
 */
async function checkCalendar(tx: Db, companyId: string,
  before: TaxProfile, body: TaxProfileBody): Promise<void> {
  const first = body.firstPeriodStart;
  const months = body.periodMonths;
  if (first === null || months === null) return;
  if (first === before.firstPeriodStart && months === before.periodMonths) {
    return;
  }
  const filed = await tx.query<Filed>(
    `SELECT period_start, period_end FROM vat_returns WHERE company_id = $1
     AND status = 'marked-filed'`, [companyId]);
  for (const f of filed) {
    const cut = (first > f.period_start && first <= f.period_end) ||
      vatPeriods(first, months, f.period_start, f.period_end).some((x) =>
        x.start < f.period_start || x.end > f.period_end);
    if (cut) throw new ApiError("CALENDAR_OVERLAPS_FILED");
  }
  if (leavesGap(filed, first)) throw new ApiError("CALENDAR_LEAVES_GAP");
}

function changedKeys(before: TaxProfileBody, after: TaxProfileBody) {
  return (Object.keys(after) as (keyof TaxProfileBody)[]).filter((k) =>
    canonicalJson(before[k] ?? null) !== canonicalJson(after[k] ?? null))
    .sort();
}

async function write(tx: Db, companyId: string, expected: number,
  body: TaxProfileBody, user: string, at: string): Promise<boolean> {
  const json = JSON.stringify(body);
  const rows = expected === 0
    ? await tx.query(`INSERT INTO tax_profiles (company_id, version, body,
        updated_by, updated_at) VALUES ($1, 1, $2, $3, $4)
        ON CONFLICT (company_id) DO NOTHING RETURNING version`,
    [companyId, json, user, at])
    : await tx.query(`UPDATE tax_profiles SET version = version + 1,
        body = $3, updated_by = $4, updated_at = $5
        WHERE company_id = $1 AND version = $2 RETURNING version`,
    [companyId, expected, json, user, at]);
  return rows.length === 1;
}

/** Owner with MFA; optimistic version; mapped ids checked. */
export async function putTaxProfile(ctx: ReqCtx<TaxProfileUpdate>)
  : Promise<TaxProfile> {
  const c = ctx.tenant!.companyId;
  const { expectedVersion, ...body } = ctx.body;
  const before = await getTaxProfile(ctx.tx, c, true);
  if (before.version !== expectedVersion) {
    throw new ApiError("TAX_PROFILE_VERSION_CONFLICT");
  }
  await checkMapping(ctx.tx, c, body.expenseCategoryMap);
  await checkCalendar(ctx.tx, c, before, body);
  const ok = await write(ctx.tx, c, expectedVersion, body, ctx.user!.id,
    ctx.deps.now().toISOString());
  if (!ok) throw new ApiError("TAX_PROFILE_VERSION_CONFLICT");
  await vatAudit(ctx.tx, auditOf(ctx, "vat.profile.updated",
    "tax-profile", null, { changed: changedKeys(before, body) }));
  return getTaxProfile(ctx.tx, c);
}
