import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { hubOf, platformOf } from "../../src/insights/calc-hub";
import { demoPlatform, demoSocial } from "../../src/insights/demoData";
import { explainHub } from "../../src/insights/explain-hub";
import { platformReading, readingEntries, readingsOf }
  from "../../src/insights/readings";
import { PLATFORMS, type Platform, type SocRow }
  from "../../src/insights/model";
import { WORDS } from "../../src/insights/words";
import { WORDS_HUB } from "../../src/insights/words-hub";
import { contractProblems } from "../../src/components/explain/types";

const SEVEN: Platform[] = ["instagram", "facebook", "x", "tiktok",
  "snapchat", "youtube", "linkedin"];
const iso = (d: number): string => new Date(Date.UTC(2026, 0, 1 + d))
  .toISOString().slice(0, 10);
const row = (o: Partial<SocRow> & { date: string }): SocRow => ({
  platform: "instagram", followers: null, posts: 0, reach: 100,
  engagements: 10, post: "", spendFils: null, ...o });

const arb = fc.record({
  date: fc.integer({ min: 0, max: 200 }).map(iso),
  platform: fc.constantFrom(...PLATFORMS),
  followers: fc.option(fc.integer({ min: 0, max: 90000 }), { nil: null }),
  posts: fc.integer({ min: 0, max: 5 }),
  reach: fc.integer({ min: 0, max: 9000 }),
  engagements: fc.integer({ min: 0, max: 900 }),
  post: fc.constantFrom("", "A", "B"),
  spendFils: fc.option(fc.integer({ min: 0, max: 5000 }), { nil: null }),
  likes: fc.option(fc.integer({ min: 0, max: 50 }), { nil: undefined }),
  comments: fc.option(fc.integer({ min: 0, max: 50 }), { nil: undefined }),
  hour: fc.option(fc.integer({ min: 0, max: 23 }), { nil: undefined }),
}).map((r): SocRow => {
  const o: Record<string, unknown> = { ...r };
  for (const k of ["likes", "comments", "hour"]) {
    if (o[k] === undefined) delete o[k];
  }
  return o as unknown as SocRow;
});

const finite = (v: unknown): boolean => typeof v === "number"
  ? Number.isFinite(v) : v === null || typeof v !== "object"
    ? true : Object.values(v).every(finite);

describe("hub figures", () => {
  it("are the sums of the rows, per platform and in total", () => {
    fc.assert(fc.property(fc.array(arb, { maxLength: 60 }), (rows) => {
      const h = hubOf(rows);
      const sum = (f: (r: SocRow) => number): number =>
        rows.reduce((n, r) => n + f(r), 0);
      expect(h.total.reach).toBe(sum((r) => r.reach));
      expect(h.total.engagements).toBe(sum((r) => r.engagements));
      expect(h.total.posts).toBe(sum((r) => r.posts));
      expect(h.total.spendFils).toBe(sum((r) => r.spendFils ?? 0));
      expect(h.platforms.reduce((n, p) => n + p.reach, 0))
        .toBe(h.total.reach);
      expect(h.platforms.reduce((n, p) => n + p.engagements, 0))
        .toBe(h.total.engagements);
      expect(h.weeks.reduce((n, w) => n + w.reach, 0))
        .toBe(h.total.reach);
      expect(finite(h)).toBe(true);
      expect(h.empty).toBe(rows.length === 0);
      const b = h.total.breakdown;
      expect(b === null).toBe(rows.every((r) => r.likes === undefined &&
        r.comments === undefined));
      if (b !== null) {
        expect(b.likes).toBe(sum((r) => r.likes ?? 0));
        expect(b.comments).toBe(sum((r) => r.comments ?? 0));
      }
    }), { numRuns: 120 });
  });

  it("explain drawers add up and pass the contract for any rows", () => {
    fc.assert(fc.property(fc.array(arb, { minLength: 1, maxLength: 40 }),
      (rows) => {
        const w = { source: "S", lang: "en" as const };
        for (const id of ["followers", "growth", "posts", "reach",
          "engagements", "spend", "likes", "comments", "rate",
          "best-post", "best-hour", "most-active", "most-engaged",
          "trend"]) {
          const ex = explainHub(id, rows, w);
          if (ex !== undefined) {
            expect([id, contractProblems(ex)]).toEqual([id, []]);
          }
        }
      }), { numRuns: 60 });
  });

  it("gives nothing for no data", () => {
    const h = hubOf([]);
    expect(h.empty).toBe(true);
    expect([h.mostActive, h.mostEngaged, h.total.rate, h.total.trend,
      h.total.bestPost, h.total.bestHour, h.total.followers])
      .toEqual([null, null, null, null, null, null, null]);
    expect(readingsOf(h, "en")).toEqual([]);
    expect(explainHub("reach", [], { source: "S", lang: "en" }))
      .toBeUndefined();
  });

  it("reads followers from the first to the last reading", () => {
    const h = hubOf([row({ date: "2026-01-03", followers: 150 }),
      row({ date: "2026-01-01", followers: 100 }),
      row({ date: "2026-01-02", followers: null })]);
    const p = platformOf(h, "instagram");
    expect([p?.followers, p?.followerChange, p?.followerGrowth])
      .toEqual([150, 50, 0.5]);
    const one = hubOf([row({ date: "2026-01-01", followers: 100 })]);
    expect([one.total.followers, one.total.followerChange,
      one.total.followerGrowth]).toEqual([100, null, null]);
    const zero = hubOf([row({ date: "2026-01-01", followers: 0 }),
      row({ date: "2026-01-02", followers: 5 })]);
    expect(zero.total.followerGrowth).toBeNull();
  });

  it("keeps the breakdown null unless a row carries the split", () => {
    expect(hubOf([row({ date: "2026-01-01" })]).total.breakdown)
      .toBeNull();
    const b = hubOf([row({ date: "2026-01-01", likes: 4, shares: 1 }),
      row({ date: "2026-01-02" }),
      row({ date: "2026-01-03", platform: "x", likes: 6 })]);
    expect(platformOf(b, "instagram")?.breakdown).toEqual({ likes: 4,
      comments: 0, shares: 1, saves: 0, clicks: 0 });
    expect(b.total.breakdown?.likes).toBe(10);
    const mixed = hubOf([row({ date: "2026-01-01", likes: 4 }),
      row({ date: "2026-01-02", platform: "x" })]);
    expect(platformOf(mixed, "x")?.breakdown).toBeNull();
  });

  it("picks the best post and the earlier day on a tie", () => {
    const h = hubOf([row({ date: "2026-01-05", post: "Late", engagements: 50 }),
      row({ date: "2026-01-02", post: "Early", engagements: 50 }),
      row({ date: "2026-01-03", post: "", engagements: 900 }),
      row({ date: "2026-01-04", post: "Less", engagements: 5,
        platform: "x" })]);
    expect(h.total.bestPost?.post).toBe("Early");
    expect(h.total.bestPost?.platform).toBe("instagram");
    expect(platformOf(h, "x")?.bestPost?.post).toBe("Less");
    expect(hubOf([row({ date: "2026-01-01" })]).total.bestPost).toBeNull();
  });

  it("picks the best hour by average, ties to the earlier hour", () => {
    const h = hubOf([row({ date: "2026-01-01", hour: 19, engagements: 100 }),
      row({ date: "2026-01-02", hour: 19, engagements: 20 }),
      row({ date: "2026-01-03", hour: 8, engagements: 60 }),
      row({ date: "2026-01-04", hour: 12, engagements: 60 }),
      row({ date: "2026-01-05", engagements: 9999 })]);
    expect(h.total.bestHour).toBe(8);
    const h2 = hubOf([row({ date: "2026-01-01", hour: 19,
      engagements: 100 }), row({ date: "2026-01-02", hour: 8,
      engagements: 10 })]);
    expect(h2.total.bestHour).toBe(19);
    expect(hubOf([row({ date: "2026-01-01" })]).total.bestHour).toBeNull();
  });

  it("works the trend on the last data day, not the clock", () => {
    const days = (n: number, per: (d: number) => number): SocRow[] =>
      Array.from({ length: n }, (_, d) => row({ date: iso(d),
        engagements: per(d) }));
    const up = hubOf(days(56, (d) => d < 28 ? 10 : 15));
    expect(up.total.trend).toBeCloseTo(0.5, 10);
    const down = hubOf(days(56, (d) => d < 28 ? 20 : 10));
    expect(down.total.trend).toBeCloseTo(-0.5, 10);
    expect(hubOf(days(55, () => 10)).total.trend).toBeNull();
    expect(hubOf(days(56, (d) => d < 28 ? 0 : 10)).total.trend).toBeNull();
    expect(hubOf(days(20, () => 10)).total.trend).toBeNull();
    const shifted = hubOf(Array.from({ length: 56 }, (_, d) => row({
      date: iso(d + 400), engagements: d < 28 ? 10 : 15 })));
    expect(shifted.total.trend).not.toBeNull();
  });

  it("names the most active and most engaged platform", () => {
    const h = hubOf([row({ date: "2026-01-01", platform: "x", posts: 3,
      reach: 1000, engagements: 50 }),
    row({ date: "2026-01-01", platform: "tiktok", posts: 3, reach: 2000,
      engagements: 100 }),
    row({ date: "2026-01-01", platform: "facebook", posts: 1, reach: 100,
      engagements: 30 })]);
    expect(h.mostActive).toBe("tiktok");
    expect(h.mostEngaged).toBe("facebook");
    const tie = hubOf([row({ date: "2026-01-01", platform: "x", posts: 2,
      reach: 100, engagements: 10 }),
    row({ date: "2026-01-01", platform: "snapchat", posts: 2, reach: 100,
      engagements: 10 })]);
    expect([tie.mostActive, tie.mostEngaged]).toEqual(["snapchat",
      "snapchat"]);
    const none = hubOf([row({ date: "2026-01-01", posts: 0, reach: 0 })]);
    expect([none.mostActive, none.mostEngaged]).toEqual([null, null]);
  });
});

describe("hub readings", () => {
  const all = [...SEVEN.flatMap((p) => demoPlatform(p)), ...demoSocial()];
  const sets: [string, SocRow[]][] = [["demo", demoSocial()],
    ["all seven", all], ...SEVEN.map((p): [string, SocRow[]] =>
      [p, demoPlatform(p)])];

  it("build in English and Arabic for the demo data", () => {
    for (const [name, rows] of sets) {
      const h = hubOf(rows);
      for (const lang of ["en", "ar"] as const) {
        const lines = readingsOf(h, lang);
        expect([name, lang, lines.length > 0]).toEqual([name, lang, true]);
        for (const t of lines) {
          expect(t).not.toMatch(/\{|undefined|NaN|null/);
        }
        for (const p of h.platforms) {
          const t = platformReading(p, h, lang);
          if (t !== null) expect(t).not.toMatch(/\{|undefined|NaN|null/);
        }
      }
    }
  });

  it("say up and down correctly and nothing when not computed", () => {
    const days = (a: number, b: number): SocRow[] => Array.from(
      { length: 56 }, (_, d) => row({ date: iso(d), posts: 1,
        engagements: d < 28 ? a : b }));
    const up = readingsOf(hubOf(days(10, 12)), "en")[0] ?? "";
    expect(up).toBe("Instagram is your most engaged platform, up 20% " +
      "on the four weeks before.");
    expect(readingsOf(hubOf(days(10, 5)), "en")[0]).toMatch(/down 50%/);
    const short = hubOf([row({ date: "2026-01-01", posts: 1 })]);
    const lines = readingsOf(short, "en");
    expect(lines[0]).toBe("Instagram is your most engaged platform.");
    expect(lines.join(" ")).not.toMatch(/followers|Posts at|best post/);
    const lose = readingsOf(hubOf([row({ date: "2026-01-01",
      followers: 100 }), row({ date: "2026-01-02", followers: 80 })]),
    "en");
    expect(lose).toContain("You lost 20 followers; Instagram fell most.");
    const gain = readingsOf(hubOf([
      row({ date: "2026-01-01", followers: 100 }),
      row({ date: "2026-01-02", followers: 220 }),
      row({ date: "2026-01-01", platform: "x", followers: 10 }),
      row({ date: "2026-01-02", platform: "x", followers: 10 })]), "en");
    expect(gain).toContain("You gained 120 followers; Instagram grew most.");
  });

  it("says the platform's followers and the commonest kind", () => {
    const rows = [row({ date: "2026-01-01", followers: 100, engagements: 100,
      likes: 42, comments: 8 }), row({ date: "2026-01-02", followers: 103,
      engagements: 0 })];
    const h = hubOf(rows);
    const p = platformOf(h, "instagram");
    expect(p === null ? "" : platformReading(p, h, "en")).toBe(
      "Your Instagram followers grew by 3%, and 42% of engagements " +
      "were likes.");
    const bare = hubOf([row({ date: "2026-01-01" })]);
    const q = platformOf(bare, "instagram");
    expect(q === null ? "x" : platformReading(q, bare, "en")).toBeNull();
  });

  it("have an explain drawer that passes the contract", () => {
    for (const [name, rows] of sets) {
      const h = hubOf(rows);
      for (const lang of ["en", "ar"] as const) {
        const w = { source: "Demo source", lang };
        for (const e of readingEntries(h, lang)) {
          const ex = explainHub(`reading:${e.id}`, rows, w);
          expect([name, e.id, ex === undefined]).toEqual([name, e.id,
            false]);
          expect([name, e.id, contractProblems(ex!)]).toEqual([name, e.id,
            []]);
          expect(ex?.title).toBe(e.text);
        }
        for (const p of h.platforms) {
          if (platformReading(p, h, lang) === null) continue;
          const ex = explainHub(`reading:platform:${p.platform}`, rows, w);
          expect(ex === undefined).toBe(false);
          expect(contractProblems(ex!)).toEqual([]);
        }
      }
    }
  });
});

describe("hub explanations", () => {
  const IDS = ["followers", "growth", "posts", "reach", "engagements",
    "spend", "likes", "comments", "shares", "saves", "clicks", "rate",
    "best-post", "best-hour", "most-active", "most-engaged", "trend"];

  it("exist for every figure, in total and per platform", () => {
    const rows = [...SEVEN.flatMap((p) => demoPlatform(p))];
    for (const lang of ["en", "ar"] as const) {
      const w = { source: "Demo source", lang };
      for (const id of IDS) {
        for (const suffix of ["", ...SEVEN.map((p) => `:${p}`)]) {
          const ex = explainHub(id + suffix, rows, w);
          expect([id + suffix, ex === undefined]).toEqual([id + suffix,
            false]);
          expect([id + suffix, contractProblems(ex!)]).toEqual(
            [id + suffix, []]);
        }
      }
    }
  });

  it("agree with the figures on screen", () => {
    const rows = SEVEN.flatMap((p) => demoPlatform(p));
    const h = hubOf(rows);
    const w = { source: "Demo source", lang: "en" as const };
    const val = (id: string): unknown => explainHub(id, rows, w)?.result
      .value;
    expect(val("reach")).toMatchObject({ n: h.total.reach });
    expect(val("engagements")).toMatchObject({ n: h.total.engagements });
    expect(val("likes")).toMatchObject({ n: h.total.breakdown?.likes });
    expect(val("followers")).toMatchObject({ n: h.total.followers });
    const ig = platformOf(h, "instagram");
    expect(val("reach:instagram")).toMatchObject({ n: ig?.reach });
    expect(val("posts:instagram")).toMatchObject({ n: ig?.posts });
  });

  it("says why when a figure is not computed, and refuses unknowns", () => {
    const rows = [row({ date: "2026-01-01" })];
    const w = { source: "S", lang: "en" as const };
    for (const id of ["growth", "best-post", "best-hour", "trend"]) {
      const ex = explainHub(id, rows, w);
      expect([id, ex === undefined]).toEqual([id, false]);
      expect(contractProblems(ex!)).toEqual([]);
    }
    expect(explainHub("likes", rows, w)).toBeUndefined();
    expect(explainHub("nope", rows, w)).toBeUndefined();
    expect(explainHub("reach:x", rows, w)).toBeUndefined();
    expect(explainHub("reach:zzz", rows, w)).toBeUndefined();
  });

  it("names the rows, the source and the rules", () => {
    const rows = demoPlatform("instagram");
    const ex = explainHub("best-hour", rows, { source: "Demo source",
      lang: "en" });
    expect(ex?.rules[0]?.text).toMatch(/earlier hour/);
    expect(ex?.notComputed.join(" ")).toMatch(/Private profiles/);
    const r = explainHub("reach:instagram", rows, { source: "Demo source",
      lang: "en" });
    expect(r?.inputs[0]?.from).toContain("Demo source");
    expect(r?.inputs[0]?.from).toContain(String(rows.length));
  });
});

describe("hub words", () => {
  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();

  it("have English and Arabic with the same placeholders", () => {
    for (const [k, [en, ar]] of Object.entries(WORDS_HUB)) {
      expect([k, en.trim() === "", ar.trim() === ""])
        .toEqual([k, false, false]);
      expect([k, holes(ar)]).toEqual([k, holes(en)]);
      const bare = ar.replace(/\{\w+\}/g, "").replace(/[^\p{L}]/gu, "");
      if (bare !== "") expect([k, /[؀-ۿ]/.test(ar)]).toEqual([k, true]);
      expect([k, k in WORDS]).toEqual([k, true]);
      expect(k.startsWith("h.")).toBe(true);
    }
  });
});
