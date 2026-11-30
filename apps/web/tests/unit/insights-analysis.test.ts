import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain/types";
import { AREAS_ANALYSIS } from "../../src/insights/areas-analysis";
import { acquisitionOf, addDays, campaignsOf, compareOf, contentOf,
  funnelOf, periodRange, type Preset } from "../../src/insights/calc-deep";
import { demoSocial, demoWebsite } from "../../src/insights/demoData";
import { analysisDoc } from "../../src/insights/docs-deep";
import { explainAcquisition, explainCampaigns, explainCompare,
  explainContent, explainFunnel, TOTAL_KEY, signed }
  from "../../src/insights/explain-deep";
import { PLATFORMS, TRAFFIC_SOURCES, type SocRow, type WebRow }
  from "../../src/insights/model";
import { say } from "../../src/insights/words";
import { WORDS_ANALYSIS } from "../../src/insights/words-analysis";

const day = fc.integer({ min: 0, max: 100 }).map((d) => addDays(
  "2026-09-01", d));
const web = fc.record({
  date: day, source: fc.constantFrom(...TRAFFIC_SOURCES),
  page: fc.constantFrom("/", "/careers", "/careers/a", "/about"),
  visits: fc.integer({ min: 0, max: 5000 }),
  unique: fc.integer({ min: 0, max: 5000 }),
  device: fc.constant("mobile"), country: fc.constant("AE"),
  campaign: fc.constantFrom("", "x", "y"),
  conversions: fc.integer({ min: 0, max: 50 }),
}).map((r): WebRow => ({ ...r, unique: Math.min(r.unique, r.visits) }));
const soc = fc.record({
  date: day, platform: fc.constantFrom(...PLATFORMS),
  followers: fc.option(fc.integer({ min: 0, max: 9000 }), { nil: null }),
  posts: fc.integer({ min: 0, max: 3 }),
  reach: fc.integer({ min: 0, max: 9000 }),
  engagements: fc.integer({ min: 0, max: 9000 }),
  post: fc.constantFrom("", "Hi"),
  spendFils: fc.option(fc.integer({ min: 0, max: 999 }), { nil: null }),
  campaign: fc.constantFrom("", "x", "z"),
}).map((r): SocRow => ({ ...r,
  engagements: Math.min(r.engagements, r.reach) }));

describe("acquisition", () => {
  it("adds up to the rows and the shares to one", () => {
    fc.assert(fc.property(fc.array(web, { minLength: 1, maxLength: 60 }),
      fc.constantFrom<Preset>("all", "4w", "lw"), (rows, pd) => {
        const c = acquisitionOf(rows, pd);
        const cur = rows.filter((r) => c.a !== null &&
          r.date >= c.a.from && r.date <= c.a.to);
        const v = cur.reduce((n, r) => n + r.visits, 0);
        expect(c.visits).toBe(v);
        expect(c.sources.reduce((n, x) => n + x.visits, 0)).toBe(v);
        expect(c.sources.reduce((n, x) => n + x.unique, 0)).toBe(c.unique);
        if (v > 0) {
          const t = c.sources.reduce((n, x) => n + x.share, 0);
          expect(Math.abs(t - 1)).toBeLessThan(1e-9);
        }
        for (const x of c.sources) {
          expect(Number.isNaN(x.share)).toBe(false);
          expect(x.changePct === null || Number.isFinite(x.changePct))
            .toBe(true);
        }
      }));
  });

  it("says not enough earlier data rather than nought", () => {
    const rows = demoWebsite().slice(0, 12);
    for (const pd of ["4w", "lw", "all"] as const) {
      const c = acquisitionOf(rows, pd);
      if (!c.enough) {
        expect(c.prevVisits).toBeNull();
        expect(c.change).toBeNull();
        expect(c.sources.every((x) => x.change === null)).toBe(true);
      }
    }
    const full = acquisitionOf(demoWebsite(), "lw");
    expect(full.enough).toBe(true);
    expect(full.change).toBe(full.visits - (full.prevVisits ?? 0));
  });

  it("has no applications when no row has a conversions figure", () => {
    const rows = demoWebsite().map(({ conversions: _c, ...r }) => r);
    const c = acquisitionOf(rows, "all");
    expect(c.applications).toBeNull();
    expect(c.convRate).toBeNull();
    expect(c.sources.every((x) => x.convRate === null)).toBe(true);
  });
});

describe("periods", () => {
  it("never overlap, and end on the last day in the data", () => {
    fc.assert(fc.property(fc.array(day.map((date) => ({ date })),
      { minLength: 1, maxLength: 40 }), fc.constantFrom<Preset>("lw",
      "4w"), (rows, pd) => {
      const p = periodRange(rows, pd);
      const last = rows.map((r) => r.date).sort().pop();
      expect(p.a?.to).toBe(last);
      expect((p.b?.to ?? "") < (p.a?.from ?? "")).toBe(true);
      expect(addDays(p.b?.to ?? "", 1)).toBe(p.a?.from);
    }));
  });

  it("gives empty results for empty data", () => {
    expect(periodRange([], "lw")).toEqual({ a: null, b: null,
      enough: false });
    expect(acquisitionOf([], "all").empty).toBe(true);
    expect(campaignsOf([], []).empty).toBe(true);
    expect(funnelOf([], []).empty).toBe(true);
    expect(contentOf([], [], "all", "reach").pages).toEqual([]);
    expect(compareOf([], [], "lw").web.metrics).toEqual([]);
  });
});

describe("campaigns, funnel, content and compare", () => {
  it("campaign lines add up to the totals", () => {
    fc.assert(fc.property(fc.array(web, { maxLength: 40 }),
      fc.array(soc, { maxLength: 40 }), (w, s) => {
        const c = campaignsOf(w, s);
        const t = c.total;
        expect(c.lines.reduce((n, x) => n + x.visits, 0)).toBe(t.visits);
        expect(c.lines.reduce((n, x) => n + x.reach, 0)).toBe(t.reach);
        expect(c.lines.reduce((n, x) => n + x.spendFils, 0))
          .toBe(t.spendFils);
        expect(c.lines.reduce((n, x) => n + (x.applications ?? 0), 0))
          .toBe(t.applications ?? 0);
      }));
  });

  it("groups lines with no campaign last", () => {
    const c = campaignsOf(demoWebsite(), demoSocial());
    expect(c.lines.some((x) => x.key === "")).toBe(true);
    expect(c.lines[c.lines.length - 1]?.key).toBe("");
  });

  it("funnel steps never grow and a missing step is null", () => {
    const f = funnelOf(demoWebsite(), demoSocial());
    const n = f.web.map((x) => x.count ?? 0);
    expect(n[0]).toBeGreaterThanOrEqual(n[1] ?? 0);
    expect(n[1]).toBeGreaterThanOrEqual(n[2] ?? 0);
    const bare = funnelOf(demoWebsite().map(({ conversions: _c, ...r }) =>
      r), []);
    expect(bare.web[3]?.count).toBeNull();
    expect(bare.web[3]?.stepRate).toBeNull();
    expect(bare.social).toEqual([]);
  });

  it("filters and sorts the posts", () => {
    const rows = demoSocial();
    const all = contentOf([], rows, "all", "engagements").posts;
    const li = contentOf([], rows, "linkedin", "reach").posts;
    expect(li.every((p) => p.platform === "linkedin")).toBe(true);
    expect(li.length).toBeLessThanOrEqual(all.length);
    for (let i = 1; i < all.length; i++) {
      expect(all[i - 1]!.engagements).toBeGreaterThanOrEqual(
        all[i]!.engagements);
    }
  });

  it("compares two periods with a null percent when B is nought", () => {
    const c = compareOf(demoWebsite(), demoSocial(), "4w");
    expect(c.web.enough).toBe(true);
    const v = c.web.metrics.find((m) => m.key === "visits")!;
    expect(v.change).toBe((v.a ?? 0) - (v.b ?? 0));
    const zero = compareOf([{ ...demoWebsite()[0]!, date: "2026-10-30",
      visits: 10, unique: 5 }], [], "lw");
    for (const m of zero.web.metrics) expect(m.pct).toBeNull();
    expect(signed(-3, "en")).toBe("−3");
  });
});

describe("the explain drawers", () => {
  const w = demoWebsite();
  const s = demoSocial();
  it("pass the contract, in both languages", () => {
    for (const lang of ["en", "ar"] as const) {
      const x = { source: "Demo", lang };
      const list = [
        ...["total:visits", "total:unique", "total:apps", "total:rate",
          "total:change", "total:pct", "visits:search", "unique:search",
          "share:search", "apps:search", "rate:search", "change:search",
          "pct:search"].map((id) => [id, explainAcquisition(id, w, "lw",
          x)] as const),
        ...["visits:", "unique:linkedin-hiring", "apps:", "rate:",
          "posts:linkedin-hiring", "reach:", "eng:", "srate:", "spend:",
          `visits:${TOTAL_KEY}`, `spend:${TOTAL_KEY}`].map((id) =>
          [id, explainCampaigns(id, w, s, x)] as const),
        ...["step:visits", "step:careers", "step:job", "step:apps",
          "rate:job", "drop:careers", "ss:reach", "ss:gain", "sr:eng",
          "sr:gain"].map((id) => [id, explainFunnel(id, w, s, x)] as const),
        ...["visits:/careers", "share:/", "apps:/careers/hr-officer",
          "rate:/careers/hr-officer", "preach:0", "peng:0", "prate:0"]
          .map((id) => [id, explainContent(id, w, s, "all", "reach", x)] as
            const),
        ...["visits", "unique", "apps", "reach", "eng", "rate", "posts",
          "gain"].flatMap((k) => ["a", "b", "change", "pct"].map((c) =>
          [`${k}:${c}`, explainCompare(`${k}:${c}`, w, s, "4w", x)] as
            const))];
      for (const [id, e] of list) {
        expect([id, e === undefined]).toEqual([id, false]);
        expect([id, contractProblems(e!)]).toEqual([id, []]);
      }
    }
  });

  it("explains a figure that is not computed, with the reason", () => {
    const bare = w.map(({ conversions: _c, ...r }) => r);
    const e = explainAcquisition("apps:search", bare, "all",
      { source: "x", lang: "en" });
    expect(e?.result.value).toEqual({ kind: "text",
      text: "Not computed" });
    expect(contractProblems(e!)).toEqual([]);
    expect(explainAcquisition("change:search", w, "all",
      { source: "x", lang: "en" })?.steps[0]?.text).toMatch(/previous period/);
  });
});

describe("the words and the documents", () => {
  it("have both languages with the same placeholders", () => {
    const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
      .map((m) => m[1] ?? "").sort();
    for (const [k, [en, ar]] of Object.entries(WORDS_ANALYSIS)) {
      expect([k, en.trim() === "" || ar.trim() === ""])
        .toEqual([k, false]);
      expect([k, holes(ar)]).toEqual([k, holes(en)]);
      expect(k.startsWith("a.")).toBe(true);
    }
  });

  it("list five live areas that open an analysis route", () => {
    expect(AREAS_ANALYSIS.map((a) => a.id)).toEqual(["insights.acquisition",
      "insights.campaigns", "insights.funnel", "insights.content",
      "insights.compare"]);
    for (const a of AREAS_ANALYSIS) {
      expect(a.status).toBe("live");
      expect(a.label.ar).toMatch(/[؀-ۿ]/);
    }
  });

  it("build a report for every tab in both languages, with the demo " +
    "label and spend declared as money", () => {
    const rows = { web: demoWebsite(), soc: demoSocial() };
    for (const lang of ["en", "ar"] as const) {
      for (const tab of ["acquisition", "campaigns", "funnel", "content",
        "compare", "nonsense"]) {
        const d = analysisDoc(tab, { pd: "4w", pf: "linkedin" }, rows,
          { source: "Demo source", owner: "demo", demo: true, lang });
        expect(d.kind).toBe("report");
        expect(d.lang).toBe(lang);
        expect(JSON.stringify(d.meta)).toContain(say(lang, "d.demo"));
        expect(d.sections.length).toBeGreaterThan(0);
        if (tab === "campaigns") {
          const t = d.sections[0]?.table;
          expect(t?.money).toEqual([9]);
          expect(t?.columns.length).toBe(10);
        }
      }
    }
    const nospend = analysisDoc("campaigns", {}, rows, { source: "x",
      owner: "o", demo: false, lang: "en", spend: false });
    expect(nospend.sections[0]?.table?.columns.length).toBe(9);
    expect(JSON.stringify(nospend.meta)).not.toContain("Demo data");
    const empty = analysisDoc("funnel", {}, { web: [], soc: [] }, {
      source: "x", owner: "o", demo: false, lang: "en" });
    expect(empty.kind).toBe("report");
  });
});
