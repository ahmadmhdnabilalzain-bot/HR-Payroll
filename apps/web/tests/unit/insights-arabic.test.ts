import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { RULES_INITIAL, rulesOf } from "../../src/insights/rules";
import { SEED_NAMES, seedNameIn } from "../../src/insights/seed-names";
import { VIEWS_INITIAL, viewsOf } from "../../src/insights/views";
import { WORDS, say, type WordKey } from "../../src/insights/words";

const OWN = join(__dirname, "..", "..", "src", "insights");
const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
  string]][];
const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();
const ARABIC = /[؀-ۿ]/;
const PLATFORM = /^p\.(linkedin|instagram|facebook|youtube|tiktok|snapchat|x)$/;
/** Latin words allowed inside Arabic text: platforms, formats, units. */
const KEEP = new Set(["LinkedIn", "Instagram", "Facebook", "YouTube",
  "TikTok", "Snapchat", "X", "PDF", "CSV", "AED", "UTF", "KB", "MB",
  "OK", "ID", "URL", "UTM", "SEO", "UAE", "UTC", "ISO", "Zarqan", "Demo",
  "Bank", "account_type", "date", "week", "platform", "followers", "posts",
  "reach", "engagements", "spend", "visits", "unique", "applications",
  "rate", "source", "medium", "campaign", "page", "device", "country",
  "metric", "value", "name", "owner", "sessions", "views", "likes",
  "comments", "shares", "clicks", "impressions", "signups", "column",
  "row", "utm_source", "utm_medium", "utm_campaign", "csv", "pdf", "kind",
  "type", "company", "personal", "data", "website", "social", "ar", "en",
  "from", "to", "day", "month", "year", "profile", "channel", "account",
  "careers", "site", "IP"]);

describe("the insights Arabic", () => {
  it("has Arabic for every key, with matching holes, no 'approved'", () => {
    for (const [key, [en, ar]] of pairs) {
      expect([key, ar.trim() === ""]).toEqual([key, false]);
      expect([key, holes(ar)]).toEqual([key, holes(en)]);
      expect([key, /approved/i.test(ar) || /approved/i.test(en)])
        .toEqual([key, false]);
      const bare = ar.replace(/\{\w+\}/g, "").replace(/[^\p{L}]/gu, "");
      if (!PLATFORM.test(key) && bare !== "") {
        expect([key, ARABIC.test(ar)]).toEqual([key, true]);
      }
    }
  });

  it("leaves no English sentence inside an Arabic string", () => {
    const bad: string[] = [];
    for (const [key, [, ar]] of pairs) {
      if (PLATFORM.test(key) || key.startsWith("i.colNote.")) continue;
      const text = ar.replace(/\{\w+\}/g, " ");
      const words = text.match(/[A-Za-z][A-Za-z_']*/g) ?? [];
      const left = words.filter((w) => !KEEP.has(w) && !KEEP.has(
        w.toLowerCase()));
      if (left.length > 0) bad.push(`${key}: ${left.join(" ")}`);
    }
    expect(bad).toEqual([]);
  });

  it("shows every seeded rule and view name in Arabic", () => {
    for (const r of rulesOf(RULES_INITIAL.insRules)) {
      const ar = seedNameIn(r.name, "ar");
      expect([r.name, ARABIC.test(ar), seedNameIn(r.name, "en")])
        .toEqual([r.name, true, r.name]);
    }
    for (const v of viewsOf(VIEWS_INITIAL.insViews)) {
      expect([v.name, ARABIC.test(seedNameIn(v.name, "ar"))])
        .toEqual([v.name, true]);
    }
    for (const [en, key] of Object.entries(SEED_NAMES)) {
      expect(say("ar", key)).not.toBe(en);
      expect(seedNameIn(en, "en")).toBe(say("en", key));
    }
    expect(seedNameIn("My own view", "ar")).toBe("My own view");
  });

  it("has no English text in JSX or aria-label/title literals", () => {
    const ALLOW = new RegExp("^(AED|PDF|CSV|X|LinkedIn|Instagram|Facebook|" +
      "YouTube|TikTok|Snapchat|[\\d\\s.,:%/+\\-–—·()]*)$");
    const CODE = /=>|&&|\|\||;|\bconst\b|[?"(]|^[:)]/;
    const found: string[] = [];
    for (const f of readdirSync(OWN).filter((n) => n.endsWith(".tsx"))) {
      const src = readFileSync(join(OWN, f), "utf8");
      const texts = [...src.matchAll(/>([^<>{}=]*[A-Za-z]{2}[^<>{}=]*)</g)]
        .map((m) => (m[1] ?? "").trim());
      const attrs = [...src.matchAll(
        /\b(?:aria-label|title|placeholder|alt)="([^"]*)"/g)]
        .map((m) => m[1] ?? "");
      for (const t of [...texts, ...attrs]) {
        if (t !== "" && !ALLOW.test(t) && /[A-Za-z]{2}/.test(t) &&
          !/^[=\s]*$/.test(t) && !CODE.test(t)) {
          found.push(`${f}: ${t}`);
        }
      }
    }
    expect(found).toEqual([]);
  });
});
