import { describe, expect, it } from "vitest";
import { toCsv } from "../../src/lib/csv";
import { pensionView, type PensionInputs } from "../../src/pension/model";
import { runOfTenant } from "../../src/pension/source";
import { gccPdfSections, gccTable, pensionTable }
  from "../../src/reports/pension/tables";
import { AR, EN } from "../../src/reports/pension/words";

const BANNED = /\b(compliant|approved|certified|guaranteed)\b/i;
const run = runOfTenant();
// A constructed run: the sample company has no GCC national, so the
// first people are treated as GCC nationals through the model's rows.
const make = (computePension: boolean, home: string | null) => {
  const x: PensionInputs = { settings: { computePension,
    difcEmployer: false }, emirateOf: () => "DU", cohortOf: () => null,
  homeCountryOf: () => home };
  const v = pensionView(run.people, run.year, run.month, x);
  return v;
};
const asGcc = (v: ReturnType<typeof make>) => ({ ...v,
  rows: v.rows.map((r, i) => (i < 2 ? { ...r, gccNational: true } : r)) });

describe("GCC section of the pension report", () => {
  it("is absent when off or when no GCC national is on the run", () => {
    expect(gccTable(make(false, "OM"), "en").off).toBe(true);
    const none = gccTable(make(true, "OM"), "en");
    expect(none.off).toBe(true);
    expect(gccPdfSections(none, "en")).toEqual([]);
  });

  it("lists each GCC national with home country and a reason", () => {
    const t = gccTable(asGcc(make(true, null)), "en");
    expect(t.off).toBe(false);
    expect(t.rows).toHaveLength(2);
    for (const r of t.rows) {
      expect(r[1]).toBe(EN["g.homeNone"]);
      expect(String(r[2])).toMatch(/^Not computed/);
      expect(r.slice(3)).toEqual(["-", "-"]);
    }
    expect(t.computed).toBe(0);
    expect(t.note).toMatch(/2 not computed/);
  });

  it("totals equal the sum of computed rows, apart from the UAE ones",
    () => {
      const v = asGcc(make(true, "OM"));
      const before = pensionTable(make(true, "OM"), "en");
      const t = gccTable(v, "en");
      const sum = (j: number): bigint => t.rows.reduce<bigint>((n, r) => {
        const c = r[j];
        return typeof c === "object" ? n + c.fils : n;
      }, 0n);
      expect(sum(3)).toBe(v.totals.gccEmployee);
      expect(sum(4)).toBe(v.totals.gccEmployer);
      expect(pensionTable(v, "en").rows).toEqual(before.rows);
      expect(pensionTable(v, "en").total).toEqual(before.total);
    });

  it("builds a CSV and PDF sections from the same rows", () => {
    const t = gccTable(asGcc(make(true, "OM")), "en");
    const csv = toCsv([t.columns.map((c) => c.label), ...t.rows, t.total]);
    expect(csv.split("\n")[0]).toContain("Home country");
    const [s] = gccPdfSections(t, "en");
    expect(s?.table?.rows).toBe(t.rows);
    expect(s?.table?.total).toBe(t.total);
  });

  it("words match in both languages and claim no acceptance", () => {
    const en: Record<string, string> = EN;
    const ar: Record<string, string> = AR;
    const holes = (x: string) => [...x.matchAll(/\{(\w+)\}/g)]
      .map((m) => m[1]).sort();
    for (const k of Object.keys(en).filter((x) => x.startsWith("g."))) {
      expect([k, holes(ar[k] ?? "")]).toEqual([k, holes(en[k] ?? "")]);
      expect(en[k]).not.toMatch(BANNED);
    }
  });
});
