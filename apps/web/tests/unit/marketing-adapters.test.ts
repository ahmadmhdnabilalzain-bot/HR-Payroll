import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  PERF_ADAPTERS, adapterOf, adaptersOf, changeBp, latest, readAdapter,
  total, weekStarts, type PerfReading,
} from "../../src/marketing/adapters";
import { PLATFORMS } from "../../src/marketing/model";

const DAY = "2026-10-27";
const DIR = join(import.meta.dirname, "..", "..", "src", "marketing");

describe("demo performance adapters", () => {
  it("is deterministic for the same id and day", () => {
    for (const a of PERF_ADAPTERS) {
      expect(readAdapter(a.id, DAY)).toEqual(readAdapter(a.id, DAY));
    }
  });

  it("differs between ids and between days", () => {
    const [a, b] = [readAdapter("demo-x", DAY)!,
      readAdapter("demo-youtube", DAY)!];
    expect(a.series).not.toEqual(b.series);
    expect(readAdapter("demo-x", DAY)!.weeks)
      .not.toEqual(readAdapter("demo-x", "2026-11-03")!.weeks);
  });

  it("has eight weeks, oldest first, ending on the day", () => {
    const r = readAdapter("demo-site", DAY)!;
    expect(r.weeks).toHaveLength(8);
    expect(r.weeks.at(-1)).toBe(DAY);
    expect(weekStarts(DAY)).toEqual(r.weeks);
    for (const v of Object.values(r.series)) expect(v).toHaveLength(8);
  });

  it("unknown id is null", () => {
    expect(readAdapter("demo-nope", DAY)).toBeNull();
    expect(adapterOf("demo-nope")).toBeUndefined();
  });

  it("every adapter has a family, a category, both labels, demo mode", () => {
    for (const a of PERF_ADAPTERS) {
      expect(a.family, a.id).toBeTruthy();
      expect(["social", "search", "ai"]).toContain(a.category);
      expect(a.label && a.labelAr, a.id).toBeTruthy();
      expect(a.mode).toBe("demo");
    }
    expect(adaptersOf("social")).toHaveLength(7);
    expect(adaptersOf("search").length).toBeGreaterThan(0);
    expect(adaptersOf("ai").length).toBeGreaterThan(0);
  });

  it("covers all 7 platforms of LEDGER 24ea", () => {
    expect([...PLATFORMS].sort()).toEqual(["facebook", "instagram",
      "linkedin", "snapchat", "tiktok", "x", "youtube"]);
    for (const p of PLATFORMS) {
      expect(PERF_ADAPTERS.find((a) => a.platform === p)?.id)
        .toBe(`demo-${p}`);
    }
  });

  it("readings have items or checks per family", () => {
    expect(readAdapter("demo-ai-ready", DAY)!.checks.length).toBe(8);
    expect(readAdapter("demo-seo", DAY)!.items.length).toBeGreaterThan(0);
  });

  it("changeBp is null on a zero base, else basis points", () => {
    const r = (s: number[]): PerfReading => ({ adapterId: "x", weeks: [],
      series: { m: s }, items: [], checks: [] });
    expect(changeBp(r([0, 5, 9]), "m")).toBeNull();
    expect(changeBp(r([100, 150]), "m")).toBe(5000);
    expect(changeBp(r([200, 100]), "m")).toBe(-5000);
    expect(changeBp(r([]), "missing")).toBeNull();
    expect(total(r([1, 2, 3]), "m", 2)).toBe(5);
    expect(latest(r([1, 2, 3]), "m")).toBe(3);
  });
});

describe("no credential is ever asked for", () => {
  const files = readdirSync(DIR).filter((f) => /\.tsx?$/.test(f));
  const WORDS = /(token|password|passwd|secret|api[-_ ]?key|apikey)/i;

  it("scans a real number of files", () => {
    expect(files.length).toBeGreaterThan(20);
  });

  it("no input is named or typed as a credential", () => {
    for (const f of files) {
      const src = readFileSync(join(DIR, f), "utf8");
      const named = new RegExp("\\b(name|id|autoComplete|type|htmlFor)=" +
        "[\"'{`]+\\s*([^\"'`}]*)", "g");
      for (const m of src.matchAll(named)) {
        expect(WORDS.test(m[2]!), `${f}: ${m[0]}`).toBe(false);
      }
      expect(/type=["']password["']/.test(src), f).toBe(false);
    }
  });

  it("adapters.ts and the model have no credential field", () => {
    for (const f of ["adapters.ts", "model.ts", "actions.ts"]) {
      const src = readFileSync(join(DIR, f), "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "");
      expect(src.match(WORDS), f).toBeNull();
    }
  });
});
