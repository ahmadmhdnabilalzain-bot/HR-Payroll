import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  calcSocial,
  calcWebsite,
  rate,
  weekStart,
} from "../../src/insights/calc";
import { parseSocial, parseWebsite, SAMPLE } from "../../src/insights/csv";
import { demoSocial, demoWebsite } from "../../src/insights/demoData";
import { explainSocial, explainWebsite } from "../../src/insights/explain";
import { contractProblems } from "../../src/components/explain/types";
import { PLATFORMS, TRAFFIC_SOURCES, activeOf, whyNot,
  type InsDraft, type InsEvent, type SocRow, type WebRow }
  from "../../src/insights/model";
import { reduceIns } from "../../src/insights/state";
import type { InsSlice } from "../../src/insights/model";
import { mayAct, maySee } from "../../src/insights/data";

const web = fc.record({
  date: fc.integer({ min: 0, max: 120 }).map((d) => new Date(Date.UTC(
    2026, 8, 1 + d)).toISOString().slice(0, 10)),
  source: fc.constantFrom(...TRAFFIC_SOURCES),
  page: fc.constantFrom("/", "/careers", "/about"),
  visits: fc.integer({ min: 0, max: 5000 }),
  unique: fc.integer({ min: 0, max: 5000 }),
  device: fc.constantFrom("", "mobile", "desktop"),
  country: fc.constantFrom("", "AE", "SA"),
}).map((r): WebRow => ({ ...r, unique: Math.min(r.unique, r.visits) }));

const soc = fc.record({
  date: fc.integer({ min: 0, max: 120 }).map((d) => new Date(Date.UTC(
    2026, 8, 1 + d)).toISOString().slice(0, 10)),
  platform: fc.constantFrom(...PLATFORMS),
  followers: fc.option(fc.integer({ min: 0, max: 90000 }), { nil: null }),
  posts: fc.integer({ min: 0, max: 5 }),
  reach: fc.integer({ min: 0, max: 100000 }),
  engagements: fc.integer({ min: 0, max: 100000 }),
  post: fc.constantFrom("", "Hello", "Hiring"),
  spendFils: fc.option(fc.integer({ min: 0, max: 99999 }), { nil: null }),
}).map((r): SocRow => ({ ...r,
  engagements: Math.min(r.engagements, r.reach) }));

describe("website figures", () => {
  it("totals equal the sum of the rows, in every cut", () => {
    fc.assert(fc.property(fc.array(web, { maxLength: 60 }), (rows) => {
      const c = calcWebsite(rows);
      const v = rows.reduce((n, r) => n + r.visits, 0);
      expect(c.visits).toBe(v);
      expect(c.unique).toBe(rows.reduce((n, r) => n + r.unique, 0));
      expect(c.weeks.reduce((n, w) => n + w.visits, 0)).toBe(v);
      expect(c.sources.reduce((n, x) => n + x.count, 0)).toBe(v);
      for (const x of [...c.sources, ...c.pages]) {
        expect(x.share).toBeGreaterThanOrEqual(0);
        expect(x.share).toBeLessThanOrEqual(1);
      }
      expect(c.unique).toBeLessThanOrEqual(c.visits);
    }));
  });

  it("handles no data", () => {
    const c = calcWebsite([]);
    expect(c.empty).toBe(true);
    expect([c.visits, c.unique, c.weeks.length]).toEqual([0, 0, 0]);
    expect(explainWebsite("visits", [], { source: "x", lang: "en" }))
      .toBeUndefined();
  });

  it("puts a day in the week that starts on its Monday", () => {
    expect(weekStart("2026-11-02")).toBe("2026-11-02");
    expect(weekStart("2026-11-08")).toBe("2026-11-02");
    expect(weekStart("2026-11-09")).toBe("2026-11-09");
  });
});

describe("social figures", () => {
  it("totals equal the sum of the rows and rates sit in 0..1", () => {
    fc.assert(fc.property(fc.array(soc, { maxLength: 60 }), (rows) => {
      const c = calcSocial(rows);
      expect(c.reach).toBe(rows.reduce((n, r) => n + r.reach, 0));
      expect(c.engagements).toBe(rows.reduce((n, r) => n + r.engagements,
        0));
      expect(c.posts).toBe(rows.reduce((n, r) => n + r.posts, 0));
      expect(c.weeks.reduce((n, w) => n + w.reach, 0)).toBe(c.reach);
      expect(c.spendFils).toBe(rows.reduce((n, r) =>
        n + (r.spendFils ?? 0), 0));
      for (const r of [c.rate, ...c.platforms.map((p) => p.rate),
        ...c.topPosts.map((p) => p.rate)]) {
        if (r !== null) {
          expect(r).toBeGreaterThanOrEqual(0);
          expect(r).toBeLessThanOrEqual(1);
        }
      }
      expect(c.platforms.reduce((n, p) => n + p.reach, 0)).toBe(c.reach);
    }));
  });

  it("handles no data and a zero reach", () => {
    expect(calcSocial([]).empty).toBe(true);
    expect(calcSocial([]).rate).toBeNull();
    expect(rate(0, 0)).toBeNull();
    expect(rate(5, 0)).toBeNull();
    const c = calcSocial([{ date: "2026-11-02", platform: "x",
      followers: null, posts: 0, reach: 0, engagements: 0, post: "",
      spendFils: null }]);
    expect(c.rate).toBeNull();
  });

  it("takes the latest followers of each platform", () => {
    const row = (date: string, followers: number): SocRow => ({ date,
      platform: "linkedin", followers, posts: 0, reach: 10,
      engagements: 1, post: "", spendFils: null });
    const c = calcSocial([row("2026-11-04", 120), row("2026-11-02", 100)]);
    expect(c.followers).toBe(120);
    expect(c.followerChange).toBe(20);
  });
});

describe("the demo source and the explain drawer", () => {
  it("is fictional, steady and valid", () => {
    expect(demoWebsite()).toEqual(demoWebsite());
    expect(demoWebsite().every((r) => r.unique <= r.visits)).toBe(true);
    expect(demoSocial().every((r) => r.engagements <= r.reach)).toBe(true);
  });

  it("explains every figure with a working that adds up", () => {
    for (const lang of ["en", "ar"] as const) {
      const w = { source: "Demo", lang };
      const rows = demoWebsite();
      for (const id of ["visits", "unique", "change", "source:search",
        "page:/careers", "device:mobile", "country:AE",
        "week:2026-10-05"]) {
        const e = explainWebsite(id, rows, w);
        expect([id, e === undefined]).toEqual([id, false]);
        expect([id, contractProblems(e!)]).toEqual([id, []]);
      }
      const sr = demoSocial();
      for (const id of ["followers", "followerChange", "posts", "reach",
        "engagements", "rate", "spend", "rate:linkedin", "post:0",
        "week:2026-10-05"]) {
        const e = explainSocial(id, sr, w);
        expect([id, e === undefined]).toEqual([id, false]);
        expect([id, contractProblems(e!)]).toEqual([id, []]);
      }
    }
  });
});

describe("the CSV reader", () => {
  it("reads the samples with no problem", () => {
    const a = parseWebsite(SAMPLE.website);
    const b = parseSocial(SAMPLE.social);
    expect([a.problems, a.rows.length]).toEqual([[], 5]);
    expect([b.problems, b.rows.length]).toEqual([[], 4]);
  });

  it("names the row and the code of each problem", () => {
    const p = parseWebsite("date,source,page,visits,unique_visitors\r\n" +
      "2026-13-01,search,/a,5,3\r\n" +
      "2026-11-02,tv,/a,5,3\r\n" +
      "2026-11-02,search,=cmd,5,3\r\n" +
      "2026-11-02,search,/a,5,9\r\n" +
      "2026-11-02,search,/a,x,1\r\n");
    expect(p.problems.map((x) => [x.row, x.code])).toEqual([
      [2, "INS_BAD_DATE"], [3, "INS_BAD_SOURCE"], [4, "INS_UNSAFE_TEXT"],
      [5, "INS_UNIQUE_ABOVE_VISITS"], [6, "INS_BAD_NUMBER"],
      [6, "INS_UNIQUE_ABOVE_VISITS"]]);
    expect(p.rows).toHaveLength(0);
  });

  it("refuses a column that would identify a person", () => {
    for (const col of ["email", "ip_address", "visitor_id", "user_id"]) {
      const head = `date,source,page,visits,unique_visitors,${col}`;
      const r = parseWebsite(head + "\r\n" +
        "2026-11-02,search,/a,5,3,x\r\n");
      expect(r.problems.some((x) => x.code === "INS_PERSON_COLUMN"
        && x.column === col)).toBe(true);
      expect(r.rows).toHaveLength(0);
    }
  });

  it("refuses a file marked as a personal account", () => {
    const r = parseSocial("date,platform,posts,reach,engagements," +
      "account_type\r\n2026-11-02,x,1,100,5,page\r\n");
    expect(r.problems.map((x) => x.code)).toEqual([]);
    expect(r.accountType).toBe("company");
    const r2 = parseSocial("date,platform,posts,reach,engagements," +
      "account_type\r\n2026-11-02,x,1,100,5,Personal profile\r\n");
    expect(r2.accountType).toBe("personal");
    expect(r2.problems.map((x) => x.code)).toContain("INS_PERSONAL_ACCOUNT");
  });

  it("flags engagements above reach, a missing column and an empty file",
    () => {
      expect(parseSocial("date,platform,posts,reach,engagements\r\n" +
        "2026-11-02,x,1,100,500\r\n").problems.map((x) => x.code))
        .toEqual(["INS_ENGAGEMENT_ABOVE_REACH"]);
      expect(parseSocial("date,platform\r\n").problems.map((x) => x.code))
        .toContain("INS_MISSING_COLUMN");
      expect(parseWebsite("").problems[0]?.code).toBe("INS_EMPTY_FILE");
      expect(parseWebsite("date,source,page,visits,unique_visitors\r\n")
        .problems[0]?.code).toBe("INS_NO_ROWS");
    });

  it("never throws on any text", () => {
    fc.assert(fc.property(fc.string({ maxLength: 300 }), (t) => {
      const a = parseWebsite(t);
      const b = parseSocial(t);
      expect(a.rows.length + a.problems.length).toBeGreaterThanOrEqual(0);
      expect(b.rows.every((r) => r.engagements <= r.reach)).toBe(true);
    }));
  });
});

describe("the log", () => {
  const imp = (over: Partial<Extract<InsDraft, { kind: "import" }>> = {})
    : InsDraft => ({ kind: "import", data: "website", origin: "demo",
    owner: "company-site", accountType: "company", label: "demo",
    rows: [], ...over } as InsDraft);
  const stamp = (e: InsDraft): InsEvent =>
    ({ ...e, seq: 1, by: "emp-1", on: "2026-11-30" } as InsEvent);

  it("refuses a personal account, no owner and nothing to import", () => {
    expect(whyNot([], imp({ accountType: "personal" })))
      .toBe("INS_PERSONAL_ACCOUNT");
    expect(whyNot([], imp({ owner: "  " }))).toBe("INS_OWNER_MISSING");
    expect(whyNot([], imp({ origin: "csv" }))).toBe("INS_NO_ROWS");
    expect(whyNot([], imp())).toBeNull();
  });

  it("keeps the latest import until it is cleared, and refuses empty "
    + "clears and reports", () => {
    expect(whyNot([], { kind: "clear", data: "website" }))
      .toBe("INS_NOTHING_TO_CLEAR");
    expect(whyNot([], { kind: "report", data: "social",
      format: "pdf" })).toBe("INS_NO_DATA");
    let s: InsSlice = { insLog: [], insNext: 1 };
    const a = { type: "insights-log" as const };
    s = reduceIns(s, { ...a, event: { ...imp(), by: "e", on: "d" } });
    expect(activeOf(s.insLog, "website")?.seq).toBe(1);
    expect(activeOf(s.insLog, "social")).toBeNull();
    const bad = reduceIns(s, { ...a, event: { ...imp({
      accountType: "personal" }), by: "e", on: "d" } });
    expect(bad).toBe(s);
    s = reduceIns(s, { ...a, event: { kind: "clear", data: "website",
      by: "e", on: "d" } });
    expect(activeOf(s.insLog, "website")).toBeNull();
    expect(s.insNext).toBe(3);
    expect(stamp(imp()).kind).toBe("import");
  });

  it("lets only HR and the General manager in", () => {
    for (const role of ["hr", "gm"]) expect(maySee({ role })).toBe(true);
    for (const role of ["it", "manager", "employee"]) {
      expect(maySee({ role })).toBe(false);
    }
    expect(mayAct({ role: "hr", readOnly: true })).toBe(false);
    expect(mayAct({ role: "gm", readOnly: false })).toBe(true);
    expect(mayAct({ role: "it", readOnly: false })).toBe(false);
  });
});
