import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { AREAS_VIEWS } from "../../src/insights/areas-views";
import { calcSocial, calcWebsite } from "../../src/insights/calc";
import { demoSocial, demoWebsite } from "../../src/insights/demoData";
import { decodeParams, encodeParams } from "../../src/insights/params";
import { buildPdfBytes } from "../../src/pdf/engine/layout";
import { WORDS, say, type WordKey } from "../../src/insights/words";
import { WORDS_VIEWS } from "../../src/insights/words-views";
import { MAX_VIEWS, PERIODS, VIEWS_INITIAL, VIEW_PAGES, VIEW_WHYS,
  inPeriod, listDoc, periodOf, reduceViews, restOf, settingsText,
  viewsOf, visibleTo, whyNot, type ViewDraft, type ViewsAction,
  type ViewsSlice } from "../../src/insights/views";
import { pdfText } from "../helpers/pdf-text";

const EMPTY: ViewsSlice = { insViews: [], insViewsNext: 1 };
const run = (s: ViewsSlice, by: string, e: ViewDraft): ViewsSlice =>
  reduceViews(s, { type: "insights-views",
    event: { ...e, by, on: "2026-11-02" } } as ViewsAction);
const save = (name: string, params = {}): ViewDraft =>
  ({ kind: "save", name, page: "website", params });

describe("saved views: the reducer's guards", () => {
  it("saves, and refuses a name that is empty, long, unsafe or taken",
    () => {
      let s = run(EMPTY, "a", save("  Careers  "));
      expect(viewsOf(s.insViews).map((v) => v.name)).toEqual(["Careers"]);
      for (const bad of ["", "   ", "x".repeat(61), "=SUM(A1)", "+1",
        "-1", "@x", ",x", "a\u0007b"]) {
        expect(run(s, "a", save(bad))).toBe(s);
      }
      expect(whyNot(s.insViews, { ...save("CAREERS"), by: "a" }))
        .toBe("INS_VIEW_NAME_DUPLICATE");
      // another person may use the same name
      s = run(s, "b", save("Careers"));
      expect(viewsOf(s.insViews)).toHaveLength(2);
      expect(whyNot(s.insViews, { ...save("x".repeat(60)), by: "a" }))
        .toBeNull();
    });

  it("refuses an unknown page and a 26th view", () => {
    let s = EMPTY;
    expect(whyNot(s.insViews, { kind: "save", name: "n", page: "home",
      params: {}, by: "a" })).toBe("INS_VIEW_PAGE_UNKNOWN");
    for (let i = 0; i < MAX_VIEWS; i++) s = run(s, "a", save(`v${i}`));
    expect(viewsOf(s.insViews)).toHaveLength(MAX_VIEWS);
    expect(run(s, "a", save("one more"))).toBe(s);
    expect(whyNot(s.insViews, { ...save("one more"), by: "a" }))
      .toBe("INS_VIEW_LIMIT");
    expect(run(s, "b", save("one more"))).not.toBe(s);
  });

  it("lets only the owner rename and share; GM may delete any", () => {
    let s = run(EMPTY, "a", save("Mine"));
    s = run(s, "a", save("Other"));
    const ref = 1;
    expect(run(s, "b", { kind: "rename", ref, name: "Hijack" })).toBe(s);
    expect(run(s, "b", { kind: "share", ref })).toBe(s);
    expect(run(s, "b", { kind: "delete", ref })).toBe(s);
    expect(run(s, "b", { kind: "delete", ref, gm: false })).toBe(s);
    expect(whyNot(s.insViews, { kind: "delete", ref, by: "b" }))
      .toBe("INS_VIEW_NOT_OWNER");
    expect(run(s, "a", { kind: "rename", ref, name: "other" })).toBe(s);
    s = run(s, "a", { kind: "rename", ref, name: "Renamed" });
    s = run(s, "a", { kind: "share", ref });
    expect(viewsOf(s.insViews)[0]).toMatchObject({ name: "Renamed",
      shared: true });
    s = run(s, "a", { kind: "share", ref });
    expect(viewsOf(s.insViews)[0]?.shared).toBe(false);
    const gone = run(s, "gm", { kind: "delete", ref, gm: true });
    expect(viewsOf(gone.insViews).map((v) => v.name)).toEqual(["Other"]);
    expect(run(gone, "a", { kind: "share", ref })).toBe(gone);
    expect(whyNot(gone.insViews, { kind: "delete", ref: 99, by: "a" }))
      .toBe("INS_VIEW_NOT_FOUND");
  });

  it("only ever adds to the log, with a running number", () => {
    let s = run(EMPTY, "a", save("One"));
    s = run(s, "a", { kind: "share", ref: 1 });
    expect(s.insViews.map((e) => e.seq)).toEqual([1, 2]);
    expect(s.insViewsNext).toBe(3);
  });

  it("shows mine plus the shared ones", () => {
    let s = run(EMPTY, "a", save("A private"));
    s = run(s, "a", save("A shared"));
    s = run(s, "a", { kind: "share", ref: 2 });
    s = run(s, "b", save("B private"));
    const names = (me: string) => visibleTo(viewsOf(s.insViews), me)
      .map((v) => v.name);
    expect(names("a")).toEqual(["A private", "A shared"]);
    expect(names("b")).toEqual(["A shared", "B private"]);
    expect(names("c")).toEqual(["A shared"]);
  });

  it("every code has a word in both languages", () => {
    for (const c of VIEW_WHYS) {
      expect([c, `why.${c}` in WORDS]).toEqual([c, true]);
    }
  });
});

describe("saved views: the settings travel in the route", () => {
  it("round-trips every param the pages use", () => {
    const sample = { pd: "4w", tab: "funnel", src: "search", cmp: "prev",
      by: "week" };
    expect(decodeParams(encodeParams(sample))).toEqual(sample);
    fc.assert(fc.property(fc.dictionary(
      fc.stringMatching(/^[a-z0-9-]{1,6}$/),
      fc.stringMatching(/^[a-z0-9-]{1,8}$/)), (p) => {
      expect(decodeParams(encodeParams(p))).toEqual(p);
    }));
  });

  it("stores only safe params and builds the route rest", () => {
    const s = run(EMPTY, "a", { kind: "save", name: "n",
      page: "analysis/funnel", params: { pd: "4w", bad: "a b" } });
    const v = viewsOf(s.insViews)[0]!;
    expect(v.params).toEqual({ pd: "4w" });
    expect(restOf(v)).toEqual(["analysis", "funnel", "pd.4w"]);
    expect(restOf({ page: "website", params: {} })).toEqual(["website"]);
    expect(restOf({ page: "social", params: { pd: "lw" } }))
      .toEqual(["social", "pd.lw"]);
  });
});

describe("saved views: the period filter", () => {
  const web = demoWebsite();
  const soc = demoSocial();
  it("the default view is exactly the full rows", () => {
    expect(periodOf(undefined)).toBe("all");
    expect(periodOf("zzz")).toBe("all");
    expect(inPeriod(web, "all")).toBe(web);
    expect(calcWebsite(inPeriod(web, "all"))).toEqual(calcWebsite(web));
    expect(calcSocial(inPeriod(soc, "all"))).toEqual(calcSocial(soc));
  });
  it("ends on the last day with data and holds 7 or 28 days", () => {
    const last = web.map((r) => r.date).sort().at(-1)!;
    for (const [pd, days] of [["lw", 7], ["4w", 28]] as const) {
      const rows = inPeriod(web, pd);
      expect(rows.length).toBeGreaterThan(0);
      expect(rows.length).toBeLessThanOrEqual(web.length);
      const span = (Date.parse(last) - Date.parse(rows
        .map((r) => r.date).sort()[0]!)) / 86400000;
      expect(span).toBeLessThan(days);
      expect(rows.map((r) => r.date).sort().at(-1)).toBe(last);
    }
    expect(calcWebsite(inPeriod(web, "lw")).visits)
      .toBeLessThanOrEqual(calcWebsite(inPeriod(web, "4w")).visits);
    expect(inPeriod([], "4w")).toEqual([]);
  });
  it("a filtered total is the sum of the rows kept", () => {
    fc.assert(fc.property(fc.constantFrom(...PERIODS), (pd) => {
      const rows = inPeriod(web, pd);
      expect(calcWebsite(rows).visits)
        .toBe(rows.reduce((n, r) => n + r.visits, 0));
    }));
  });
});

describe("saved views: words and areas", () => {
  const pairs = Object.entries(WORDS_VIEWS) as [string,
    readonly [string, string]][];
  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();
  it("has en and ar with the same holes, keys prefixed v. or why.", () => {
    for (const [k, [en, ar]] of pairs) {
      expect([k, /^(v|why\.INS_VIEW)/.test(k)]).toEqual([k, true]);
      expect([k, en.trim() === "" || ar.trim() === ""]).toEqual([k, false]);
      expect([k, holes(ar)]).toEqual([k, holes(en)]);
      expect([k, /\bapprov/i.test(en)]).toEqual([k, false]);
      expect([k, k in WORDS]).toEqual([k, true]);
    }
  });
  it("names every page and says the settings in words", () => {
    for (const p of VIEW_PAGES) {
      expect(`v.pg.${p.replace("/", ".")}` in WORDS).toBe(true);
    }
    expect(settingsText("en", { pd: "4w" })).toBe("Last 4 weeks");
    expect(settingsText("ar", {})).toBe(say("ar", "v.set.none"));
    expect(settingsText("en", { src: "search" })).toBe("src: search");
  });
  it("has the saved views area for the office seats", () => {
    expect(AREAS_VIEWS).toHaveLength(1);
    expect(AREAS_VIEWS[0]).toMatchObject({ id: "insights.saved",
      section: "reports", group: "insights", noIt: true,
      roles: ["hr", "gm", "manager"],
      route: { section: "insights", rest: ["saved"] } });
    expect(AREAS_VIEWS[0]?.label.ar).not.toBe("");
  });
});

describe("saved views: the list as a PDF on the letterhead", () => {
  let s = run(EMPTY, "a", save("Careers last 4 weeks",
    { pd: "4w" }));
  s = run(s, "a", { kind: "share", ref: 1 });
  const views = viewsOf(s.insViews);
  const who = (id: string): string => `Person ${id}`;
  it("is a report, drawn on the letterhead with the tenant's name", () => {
    const doc = listDoc(views, { lang: "en", who });
    expect(doc.kind).toBe("report");
    const out = pdfText(buildPdfBytes(doc)).join("\n");
    for (const want of ["Zarqan Demo Bank", "Saved views",
      "Careers last 4 weeks", "Website insights", "Last 4 weeks",
      "Person a", "Yes"]) expect(out).toContain(want);
  });
  it("is mirrored Arabic for an Arabic reader and builds a PDF", () => {
    const doc = listDoc(views, { lang: "ar", who });
    expect(doc.lang).toBe("ar");
    expect(doc.title).toBe(say("ar", "v.doc.title" as WordKey));
    expect(doc.sections[0]?.table?.rows[0]?.[3]).toBe("Person a");
  });
  it("says so when there is nothing to list", () => {
    const doc = listDoc([], { lang: "en", who });
    expect(doc.sections[0]?.paragraphs?.[0]).toBe(say("en", "v.none"));
  });
});

describe("saved views: the seeded default", () => {
  const seeded = viewsOf(VIEWS_INITIAL.insViews);
  it("is three shared views that each open a known page", () => {
    expect(seeded).toHaveLength(3);
    expect(seeded.every((v) => v.shared)).toBe(true);
    for (const v of seeded) {
      expect(VIEW_PAGES.map(String)).toContain(v.page);
    }
    expect(VIEWS_INITIAL.insViewsNext).toBe(7);
  });
  it("shows to anyone as shared views", () => {
    expect(visibleTo(seeded, "someone-else")).toHaveLength(3);
  });
});
