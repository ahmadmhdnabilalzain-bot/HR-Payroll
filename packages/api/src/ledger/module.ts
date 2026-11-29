import {
  FINANCE_MODULE,
  type FinanceSettings,
} from "@payroll/contract";
import type { Db } from "../db/db";
import { CodedError } from "../coded-error";
import {
  applyChartTemplate,
  createEntity,
  seedCompanyTaxCodes,
  setExtCode,
  type EntityRow,
  type LedgerActor,
} from "./chart";

/**
 * The finance module as the tenant-configuration registry reads it
 * (its spec 3.6 scans `packages/api/src/<module>/module.ts`). The
 * fragment (id, settings schema, per-sector defaults, permissions) is
 * the contract's `FINANCE_MODULE`; this file adds the backend hook. The
 * registry that calls `applySettings` is built by the tenant-kernel
 * slice; until it is wired, nothing calls this file.
 */
export const financeModule = {
  ...FINANCE_MODULE,
  applySettings: applyFinanceSettings,
};

/**
 * Applies a validated finance settings object. A pack never writes
 * tables itself (Appendix F): it comes through here. Idempotent:
 *
 * - an entity is created once; its code, mode and fiscal year are then
 *   fixed (a different value is refused, not silently ignored);
 * - the chart template is copied into an entity that has no chart yet;
 *   an entity that has one keeps it (the chart is the company's own);
 * - an export code becomes a new version only when it changes.
 *
 * Settings with no table yet (posting rules, accrual method, chains,
 * lock policy, ...) are kept by the tenant store and read by the slices
 * that own them (A1a onward); this hook ignores them.
 */
export async function applyFinanceSettings(tx: Db, a: LedgerActor,
  s: FinanceSettings): Promise<void> {
  await seedCompanyTaxCodes(tx, a);
  for (const e of s.entities) {
    const entity = await findOrCreate(tx, a, e);
    const [have] = await tx.query<{ n: string }>(
      `SELECT count(*)::text AS n FROM ledger_accounts
       WHERE company_id = $1 AND entity_id = $2`, [a.companyId, entity.id]);
    if (have!.n === "0" && s.chartTemplate !== null) {
      await applyChartTemplate(tx, a, entity, s.chartTemplate);
    }
    for (const [code, targets] of Object.entries(e.extMap)) {
      for (const [target, ext] of Object.entries(targets)) {
        await setExtCode(tx, a, entity.id, code, target, ext);
      }
    }
  }
}

interface EntityDbRow {
  id: string;
  code: string;
  name: string;
  name_ar: string | null;
  mode: "sub-ledger" | "books";
  fiscal_year_start_month: number;
  chart_template: FinanceSettings["chartTemplate"];
}

/**
 * The settings the tables hold, laid over `base` (the tenant store's
 * settings, which keep the keys with no table). The result round-trips:
 * applying it to a fresh company builds the same entities, chart and
 * export codes.
 */
export async function exportFinanceSettings(tx: Db, companyId: string,
  base: FinanceSettings): Promise<FinanceSettings> {
  const rows = await tx.query<EntityDbRow>(
    `SELECT id, code, name, name_ar, mode, fiscal_year_start_month,
       chart_template FROM ledger_entities WHERE company_id = $1
     ORDER BY code`, [companyId]);
  const entities: FinanceSettings["entities"] = [];
  for (const r of rows) {
    const ext = await tx.query<{ account_code: string; target: string;
      ext_code: string }>(
      `SELECT DISTINCT ON (account_code, target) account_code, target,
         ext_code FROM ledger_ext_map
       WHERE company_id = $1 AND entity_id = $2
       ORDER BY account_code, target, version DESC`, [companyId, r.id]);
    const extMap: Record<string, Record<string, string>> = {};
    for (const x of ext) {
      (extMap[x.account_code] ??= {})[x.target] = x.ext_code;
    }
    const kept = base.entities.find((e) => e.code === r.code);
    entities.push({ vatTaxYearEnd: null, lockPolicy: "strict",
      glExportTarget: null, apportionmentMethod: null, ...kept,
      code: r.code, name: r.name, nameAr: r.name_ar, mode: r.mode,
      fiscalYearStart: r.fiscal_year_start_month, extMap });
  }
  const chartTemplate = rows.find((r) => r.chart_template !== null)
    ?.chart_template ?? base.chartTemplate;
  return { ...base, chartTemplate, entities };
}

async function findOrCreate(tx: Db, a: LedgerActor,
  e: FinanceSettings["entities"][number]): Promise<EntityRow> {
  const [row] = await tx.query<{ id: string; mode: "sub-ledger" | "books";
    fiscal_year_start_month: number }>(
    `SELECT id, mode, fiscal_year_start_month FROM ledger_entities
     WHERE company_id = $1 AND code = $2`, [a.companyId, e.code]);
  if (row === undefined) return createEntity(tx, a, e);
  if (row.mode !== e.mode || (e.fiscalYearStart !== null &&
    row.fiscal_year_start_month !== e.fiscalYearStart)) {
    throw new CodedError("ENTITY_FIELD_LOCKED",
      "An entity keeps its mode and fiscal year start", { code: e.code });
  }
  return { id: row.id, code: e.code, mode: row.mode };
}
