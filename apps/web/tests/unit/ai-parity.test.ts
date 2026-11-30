import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { maskAmountsText } from "@payroll/ai";
import { maskMoney } from "../../src/ui/maskText";
import { ALL_AREAS } from "../../src/nav/areas";

const root = resolve(dirname(fileURLToPath(import.meta.url)),
  "../../../..");
const read = (p: string) => readFileSync(resolve(root, p), "utf8");

const CORPUS = [
  "Net pay AED 12,345.67 this month", "AED 5000", "5000 AED",
  "12,345.67 AED paid", "Basic 8,000.00", "Total 1,234,567.89",
  "AED 1,500", "AED1500", "1500.5 dirhams", "salary 25000",
  "المبلغ ١٢٬٣٤٥٫٦٧ درهم", "الراتب ٥٠٠٠", "درهم ١٥٠٠٫٥٠",
  "AED ١٢٣٤", "۱۲۳۴۵ AED", "Paid on 2026-10-31", "Due 31/10/2026",
  "31 October 2026", "October 2026", "in 2026", "year 2025",
  "3 days left", "21 days of annual leave", "5 working days",
  "Rate 5%", "Pension 12.5% of basic", "Cap 50 percent",
  "Code 2110 Salaries payable", "Ticket INV-2026-0042",
  "Emp emp-012 asked", "Call 02 123 4567", "Floor 12 room 304",
  "Page 3 of 10", "Version 1.2.3", "10 people in 2 teams",
  "He earns 7,500 a month", "Allowance of 1,200.50 AED",
  "Overtime 3.5 hours at 1.25", "Loan balance AED 20,000",
  "Gratuity AED 41,666.67 due", "Between 1,000 and 2,000",
  "No numbers here at all", "", "AED", "AED only", "1,2,3",
  "Total: AED 0.00", "AED 99", "Deposit 100 fils", "9,999,999.99 AED",
];

describe("maskAmountsText equals the web maskMoney", () => {
  it("has a corpus of at least 40 strings", () => {
    expect(CORPUS.length).toBeGreaterThanOrEqual(40);
  });
  it("gives the same text on every string", () => {
    const diff = CORPUS.filter((s) => maskAmountsText(s) !== maskMoney(s))
      .map((s) => `${JSON.stringify(s)} -> ai ` +
        `${JSON.stringify(maskAmountsText(s))} / web ` +
        `${JSON.stringify(maskMoney(s))}`);
    expect(diff).toEqual([]);
  });
});

interface CatalogueEntry { id: string; roles?: string[] }

describe("the MCP report catalogue follows the web areas", () => {
  const raw: unknown = JSON.parse(
    read("packages/mcp/src/report-catalogue.json"));
  const entries = (Array.isArray(raw) ? raw
    : (raw as { reports: unknown[] }).reports) as CatalogueEntry[];

  it("lists reports", () => {
    expect(entries.length).toBeGreaterThan(0);
  });
  it("every id is a reports area and the roles are allowed", () => {
    for (const e of entries) {
      const area = ALL_AREAS.find((a) => a.id === e.id);
      expect(area, e.id).toBeDefined();
      expect(area!.section, e.id).toBe("reports");
      for (const r of e.roles ?? []) {
        expect(["hr", "gm"], `${e.id} ${r}`).toContain(r);
        expect(area!.roles ?? [], `${e.id} ${r}`).toContain(r);
      }
    }
  });
});

describe("the MCP package stays out of the web", () => {
  it("directory fields never list identifiers or pay", () => {
    const text = read("packages/mcp/src/contract.ts");
    const at = text.indexOf("export const DIRECTORY_FIELDS");
    const block = text.slice(at, text.indexOf("};", at));
    expect(at).toBeGreaterThan(-1);
    expect(block).toContain("employee");
    expect(block).not.toMatch(
      /emiratesId|iban|salary|basic|allowance|passport|labour/i);
  });
  it("apps/web does not depend on @payroll/mcp", () => {
    const pkg = JSON.parse(read("apps/web/package.json")) as
      Record<string, Record<string, string> | undefined>;
    for (const k of ["dependencies", "devDependencies",
      "peerDependencies", "optionalDependencies"]) {
      expect(Object.keys(pkg[k] ?? {}), k).not.toContain("@payroll/mcp");
    }
  });
});
