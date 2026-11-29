import { randomUUID } from "node:crypto";
import {
  FINANCE_DEFAULTS,
  type FinanceSettings,
} from "@payroll/contract";
import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "../../src/db/db";
import { withTenant } from "../../src/db/tenant";
import type { LedgerActor } from "../../src/ledger/chart";
import {
  applyFinanceSettings,
  exportFinanceSettings,
} from "../../src/ledger/module";
import { chartTemplate } from "../../src/ledger/templates";
import { entityOf, ledgerRowId } from "./seed-rows-ledger";
import {
  COMPANY_A,
  COMPANY_B,
  seedTwoBareCompanies,
  seedTwoCompanies,
  USER_A,
  USER_B,
  type DbPair,
} from "./test-db";

/** The finance A0 tenant tables and one key column each. */
const TABLES: [string, string][] = [
  ["ledger_entities", "id"],
  ["ledger_accounts", "code"],
  ["ledger_ext_map", "account_code"],
  ["ledger_dimension_values", "id"],
  ["tax_codes", "code"],
];

/** A column payroll_app may UPDATE, per table (none: append-only). */
const SETTABLE: Record<string, string | undefined> = {
  ledger_entities: "name", ledger_accounts: "name",
  ledger_ext_map: undefined, ledger_dimension_values: "name",
  tax_codes: "name",
};

const AT = "2026-03-02T08:00:00.000Z";
const RLS = /row-level security/;

/** Behavioural RLS, for pglite and for real PostgreSQL. */
export function ledgerRlsCases(open: () => Promise<DbPair>): void {
  let db: Db;
  let admin: Db;
  const as = <T>(company: string, user: string,
    fn: (tx: Db) => Promise<T>) =>
    withTenant(db, { companyId: company, userId: user }, fn);

  beforeEach(async () => {
    ({ db, admin } = await open());
    await seedTwoCompanies(admin);
  });

  for (const [table, key] of TABLES) {
    describe(table, () => {
      it("shows a tenant its own rows only", async () => {
        const rows = await as(COMPANY_A, USER_A, (tx) =>
          tx.query<{ c: string }>(`SELECT company_id AS c FROM ${table}`));
        expect(rows.length).toBeGreaterThan(0);
        expect(rows.every((r) => r.c === COMPANY_A)).toBe(true);
        const other = await as(COMPANY_A, USER_A, (tx) => tx.query(
          `SELECT 1 FROM ${table} WHERE company_id = $1`, [COMPANY_B]));
        expect(other).toEqual([]);
      });

      it("refuses an insert for another company", async () => {
        const mine = await admin.query<Record<string, unknown>>(
          `SELECT * FROM ${table} WHERE company_id = $1`, [COMPANY_A]);
        const row: Record<string, unknown> = { ...mine[0]!,
          company_id: COMPANY_B };
        const cols = Object.keys(row);
        const sql = `INSERT INTO ${table} (${cols.join(",")})
          VALUES (${cols.map((_, i) => `$${i + 1}`).join(",")})`;
        const params = cols.map((c) => {
          const v = row[c];
          return Array.isArray(v) ? `{${v.join(",")}}`
            : typeof v === "object" && v !== null && !(v instanceof Date)
              ? JSON.stringify(v) : v;
        });
        await expect(as(COMPANY_A, USER_A, (tx) => tx.query(sql, params)))
          .rejects.toThrow(RLS);
      });

      it("cannot update another company's row (it is invisible)",
        async () => {
          const col = SETTABLE[table];
          const before = await admin.query(
            `SELECT * FROM ${table} WHERE company_id = $1 ORDER BY ${key}`,
            [COMPANY_B]);
          if (col === undefined) {
            // Append-only: no UPDATE grant at all, for any row.
            await expect(as(COMPANY_A, USER_A, (tx) => tx.query(
              `UPDATE ${table} SET ext_code = 'x'`)))
              .rejects.toThrow(/permission denied/);
          } else {
            const set = `UPDATE ${table} SET ${col} = ${col}`;
            // Positive control: the same statement on its own rows hits.
            const own = await as(COMPANY_A, USER_A, (tx) => tx.query(
              `${set} WHERE company_id = $1 RETURNING 1`, [COMPANY_A]));
            expect(own.length).toBeGreaterThan(0);
            const theirs = await as(COMPANY_A, USER_A, (tx) => tx.query(
              `${set} WHERE company_id = $1 RETURNING 1`, [COMPANY_B]));
            expect(theirs).toEqual([]);
          }
          expect(await admin.query(
            `SELECT * FROM ${table} WHERE company_id = $1 ORDER BY ${key}`,
            [COMPANY_B])).toEqual(before);
        });

      it("grants no DELETE", async () => {
        await expect(as(COMPANY_A, USER_A, (tx) =>
          tx.query(`DELETE FROM ${table}`)))
          .rejects.toThrow(/permission denied/);
      });

      it("shows nothing with no tenant set", async () => {
        const rows = await withTenant(db, { companyId: null,
          userId: null }, (tx) => tx.query(`SELECT * FROM ${table}`));
        expect(rows).toEqual([]);
      });
    });
  }

  it("a chart row cannot point at another company's entity", async () => {
    await expect(as(COMPANY_A, USER_A, (tx) => tx.query(
      `INSERT INTO ledger_accounts (company_id, entity_id, code, name,
         name_ar, type, normal_side, class, modes, created_by, created_at,
         updated_at)
       VALUES ($1, $2, '1120', 'Prepayments', 'x', 'asset', 'debit',
         'normal', '{books}', $3, $4, $4)`,
      [COMPANY_A, entityOf(COMPANY_B), USER_A, AT])))
      .rejects.toThrow(/foreign key/);
  });

  it("a default tax code must exist in the same company", async () => {
    await expect(as(COMPANY_B, USER_B, (tx) => tx.query(
      `INSERT INTO ledger_accounts (company_id, entity_id, code, name,
         name_ar, type, normal_side, class, modes, ct_tag,
         default_tax_code, created_by, created_at, updated_at)
       VALUES ($1, $2, '6420', 'Fees', 'x', 'expense', 'debit', 'normal',
         '{books}', 'deductible', 'NOPE', $3, $4, $4)`,
      [COMPANY_B, entityOf(COMPANY_B), USER_B, AT])))
      .rejects.toThrow(/foreign key/);
  });

  it("an account's meaning is fixed, the export code is append-only",
    async () => {
      await expect(as(COMPANY_A, USER_A, (tx) => tx.query(
        "UPDATE ledger_accounts SET type = 'income' WHERE code = '6410'")))
        .rejects.toThrow(/permission denied/);
      await expect(admin.query(
        "UPDATE ledger_accounts SET type = 'income' WHERE code = '6410'"))
        .rejects.toThrow(/never changes meaning/);
      await expect(as(COMPANY_A, USER_A, (tx) => tx.query(
        "UPDATE ledger_ext_map SET ext_code = 'x'")))
        .rejects.toThrow(/permission denied/);
      await expect(admin.query("UPDATE ledger_ext_map SET ext_code = 'x'"))
        .rejects.toThrow(/append-only/);
      const ok = await as(COMPANY_A, USER_A, (tx) => tx.query(
        `UPDATE ledger_accounts SET active = false WHERE code = '6410'
         RETURNING active`));
      expect(ok).toEqual([{ active: false }]);
    });

  it("an entity keeps its code, mode and fiscal year", async () => {
    for (const set of ["mode = 'books'", "code = 'OTHER'",
      "fiscal_year_start_month = 2"]) {
      await expect(admin.query(`UPDATE ledger_entities SET ${set}`))
        .rejects.toThrow(/keeps its code/);
    }
  });

  it("a tax code keeps its direction and treatment", async () => {
    await expect(admin.query(
      "UPDATE tax_codes SET treatment = 'standard' WHERE code = 'UND'"))
      .rejects.toThrow(/keeps its direction and treatment/);
  });
}

function actor(company: string, user: string): LedgerActor {
  return { companyId: company, userId: user, at: AT,
    newId: () => randomUUID() };
}

const settings = (over: Partial<FinanceSettings>): FinanceSettings =>
  ({ ...FINANCE_DEFAULTS.bank, ...over });

const ENTITY = (mode: "sub-ledger" | "books" = "sub-ledger") => ({
  code: "MAIN", name: "Main entity", nameAr: null, mode,
  fiscalYearStart: 1, vatTaxYearEnd: null, lockPolicy: "strict" as const,
  glExportTarget: null, apportionmentMethod: null, extMap: {} });

interface AccountRow {
  code: string; name: string; type: string; normal_side: string;
  class: string; modes: string; ct_tag: string | null;
  default_tax_code: string | null; presentation: unknown;
}

/** The module hook, run as the runtime role (grants and RLS apply). */
export function ledgerModuleCases(open: () => Promise<DbPair>): void {
  let db: Db;
  let admin: Db;
  const apply = (company: string, user: string, s: FinanceSettings) =>
    withTenant(db, { companyId: company, userId: user }, (tx) =>
      applyFinanceSettings(tx, actor(company, user), s));
  const count = async (table: string, company: string) =>
    Number((await admin.query<{ n: string }>(
      `SELECT count(*)::text AS n FROM ${table} WHERE company_id = $1`,
      [company]))[0]!.n);
  const chart = (company: string) => admin.query<AccountRow>(
    `SELECT code, name, type, normal_side, class, modes::text AS modes,
       ct_tag, default_tax_code, presentation FROM ledger_accounts
     WHERE company_id = $1 ORDER BY code`, [company]);

  beforeEach(async () => {
    ({ db, admin } = await open());
    await seedTwoBareCompanies(admin);
  });

  it("builds the entity, the bank chart and the tax codes", async () => {
    await apply(COMPANY_A, USER_A, settings({ entities: [ENTITY()] }));
    expect(await count("ledger_entities", COMPANY_A)).toBe(1);
    expect(await count("ledger_accounts", COMPANY_A))
      .toBe(chartTemplate("bank").accounts.length);
    expect(await count("tax_codes", COMPANY_A)).toBe(7);
    const [e] = await admin.query<{ chart_template: string }>(
      "SELECT chart_template FROM ledger_entities WHERE company_id = $1",
      [COMPANY_A]);
    expect(e!.chart_template).toBe("bank");
    const audit = await admin.query<{ action: string }>(
      `SELECT action FROM audit_events WHERE company_id = $1
       ORDER BY seq`, [COMPANY_A]);
    expect(audit.map((a) => a.action)).toEqual([
      "ledger.entity-created", "ledger.chart-applied"]);
    expect(await count("ledger_accounts", COMPANY_B)).toBe(0);
  });

  it("is idempotent: a second apply changes nothing", async () => {
    const s = settings({ entities: [ENTITY()] });
    await apply(COMPANY_A, USER_A, s);
    const first = await chart(COMPANY_A);
    await apply(COMPANY_A, USER_A, s);
    expect(await chart(COMPANY_A)).toEqual(first);
    expect(await count("ledger_entities", COMPANY_A)).toBe(1);
    expect(await count("tax_codes", COMPANY_A)).toBe(7);
  });

  it("the insurer chart adds the commission accounts, the bank does not",
    async () => {
      await apply(COMPANY_A, USER_A, settings({ chartTemplate: "insurer",
        entities: [ENTITY()] }));
      await apply(COMPANY_B, USER_B, settings({ entities: [ENTITY()] }));
      const codes = async (c: string) =>
        (await chart(c)).map((r) => r.code);
      const ins = await codes(COMPANY_A);
      const bank = await codes(COMPANY_B);
      for (const k of ["1140", "2610", "6710", "6720", "6730"]) {
        expect(ins).toContain(k);
        expect(bank).not.toContain(k);
      }
    });

  it("an SME entity takes the books chart; a bank chart is refused",
    async () => {
      await apply(COMPANY_A, USER_A, settings({ chartTemplate: "sme",
        entities: [ENTITY("books")] }));
      const codes = (await chart(COMPANY_A)).map((r) => r.code);
      expect(codes).toContain("1010");
      expect(codes).not.toContain("1095");
      await expect(apply(COMPANY_B, USER_B, settings({
        chartTemplate: "bank", entities: [ENTITY("books")] })))
        .rejects.toThrow(/CHART_MODE_MISMATCH/);
      expect(await count("ledger_accounts", COMPANY_B)).toBe(0);
    });

  it("refuses to change an entity's mode, and an unset fiscal year",
    async () => {
      await apply(COMPANY_A, USER_A, settings({ entities: [ENTITY()] }));
      await expect(apply(COMPANY_A, USER_A, settings({
        entities: [ENTITY("books")] }))).rejects.toThrow(
        /ENTITY_FIELD_LOCKED/);
      await expect(apply(COMPANY_B, USER_B, settings({ entities: [
        { ...ENTITY(), fiscalYearStart: null }] })))
        .rejects.toThrow(/FISCAL_YEAR_REQUIRED/);
    });

  it("export codes are versioned and only change when the value does",
    async () => {
      const ext = (v: string) => settings({ entities: [{ ...ENTITY(),
        extMap: { "6410": { "client-gl": v } } }] });
      const versions = async () => (await admin.query<{ version: number;
        ext_code: string }>(
        `SELECT version, ext_code FROM ledger_ext_map WHERE company_id = $1
         ORDER BY version`, [COMPANY_A]));
      await apply(COMPANY_A, USER_A, ext("GL-100"));
      await apply(COMPANY_A, USER_A, ext("GL-100"));
      expect(await versions()).toEqual([{ version: 1,
        ext_code: "GL-100" }]);
      await apply(COMPANY_A, USER_A, ext("GL-200"));
      expect(await versions()).toEqual([
        { version: 1, ext_code: "GL-100" },
        { version: 2, ext_code: "GL-200" }]);
    });

  it("a pack round trip: export, apply to a fresh company, same chart",
    async () => {
      const base = settings({ chartTemplate: "insurer", entities: [{
        ...ENTITY(), extMap: { "6410": { "client-gl": "GL-100" } } }] });
      await apply(COMPANY_A, USER_A, base);
      const exported = await withTenant(db, { companyId: COMPANY_A,
        userId: USER_A }, (tx) => exportFinanceSettings(tx, COMPANY_A,
        FINANCE_DEFAULTS.base));
      expect(exported.chartTemplate).toBe("insurer");
      expect(exported.entities).toEqual(base.entities);
      await apply(COMPANY_B, USER_B, exported);
      expect(await chart(COMPANY_B)).toEqual(await chart(COMPANY_A));
      const back = await withTenant(db, { companyId: COMPANY_B,
        userId: USER_B }, (tx) => exportFinanceSettings(tx, COMPANY_B,
        FINANCE_DEFAULTS.base));
      expect(back).toEqual(exported);
    });

  it("the seeded entity id helper matches the company", () => {
    expect(entityOf(COMPANY_A)).toBe(ledgerRowId(COMPANY_A, "e5"));
  });
}
