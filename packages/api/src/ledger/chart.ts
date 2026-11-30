import type {
  ChartTemplate,
  ChartTemplateId,
  FinanceEntitySettings,
} from "@payroll/contract";
import { isSafeExtCode } from "@payroll/contract";
import { appendAudit } from "../audit/audit";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import { ApiError } from "../http/errors";
import { chartTemplate, seedTaxCodes } from "./templates";

/** Who changes what and when; the caller's transaction is `tx`. */
export interface LedgerActor {
  companyId: string;
  userId: string;
  at: string;
  newId: () => string;
}

const arrayLiteral = (xs: readonly string[]) => `{${xs.join(",")}}`;

/**
 * Inserts the starting tax codes the company does not have yet (the
 * list is data, `templates/tax-codes.json`). Existing codes are left
 * alone: a code keeps its treatment (trigger 1802).
 */
export async function seedCompanyTaxCodes(tx: Db, a: LedgerActor)
  : Promise<number> {
  let added = 0;
  for (const c of seedTaxCodes()) {
    const rows = await tx.query(
      `INSERT INTO tax_codes (company_id, code, name, name_ar,
         name_ar_reviewed, direction, treatment, boxes, created_by,
         created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::text[], $9, $10, $10)
       ON CONFLICT (company_id, code) DO NOTHING RETURNING code`,
      [a.companyId, c.code, c.name, c.nameAr, c.nameArReviewed,
        c.direction, c.treatment, arrayLiteral(c.boxes), a.userId, a.at]);
    added += rows.length;
  }
  return added;
}

export interface EntityRow {
  id: string;
  code: string;
  mode: "sub-ledger" | "books";
}

/** Creates one legal entity (the code, mode and fiscal year are fixed). */
export async function createEntity(tx: Db, a: LedgerActor,
  e: FinanceEntitySettings): Promise<EntityRow> {
  if (e.fiscalYearStart === null) {
    throw new CodedError("FISCAL_YEAR_REQUIRED",
      "A person sets the fiscal year start: it has no default");
  }
  const id = a.newId();
  await tx.query(
    `INSERT INTO ledger_entities (id, company_id, code, name, name_ar, mode,
       fiscal_year_start_month, created_by, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [id, a.companyId, e.code, e.name, e.nameAr, e.mode, e.fiscalYearStart,
      a.userId, a.at]);
  await appendAudit(tx, { companyId: a.companyId, at: a.at,
    actorUserId: a.userId, action: "ledger.entity-created",
    entityType: "ledger-entity", entityId: id,
    data: { entityCode: e.code, entityMode: e.mode } });
  return { id, code: e.code, mode: e.mode };
}

/**
 * Copies a template's accounts into an entity's chart (once: the chart
 * is then the company's own). The template must serve the entity's
 * mode. Tax codes are seeded first so a default tax code resolves.
 */
export async function applyChartTemplate(tx: Db, a: LedgerActor,
  entity: EntityRow, id: ChartTemplateId): Promise<ChartTemplate> {
  const template = chartTemplate(id);
  if (!template.modes.includes(entity.mode)) {
    throw new CodedError("CHART_MODE_MISMATCH",
      "The chart template does not serve this entity's mode",
      { template: id, mode: entity.mode });
  }
  const [have] = await tx.query<{ n: string }>(
    `SELECT count(*)::text AS n FROM ledger_accounts
     WHERE company_id = $1 AND entity_id = $2`, [a.companyId, entity.id]);
  if (have!.n !== "0") {
    throw new CodedError("CHART_EXISTS",
      "This entity already has a chart; it is the company's own now");
  }
  const taxCodeCount = await seedCompanyTaxCodes(tx, a);
  const accounts = template.accounts.filter((x) =>
    x.modes.includes(entity.mode));
  for (const x of accounts) {
    await tx.query(
      `INSERT INTO ledger_accounts (company_id, entity_id, code, name,
         name_ar, name_ar_reviewed, type, normal_side, contra, class,
         modes, profile, ct_tag, default_tax_code, presentation,
         wrong_side, created_by, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::text[], $12,
         $13, $14, $15::jsonb, $16, $17, $18, $18)`,
      [a.companyId, entity.id, x.code, x.name, x.nameAr, x.nameArReviewed,
        x.type, x.normalSide, x.contra, x.class, arrayLiteral(x.modes),
        x.profile, x.ctTag, x.defaultTaxCode, JSON.stringify(x.presentation),
        x.wrongSide, a.userId, a.at]);
  }
  await tx.query(
    `UPDATE ledger_entities SET chart_template = $3
     WHERE company_id = $1 AND id = $2`, [a.companyId, entity.id, id]);
  await appendAudit(tx, { companyId: a.companyId, at: a.at,
    actorUserId: a.userId, action: "ledger.chart-applied",
    entityType: "ledger-entity", entityId: entity.id,
    data: { template: id, accountCount: accounts.length, taxCodeCount } });
  return template;
}

/**
 * Sets the client's own GL code for an account and target. A new
 * version only when the value changes; the latest version is current.
 * Returns false when nothing changed.
 */
export async function setExtCode(tx: Db, a: LedgerActor, entityId: string,
  accountCode: string, target: string, extCode: string): Promise<boolean> {
  // Defence in depth: the contract schema refuses these first; this
  // keeps a caller that skips it from reaching the SQL CHECK (a 500).
  if (!isSafeExtCode(extCode)) {
    throw new ApiError("VALIDATION_FAILED", undefined,
      { fields: ["extCode"], issues: ["custom"] });
  }
  const [cur] = await tx.query<{ version: number; ext_code: string }>(
    `SELECT version, ext_code FROM ledger_ext_map
     WHERE company_id = $1 AND entity_id = $2 AND account_code = $3
       AND target = $4 ORDER BY version DESC LIMIT 1`,
    [a.companyId, entityId, accountCode, target]);
  if (cur?.ext_code === extCode) return false;
  await tx.query(
    `INSERT INTO ledger_ext_map (company_id, entity_id, account_code,
       target, version, ext_code, set_by, set_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [a.companyId, entityId, accountCode, target, (cur?.version ?? 0) + 1,
      extCode, a.userId, a.at]);
  await appendAudit(tx, { companyId: a.companyId, at: a.at,
    actorUserId: a.userId, action: "ledger.ext-code-set",
    entityType: "ledger-entity", entityId,
    data: { accountCode, target, version: (cur?.version ?? 0) + 1 } });
  return true;
}
