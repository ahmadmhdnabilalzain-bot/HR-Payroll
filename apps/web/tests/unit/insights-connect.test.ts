import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain/types";
import { LAYOUTS, SAMPLE, parseSocial, rejectionCsv }
  from "../../src/insights/csv";
import { explainConnect } from "../../src/insights/ConnectPage";
import { connectedOf, type InsEvent } from "../../src/insights/model";
import { privacySummary } from "../../src/insights/PrivacyPage";
import { PROVIDERS, providerFor } from "../../src/insights/providers";
import { WORDS, say, type WordKey } from "../../src/insights/words";
import { WORDS_CONNECT } from "../../src/insights/words-connect";

const SRC = join(__dirname, "..", "..", "src", "insights");
const PLATFORMS = ["instagram", "facebook", "x", "tiktok", "snapchat",
  "youtube", "linkedin"];
const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();

describe("the provider registry", () => {
  it("covers the seven platforms and the website, all demo", () => {
    for (const p of PLATFORMS) {
      expect(providerFor("social", p)?.mode).toBe("demo");
    }
    expect(providerFor("website", "website")?.mode).toBe("demo");
    expect(PROVIDERS).toHaveLength(8);
    expect(providerFor("social", "other")).toBeNull();
    expect(providerFor("social", "website")).toBeNull();
  });
  it("has en and ar reads and never-reads lists, and a demo account", () => {
    for (const p of PROVIDERS) {
      expect(p.reads.length).toBeGreaterThan(0);
      expect(p.neverReads.length).toBeGreaterThan(0);
      for (const k of [...p.reads, ...p.neverReads]) {
        expect(say("en", k)).not.toBe("");
        expect(say("ar", k)).toMatch(/[؀-ۿ]/);
      }
      expect(p.describe()).toEqual({ account: "Demo account",
        demo: true });
    }
  });
  it("is plain, with no network in the source", () => {
    const code = readFileSync(join(SRC, "providers.ts"), "utf8");
    expect(code).not.toMatch(/fetch|XMLHttpRequest|WebSocket|sendBeacon/);
    expect(code).not.toMatch(/^(let|var) /m);
  });
});

describe("the connect words", () => {
  const pairs = Object.entries(WORDS_CONNECT) as [WordKey,
    readonly [string, string]][];
  it("has both languages with the same holes", () => {
    for (const [k, [en, ar]] of pairs) {
      expect([k, en.trim() === "" || ar.trim() === ""]).toEqual([k, false]);
      expect([k, holes(ar)]).toEqual([k, holes(en)]);
      expect([k, k in WORDS]).toEqual([k, true]);
    }
  });
  it("never claims a partner, a live link or a decision word", () => {
    const all = pairs.map(([, [en]]) => en).join("\n");
    expect(all).not.toMatch(/partner|official|certified|live|real-time/i);
    expect(all).not.toMatch(/\bapprov|keka|\bAED\b|\bprice/i);
    expect(say("en", "cn.demo.text")).toMatch(/Demo connection/);
    expect(say("en", "cn.demo.text")).toMatch(/sample/i);
  });
  it("keeps the explain contract in both languages", () => {
    for (const lang of ["en", "ar"] as const) {
      expect(contractProblems(explainConnect(lang, "social", "x")))
        .toEqual([]);
      expect(contractProblems(explainConnect(lang, "website", "website")))
        .toEqual([]);
    }
  });
});

describe("the new social columns", () => {
  const h = "date,platform,posts,reach,engagements,likes,comments," +
    "shares,saves,clicks,hour\r\n";
  it("reads the split and the hour", () => {
    const r = parseSocial(h + "2026-11-02,x,1,100,10,4,3,1,1,1,9\r\n");
    expect(r.problems).toEqual([]);
    expect(r.rows[0]).toMatchObject({ likes: 4, comments: 3, shares: 1,
      saves: 1, clicks: 1, hour: 9 });
    expect(LAYOUTS.social.optional).toContain("hour");
  });
  it("refuses a split above engagements and a bad hour", () => {
    const a = parseSocial(h + "2026-11-02,x,1,100,10,6,3,1,1,1,9\r\n");
    expect(a.problems.map((p) => p.code))
      .toEqual(["INS_SPLIT_ABOVE_ENGAGEMENTS"]);
    for (const hr of ["24", "-1", "9.5", "x"]) {
      const b = parseSocial(h + `2026-11-02,x,1,100,10,,,,,,${hr}\r\n`);
      expect(b.problems.map((p) => p.code)).toEqual(
        hr === "-1" || hr === "x" || hr === "9.5" || hr === "24"
          ? ["INS_BAD_HOUR"] : []);
    }
  });
  it("keeps the sample valid and words the new codes", () => {
    const r = parseSocial(SAMPLE.social);
    expect(r.problems).toEqual([]);
    expect(r.rows[0]?.hour).toBe(9);
    const bad = parseSocial(h + "2026-11-02,x,1,100,10,11,0,0,0,0,9\r\n");
    expect(rejectionCsv(bad.problems, h)).toContain("engagements");
    for (const c of ["INS_SPLIT_ABOVE_ENGAGEMENTS", "INS_BAD_HOUR"]) {
      expect(`e.${c}` in WORDS).toBe(true);
    }
  });
});

describe("the privacy connections", () => {
  const ev = (kind: "connect" | "disconnect", data: "social" | "website",
    platform: string, seq: number): InsEvent => ({ kind, data,
    platform, account: "Demo account", seq, by: "e1",
    on: "2026-11-01" } as InsEvent);
  it("lists connected accounts and still counts their rows", () => {
    const log = [ev("connect", "social", "instagram", 1),
      ev("connect", "social", "x", 2), ev("connect", "website",
        "website", 3), ev("disconnect", "social", "x", 4)];
    const p = privacySummary({ insLog: log });
    const of = (d: string): string[] => p.connections
      .find((c) => c.data === d)?.platforms ?? [];
    expect(of("social")).toEqual(["instagram"]);
    expect(of("website")).toEqual(["website"]);
    expect(connectedOf(log, "social")).toEqual(["instagram"]);
    expect(p.lines.every((x) => x.active !== null)).toBe(true);
    expect(p.lines.every((x) => (x.active?.rows ?? 0) > 0)).toBe(true);
  });
  it("says what disconnecting does", () => {
    expect(say("en", "cn.pv.how")).toContain("Disconnecting removes " +
      "that account's sample data from the dashboards.");
  });
});
