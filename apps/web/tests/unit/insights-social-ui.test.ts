import { describe, expect, it } from "vitest";
import type { Hub, PlatformHub } from "../../src/insights/calc-hub";
import { socialHubDoc, splitCell } from "../../src/insights/docs-social-hub";
import { WORDS_SOCIAL } from "../../src/insights/words-social";
import { WORDS, say } from "../../src/insights/words";
import { PLATFORMS } from "../../src/insights/model";
import { CARD_PLATFORMS, primaryOf, signedPct, statusOf }
  from "../../src/insights/SocialHub";
import { topPostsOf } from "../../src/insights/PlatformPage";

const ph = (platform: PlatformHub["platform"], split: boolean)
  : PlatformHub => ({ platform, followers: 1000, followerChange: 100,
  followerGrowth: 0.1, posts: 4, reach: 5000, engagements: 400,
  breakdown: split ? { likes: 300, comments: 40, shares: 30, saves: 20,
    clicks: 10 } : null, rate: 0.08, spendFils: 12000,
  bestPost: { post: "Open day", date: "2026-10-01", engagements: 90,
    reach: 900 }, bestHour: 19, trend: 0.12 });

const hub: Hub = { empty: false, from: "2026-09-01", to: "2026-10-26",
  platforms: [ph("instagram", true), ph("x", false)],
  mostActive: "instagram", mostEngaged: "x",
  weeks: [{ start: "2026-10-19", reach: 100, engagements: 10 }],
  total: { ...ph("instagram", false), breakdown: null,
    bestPost: { ...ph("x", false).bestPost!, platform: "x" } } };

describe("platform cards", () => {
  it("lists the seven platforms in the owner's order", () => {
    expect(CARD_PLATFORMS).toEqual(["instagram", "facebook", "x",
      "tiktok", "snapchat", "youtube", "linkedin"]);
    for (const p of CARD_PLATFORMS) expect(PLATFORMS).toContain(p);
    expect(CARD_PLATFORMS).toHaveLength(7);
    expect(CARD_PLATFORMS).not.toContain("other");
  });

  it("derives the status and the one primary action", () => {
    expect(statusOf("instagram", ["instagram"], hub)).toBe("connected");
    expect(statusOf("x", [], hub)).toBe("file");
    expect(statusOf("tiktok", [], hub)).toBe("off");
    expect(primaryOf("off", "tiktok")).toEqual({ key: "sh.connect",
      href: "#/insights/social/connect/tiktok" });
    expect(primaryOf("connected", "x")).toEqual({ key: "sh.open",
      href: "#/insights/social/x" });
    for (const p of CARD_PLATFORMS) {
      for (const st of ["off", "connected", "file"] as const) {
        expect([primaryOf(st, p)].length).toBe(1);
      }
    }
  });

  it("signs a growth figure", () => {
    expect(signedPct(0.12, "en")).toBe("+12%");
    expect(signedPct(-0.03, "en")).toBe("−3%");
  });
});

describe("not given is never zero", () => {
  it("says so when a platform has no split", () => {
    expect(splitCell(hub.platforms[1]!, "likes", "en")).toBe("Not given");
    expect(splitCell(hub.platforms[1]!, "likes", "ar"))
      .toBe(say("ar", "sh.notGiven"));
    expect(splitCell(hub.platforms[0]!, "likes", "en")).toBe("300");
  });
  it("shows a real zero as 0", () => {
    const z = { ...ph("x", true), breakdown: { likes: 0, comments: 0,
      shares: 0, saves: 0, clicks: 0 } };
    expect(splitCell(z, "saves", "en")).toBe("0");
  });
});

describe("the report", () => {
  const facts = (lang: "en" | "ar", spend = true) => ({ lang,
    source: "Demo source", owner: "demo-company-account", demo: true,
    spend });
  it("builds in English and Arabic on the report kind", () => {
    for (const lang of ["en", "ar"] as const) {
      const d = socialHubDoc(hub, facts(lang));
      expect(d.kind).toBe("report");
      expect(d.lang).toBe(lang);
      expect(d.title).toBe(say(lang, "sh.pdfTitle"));
      expect(d.sections.length).toBeGreaterThanOrEqual(4);
      expect(d.meta?.[0]?.[1]).toContain(say(lang, "d.demo"));
    }
  });
  it("leaves out the spend column without the right", () => {
    const withS = socialHubDoc(hub, facts("en", true));
    const without = socialHubDoc(hub, facts("en", false));
    const cols = (d: typeof withS) => d.sections[0]?.table?.columns ?? [];
    expect(cols(withS)).toHaveLength(7);
    expect(cols(without)).toHaveLength(6);
    expect(without.sections[0]?.table?.money).toBeUndefined();
  });
  it("uses Not given in the split and names one platform", () => {
    const d = socialHubDoc(hub, facts("en"), "x");
    expect(d.title).toBe("X insights report");
    expect(d.sections[1]?.table?.rows[0]).toContain("Not given");
  });
});

describe("posts of a platform", () => {
  it("keeps titled posts of that platform, best ten first", () => {
    const rows = Array.from({ length: 12 }, (_, i) => ({
      platform: "x", post: `p${i}`, date: "2026-10-01", reach: 100,
      engagements: i }));
    rows.push({ platform: "x", post: "", date: "2026-10-01", reach: 1,
      engagements: 99 });
    rows.push({ platform: "tiktok", post: "t", date: "2026-10-01",
      reach: 1, engagements: 99 });
    const top = topPostsOf(rows, "x");
    expect(top).toHaveLength(10);
    expect(top[0]?.post).toBe("p11");
  });
});

describe("the words", () => {
  it("has en and ar with the same holes, all prefixed sh.", () => {
    const holes = (t: string) => [...t.matchAll(/\{(\w+)\}/g)]
      .map((m) => m[1]).sort();
    for (const [k, [en, ar]] of Object.entries(WORDS_SOCIAL)) {
      expect(k.startsWith("sh.")).toBe(true);
      expect(en.trim()).not.toBe("");
      expect(holes(ar)).toEqual(holes(en));
      expect(WORDS[k as keyof typeof WORDS]).toBeDefined();
    }
  });
});
