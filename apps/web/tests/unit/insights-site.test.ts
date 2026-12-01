import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain/types";
import { applicationsOf, siteOf, windowsOf }
  from "../../src/insights/calc-site";
import { demoWebsite } from "../../src/insights/demoData";
import { siteDoc } from "../../src/insights/docs-site";
import { explainSite } from "../../src/insights/explain-site";
import { TRAFFIC_SOURCES, type WebRow } from "../../src/insights/model";
import { readingsOf, siteReadings } from "../../src/insights/readings-site";
import { WORDS } from "../../src/insights/words";
import { WORDS_SITE } from "../../src/insights/words-site";

const addDays = (iso: string, d: number): string => new Date(
  Date.parse(`${iso}T00:00:00Z`) + d * 86400000).toISOString().slice(0, 10);
const row = fc.record({
  date: fc.integer({ min: 0, max: 100 }).map((d) =>
    addDays("2026-09-01", d)),
  source: fc.constantFrom(...TRAFFIC_SOURCES),
  page: fc.constantFrom("/", "/careers", "/careers/a", "/about"),
  visits: fc.integer({ min: 0, max: 5000 }),
  unique: fc.integer({ min: 0, max: 5000 }),
  device: fc.constantFrom("mobile", "desktop"), country: fc.constant("AE"),
  conversions: fc.option(fc.integer({ min: 0, max: 50 }), { nil: undefined }),
}).map((r): WebRow => {
  const { conversions, ...rest } = r;
  return { ...rest, unique: Math.min(r.unique, r.visits),
    ...(conversions === undefined ? {} : { conversions }) };
});
const demo = demoWebsite();
const w = { source: "Demo source", lang: "en" as const };

describe("siteOf", () => {
  it("totals equal the sums of the rows and of each table", () => {
    fc.assert(fc.property(fc.array(row, { minLength: 1, maxLength: 60 }),
      (rows) => {
        const c = siteOf(rows);
        const v = rows.reduce((n, r) => n + r.visits, 0);
        expect(c.visits).toBe(v);
        expect(c.unique).toBe(rows.reduce((n, r) => n + r.unique, 0));
        for (const t of [c.sources, c.devices]) {
          expect(t.reduce((n, x) => n + x.count, 0)).toBe(v);
        }
        expect(c.weeks.reduce((n, x) => n + x.visits, 0)).toBe(v);
        const a = rows.reduce((n, r) => n + (r.conversions ?? 0), 0);
        expect(c.applications).toBe(applicationsOf(rows));
        if (c.applications !== null) {
          expect(c.applications).toBe(a);
          expect(c.sources.reduce((n, x) => n + (x.applications ?? 0), 0))
            .toBe(a);
        }
      }));
  });

  it("is empty for no rows", () => {
    const c = siteOf([]);
    expect(c.empty).toBe(true);
    expect(c.applications).toBeNull();
    expect(siteReadings(c, "en")).toEqual([]);
    expect(explainSite("apps", [], w)).toBeUndefined();
  });

  it("gives null, never 0, for applications nobody reported", () => {
    const bare = demo.map(({ conversions: _c, ...r }) => r);
    const c = siteOf(bare);
    expect(c.applications).toBeNull();
    expect(c.applicationsRate).toBeNull();
    expect(c.trend.applications).toBeNull();
    expect(c.topConverting).toEqual([]);
    expect(c.sources.every((x) => x.applications === null)).toBe(true);
    const zero = siteOf(bare.map((r) => ({ ...r, conversions: 0 })));
    expect(zero.applications).toBe(0);
    expect(zero.trend.applications).toBeNull();
  });

  it("compares the last 28 days with the 28 before", () => {
    const c = siteOf(demo);
    const win = windowsOf(demo)!;
    expect(win.cur).toEqual({ from: "2026-09-28", to: "2026-10-25" });
    expect(win.prev).toEqual({ from: "2026-08-31", to: "2026-09-27" });
    const sum = (a: string, z: string): number => demo.filter((r) =>
      r.date >= a && r.date <= z).reduce((n, r) => n + r.visits, 0);
    expect(c.trend.visits).toBeCloseTo(
      sum(win.cur.from, win.cur.to) / sum(win.prev.from, win.prev.to) - 1,
      10);
    // Less than 56 days of data: not enough earlier data.
    const short = siteOf(demo.filter((r) => r.date >= "2026-10-05"));
    expect(short.trend).toEqual({ visits: null, applications: null });
  });

  it("lists the converting pages, most first", () => {
    const c = siteOf(demo);
    expect(c.topConverting.length).toBeGreaterThan(0);
    expect(c.topConverting.every((x) => x.key.startsWith("/careers/")))
      .toBe(true);
    const a = c.topConverting.map((x) => x.applications ?? 0);
    expect([...a].sort((x, y) => y - x)).toEqual(a);
  });
});

describe("the readings", () => {
  it("are plain sentences in both languages for the demo", () => {
    const c = siteOf(demo);
    const en = siteReadings(c, "en");
    const ar = siteReadings(c, "ar");
    expect(en).toHaveLength(4);
    expect(ar).toHaveLength(4);
    expect(en[0]).toMatch(/^Search is your biggest source: \d+% of visits\.$/);
    expect(en[1]).toMatch(/was read the most: [\d.]+[kKM]? visits\.$/);
    expect(en[2]).toMatch(/^Applications are (up|down) \d+% on the month/);
    expect(en[3]).toBe("Most visits come on mobile.");
    for (const t of ar) expect(t).toMatch(/[؀-ۿ]/);
    for (const t of [...en, ...ar]) expect(t).not.toMatch(/\{\w+\}/);
  });

  it("leave out a sentence whose figure is not computed", () => {
    const c = siteOf(demo.filter((r) => r.date >= "2026-10-05"));
    const ids = readingsOf(c, "en").map((x) => x.id);
    expect(ids).not.toContain("trend");
    expect(ids).toContain("source");
  });
});

describe("the explanations", () => {
  it("open for every figure and pass the contract", () => {
    const keys = ["visits", "unique", "apps", "apps:rate", "visits:trend",
      "apps:trend", "source-apps:search", "page-apps:/careers/accountant",
      "read:source", "read:page", "read:trend", "read:device",
      "source:search", "page:/careers", "device:mobile", "country:AE"];
    for (const lang of ["en", "ar"] as const) {
      for (const id of keys) {
        const e = explainSite(id, demo, { source: "Demo source", lang });
        expect([id, e === undefined]).toEqual([id, false]);
        expect([id, contractProblems(e!)]).toEqual([id, []]);
      }
    }
  });

  it("say why a figure is not computed", () => {
    const bare = demo.map(({ conversions: _c, ...r }) => r);
    const e = explainSite("apps", bare, w)!;
    expect(e.result.value).toEqual({ kind: "text", text: "Not computed" });
    expect(contractProblems(e)).toEqual([]);
    const short = demo.filter((r) => r.date >= "2026-10-05");
    const t = explainSite("visits:trend", short, w)!;
    expect(contractProblems(t)).toEqual([]);
    expect(t.steps[0]?.text).toMatch(/full 28 days/);
  });

  it("add applications up to the figure on screen", () => {
    fc.assert(fc.property(fc.array(row, { minLength: 1, maxLength: 40 }),
      (rows) => {
        const c = siteOf(rows);
        const e = explainSite("apps", rows, w)!;
        expect(contractProblems(e)).toEqual([]);
        if (c.applications !== null) {
          expect(e.result.value).toMatchObject({ kind: "count",
            n: c.applications });
        }
      }));
  });
});

describe("the report and the words", () => {
  it("builds a PDF doc in both languages with the Demo label", () => {
    const c = siteOf(demo);
    for (const lang of ["en", "ar"] as const) {
      const d = siteDoc(c, { lang, source: "Demo source",
        owner: "demo-company-account", demo: true });
      expect(d.kind).toBe("report");
      expect(d.lang).toBe(lang);
      const first = d.meta?.[0]?.[1];
      expect(String(first)).toContain(lang === "en"
        ? "Demo data, fictional" : "بيانات تجريبية وهمية");
      expect(d.sections.length).toBeGreaterThanOrEqual(5);
      expect(d.sections.at(-1)?.paragraphs).toHaveLength(4);
    }
  });

  it("shows Not given for applications nobody reported", () => {
    const bare = demo.map(({ conversions: _c, ...r }) => r);
    const d = siteDoc(siteOf(bare), { lang: "en", source: "x",
      owner: "o", demo: true });
    expect(JSON.stringify(d)).toContain("Not given");
  });

  it("has en and ar for every key, same holes, ws. prefix, unique", () => {
    const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
      .map((m) => m[1] ?? "").sort();
    for (const [k, [en, ar]] of Object.entries(WORDS_SITE)) {
      expect(k.startsWith("ws.")).toBe(true);
      expect([k, en.trim() === "", ar.trim() === ""])
        .toEqual([k, false, false]);
      expect([k, holes(ar)]).toEqual([k, holes(en)]);
      if (/\p{L}/u.test(ar.replace(/\{\w+\}/g, ""))) {
        expect(/[؀-ۿ]/.test(ar)).toBe(true);
      }
      expect(WORDS[k as keyof typeof WORDS]).toBe(
        WORDS_SITE[k as keyof typeof WORDS_SITE]);
      expect(en).not.toMatch(/approv|keka/i);
    }
  });
});
