import { readFileSync } from "node:fs";
import { join } from "node:path";
import { EXPENSE_MAP_DEFS } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { MIGRATIONS_DIR } from "../src/db/migrate";

/**
 * Migration 2121 carries the 15 expense accounts as data. It must say
 * what `accounts.json` (the authority) says, and cover every account the
 * claim map starts a category on; a file edit that drifts fails here.
 */
interface JsonAccount {
  code: string;
  name: string;
  nameAr: string;
  type: string;
  ctTag: string | null;
  modes: string[];
  class: string;
}

const CHART = (JSON.parse(readFileSync(join(import.meta.dirname, "..",
  "src", "ledger", "templates", "accounts.json"), "utf8")) as
  { accounts: JsonAccount[] }).accounts;

const SQL = readFileSync(join(MIGRATIONS_DIR, "2121_expense_chart_topup.sql"),
  "utf8");

const ROW = /\(\s*'(\d{4})',\s*'([^']*)',\s*'([^']*)',\s*'([^']*)'\s*\)/g;
const ROWS = [...SQL.matchAll(ROW)].map((m) => ({ code: m[1]!,
  name: m[2]!, nameAr: m[3]!, ctTag: m[4]! }));

describe("the expense chart top-up migration", () => {
  it("lists the 15 accounts of the claim map's new codes", () => {
    expect(ROWS.map((r) => r.code)).toEqual(["5330", "6250", "6260", "6520",
      "6530", "6540", "6550", "6610", "6620", "6630", "6640", "6650", "6660",
      "6670", "6690"]);
  });

  it("states each account as accounts.json does", () => {
    for (const r of ROWS) {
      const a = CHART.find((x) => x.code === r.code)!;
      expect(a, r.code).toBeDefined();
      expect(r, r.code).toEqual({ code: a.code, name: a.name,
        nameAr: a.nameAr, ctTag: a.ctTag });
      expect([a.type, a.class, a.modes], r.code)
        .toEqual(["expense", "normal", ["sub-ledger", "books"]]);
    }
  });

  it("covers every account the map starts a category on, or the chart " +
    "already had it before 24bn", () => {
    const had = new Set(["5410", "5430", "6110", "6120", "6210", "6220",
      "6410", "6510"]);
    for (const d of EXPENSE_MAP_DEFS) {
      expect(had.has(d.account) || ROWS.some((r) => r.code === d.account),
        d.account).toBe(true);
    }
  });

  it("never touches an existing code and never deletes", () => {
    expect(SQL).toContain("ON CONFLICT (company_id, entity_id, code) " +
      "DO NOTHING");
    expect(SQL).not.toMatch(/\b(UPDATE|DELETE)\b/i);
  });
});
