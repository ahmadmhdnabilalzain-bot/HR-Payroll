import type {
  AccountFact,
  AccountSums,
  CashMonthSums,
  DimensionSums,
} from "@payroll/engine";
import {
  fromOf,
  hiddenExpr,
  LINES,
  Where,
  type DimFilter,
  type ReportScope,
  type Window,
} from "./scope";

interface AccountRow {
  code: string;
  name: string;
  name_ar: string;
  type: AccountFact["type"];
  class: AccountFact["accountClass"];
  normal_side: "debit" | "credit";
  contra: boolean;
  wrong_side: "show" | "block-close";
}

/** The entity's chart as report facts. */
export async function loadFacts(s: ReportScope): Promise<AccountFact[]> {
  const rows = await s.tx.query<AccountRow>(
    `SELECT code, name, name_ar, type, class, normal_side, contra,
       wrong_side FROM ledger_accounts
     WHERE company_id = $1 AND entity_id = $2 ORDER BY code`,
    [s.p.companyId, s.p.entityId]);
  return rows.map((r) => ({ code: r.code, name: r.name, nameAr: r.name_ar,
    type: r.type, accountClass: r.class, normalSide: r.normal_side,
    contra: r.contra, wrongSide: r.wrong_side }));
}

interface SumRow {
  code: string;
  od: string;
  oc: string;
  d: string;
  c: string;
  mb: string;
  mi: string;
}

/**
 * Per-account sums for a window, from one query at the scope's head.
 * `codes` limits the accounts. Raw figures: the engine nulls them.
 */
export async function accountSums(s: ReportScope, w: Window,
  dims: DimFilter = {}, codes?: readonly string[])
  : Promise<AccountSums[]> {
  const q = new Where(s).dims(dims);
  q.add((r) => `j.posting_date <= ${r}::date`, w.to);
  const f = `$${q.args.push(fromOf(w))}::date`;
  if (codes !== undefined) {
    q.add((r) => `l.account_code = ANY(${r}::text[])`, `{${codes.join(",")}}`);
  }
  const h = hiddenExpr(s);
  const rows = await s.tx.query<SumRow>(
    `SELECT l.account_code AS code,
       COALESCE(sum(l.debit) FILTER (WHERE j.posting_date < ${f}), 0)::text
         AS od,
       COALESCE(sum(l.credit) FILTER (WHERE j.posting_date < ${f}), 0)::text
         AS oc,
       COALESCE(sum(l.debit) FILTER (WHERE j.posting_date >= ${f}), 0)::text
         AS d,
       COALESCE(sum(l.credit) FILTER (WHERE j.posting_date >= ${f}), 0)::text
         AS c,
       count(*) FILTER (WHERE j.posting_date < ${f} AND ${h})::text AS mb,
       count(*) FILTER (WHERE j.posting_date >= ${f} AND ${h})::text AS mi
     FROM ${LINES} WHERE ${q.sql} GROUP BY l.account_code`, q.args);
  return rows.map((r) => ({ code: r.code, openingDebit: BigInt(r.od),
    openingCredit: BigInt(r.oc), debit: BigInt(r.d), credit: BigInt(r.c),
    maskedBefore: Number(r.mb), maskedIn: Number(r.mi) }));
}

/** Month-by-month movement over some accounts, in the window. */
export async function monthSums(s: ReportScope, w: Window,
  codes: readonly string[]): Promise<CashMonthSums[]> {
  const q = new Where(s);
  q.add((r) => `j.posting_date <= ${r}::date`, w.to);
  q.add((r) => `j.posting_date >= ${r}::date`, fromOf(w));
  q.add((r) => `l.account_code = ANY(${r}::text[])`, `{${codes.join(",")}}`);
  const rows = await s.tx.query<{ period: string; d: string; c: string;
    mi: string }>(
    `SELECT to_char(j.posting_date, 'YYYY-MM') AS period,
       sum(l.debit)::text AS d, sum(l.credit)::text AS c,
       count(*) FILTER (WHERE ${hiddenExpr(s)})::text AS mi
     FROM ${LINES} WHERE ${q.sql} GROUP BY 1 ORDER BY 1`, q.args);
  return rows.map((r) => ({ period: r.period, debit: BigInt(r.d),
    credit: BigInt(r.c), maskedIn: Number(r.mi) }));
}

const DIM_COLUMN = { department: "l.department_id::text",
  project: "l.project_id::text", "business-line": "l.business_line" } as const;

/**
 * Sums per value of one dimension, in the window. With an account the
 * drill is that account; without, every income and expense account.
 */
export async function dimensionSums(s: ReportScope, w: Window,
  dimension: keyof typeof DIM_COLUMN, accountCode: string | undefined)
  : Promise<DimensionSums[]> {
  const q = new Where(s);
  q.add((r) => `j.posting_date <= ${r}::date`, w.to);
  q.add((r) => `j.posting_date >= ${r}::date`, fromOf(w));
  if (accountCode !== undefined) {
    q.add((r) => `l.account_code = ${r}`, accountCode);
  } else {
    q.raw(`EXISTS (SELECT 1 FROM ledger_accounts a
      WHERE a.company_id = l.company_id AND a.entity_id = l.entity_id
        AND a.code = l.account_code AND a.type IN ('income', 'expense'))`);
  }
  const rows = await s.tx.query<{ k: string | null; d: string; c: string;
    mi: string }>(
    `SELECT ${DIM_COLUMN[dimension]} AS k, sum(l.debit)::text AS d,
       sum(l.credit)::text AS c,
       count(*) FILTER (WHERE ${hiddenExpr(s)})::text AS mi
     FROM ${LINES} WHERE ${q.sql} GROUP BY 1 ORDER BY 1 NULLS LAST`,
    q.args);
  return rows.map((r) => ({ key: r.k, debit: BigInt(r.d),
    credit: BigInt(r.c), maskedIn: Number(r.mi) }));
}

/** Names for the values of a dimension, where finance can read them. */
export async function dimensionLabels(s: ReportScope,
  dimension: keyof typeof DIM_COLUMN, keys: readonly (string | null)[])
  : Promise<{ key: string; label: string | null }[]> {
  const real = keys.filter((k): k is string => k !== null);
  if (real.length === 0 || dimension === "project") {
    return real.map((key) => ({ key, label: null }));
  }
  if (dimension === "department") {
    const rows = await s.tx.query<{ id: string; name: string }>(
      `SELECT id::text AS id, name FROM departments
       WHERE company_id = $1 AND id::text = ANY($2::text[])`,
      [s.p.companyId, `{${real.join(",")}}`]);
    return real.map((key) => ({ key,
      label: rows.find((r) => r.id === key)?.name ?? null }));
  }
  const rows = await s.tx.query<{ code: string; name: string }>(
    `SELECT code, name FROM ledger_dimension_values
     WHERE company_id = $1 AND kind = 'business-line'
       AND code = ANY($2::text[])`,
    [s.p.companyId, `{${real.join(",")}}`]);
  return real.map((key) => ({ key,
    label: rows.find((r) => r.code === key)?.name ?? null }));
}
