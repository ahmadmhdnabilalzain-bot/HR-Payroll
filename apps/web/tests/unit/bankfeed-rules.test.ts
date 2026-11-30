import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { dedupe, demoFeed } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { feedLinesOf } from "../../src/bankfeed/feed";
import { AREAS } from "../../src/bankfeed/areas";
import { FEED_INITIAL, figuresOf, refsOf, type FeedPull }
  from "../../src/bankfeed/model";
import { reduceFeed, type FeedAction } from "../../src/bankfeed/state";
import { WORDS, say, type WordKey } from "../../src/bankfeed/words";

/** The bank feed (LEDGER 24dj): log, dedupe, audit, words. */
const src = buildDemoSource();
const d = src.at({});
const hr = d.people.personas().hrId;
const stmt = d.recon.statement("2026-10");
const LINES = feedLinesOf(stmt);

const pull = (more: Partial<FeedPull> = {}): Omit<FeedPull, "seq"> => ({
  feed: "demo", period: "2026-10", by: hr, on: "2026-10-27",
  received: 0, added: 0, duplicates: 0, through: null, error: "", ...more });
const act = (fresh: string[], p = pull()): FeedAction =>
  ({ type: "feed-pull", fresh, pull: p });

describe("the Demo feed over the reconciliation's statement", () => {
  it("delivers every statement line, labelled and deterministic",
    async () => {
      const feed = demoFeed(LINES);
      const a = await feed.pull(null);
      expect(a.lines).toHaveLength(stmt.lines.length);
      expect(await feed.pull(null)).toEqual(a);
      expect(feed.describe()).toMatchObject({ name: "Demo feed",
        simulated: true });
    });

  it("a second read repeats only the last day and adds nothing",
    async () => {
      const feed = demoFeed(LINES);
      const first = await feed.pull(null);
      const k1 = dedupe(new Set(), first.lines);
      // The bank sent one reference twice: kept once, one skipped.
      expect(k1.fresh.length + k1.duplicates.length)
        .toBe(first.lines.length);
      expect(k1.duplicates).toHaveLength(1);
      const held = new Set(k1.fresh.map((l) => l.reference));
      const second = await feed.pull(first.through);
      expect(second.lines.length).toBeGreaterThan(0);
      expect(second.lines.length).toBeLessThan(first.lines.length);
      const k2 = dedupe(held, second.lines);
      expect(k2.fresh).toEqual([]);
      expect(k2.duplicates).toHaveLength(second.lines.length);
    });
});

describe("the feed log", () => {
  it("stores no read at the start (the seed is shown, not stored), and " +
    "is added to, never changed", () => {
    expect(FEED_INITIAL.bankFeed).toEqual({ pulls: [], refs: {},
      seed: { period: "2026-09", by: "emp-028", on: "2026-09-30" } });
    const a = reduceFeed(INITIAL, act(["R1", "R2"], pull({ received: 2 })));
    expect(a.bankFeed.pulls).toHaveLength(1);
    expect(a.bankFeed.pulls[0]).toMatchObject({ seq: 1, added: 2 });
    const b = reduceFeed(a, act(["R2", "R3"], pull({ received: 2 })));
    expect(b.bankFeed.pulls.map((p) => p.seq)).toEqual([1, 2]);
    expect(b.bankFeed.pulls[1]!.added).toBe(1);
    expect([...refsOf(b.bankFeed, "2026-10")]).toEqual(["R1", "R2", "R3"]);
    expect(a.bankFeed.pulls).toHaveLength(1);
  });

  it("a failed read keeps no reference and counts as an error", () => {
    const s = reduceFeed(INITIAL, act(["X"], pull({ feed: "live",
      error: "NOT_CONNECTED" })));
    expect(s.bankFeed.refs).toEqual({});
    expect(figuresOf(s.bankFeed, "live")).toMatchObject({ errors: 1,
      received: 0, lastGood: null });
  });

  it("figures add up per feed", () => {
    let s: DemoState = INITIAL;
    s = reduceFeed(s, act(["A"], pull({ received: 3, duplicates: 1,
      through: "2026-10-30" })));
    s = reduceFeed(s, act([], pull({ on: "2026-10-28", received: 2,
      duplicates: 2, through: "2026-10-30" })));
    expect(figuresOf(s.bankFeed, "demo")).toMatchObject({ received: 5,
      added: 1, duplicates: 3, errors: 0 });
    expect(figuresOf(s.bankFeed, "demo").lastGood?.on).toBe("2026-10-28");
  });

  it("is not in the pay run's story: no decision, no money", () => {
    const s = reduceFeed(INITIAL, act(["A"], pull({ received: 1 })));
    expect(JSON.stringify(s.bankFeed)).not.toMatch(/amount|iban|fils/i);
    expect(s.recon).toEqual(INITIAL.recon);
  });
});

describe("the audit line", () => {
  it("names who, the feed and the counts, and says nothing was contacted",
    () => {
      const a = act(["A", "B"], pull({ received: 3, added: 2, duplicates: 1 }));
      const line = auditFor(a, INITIAL, d);
      expect(line?.action).toBe("pay.bank-feed-read");
      expect(line?.summary).toMatch(/Demo feed/);
      expect(line?.summary).toMatch(/3 lines received, 2 new, 1 /);
      expect(line?.summary).toMatch(/Nothing real was contacted/);
      expect(line?.summary).not.toMatch(/ZDB|\d{3},\d{3}/);
    });

  it("a refused live read is a line too", () => {
    const line = auditFor(act([], pull({ feed: "live",
      error: "NOT_CONNECTED" })), INITIAL, d);
    expect(line?.action).toBe("pay.bank-feed-failed");
    expect(line?.summary).toMatch(/not connected/);
  });
});

const OWN = join(__dirname, "..", "..", "src", "bankfeed");
const file = (n: string): string => readFileSync(join(OWN, n), "utf8");
const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();
const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
  string]][];

describe("the words", () => {
  it("has English and Arabic for every key, with the same holes", () => {
    for (const [key, [en, ar]] of pairs) {
      expect([key, en.trim() === ""]).toEqual([key, false]);
      expect([key, /[؀-ۿ]/.test(ar)]).toEqual([key, true]);
      expect([key, holes(ar)]).toEqual([key, holes(en)]);
    }
    for (const f of ["words.ts", "areas.ts"]) {
      expect(file(f)).toMatch(/NEEDS NATIVE REVIEW/);
    }
  });

  it("uses the app's decision words and makes no claim", () => {
    const all = pairs.map(([, [en, ar]]) => `${en}\n${ar}`).join("\n");
    expect(all).not.toMatch(/\bapprov|اعتماد|معتمد/i);
    expect(all).not.toMatch(/keka|compliant|certified|filing-ready/i);
    expect(all).not.toMatch(/\bprice|\bAED\b/i);
  });

  it("names no client or vendor in code", () => {
    const code = readdirSync(OWN).filter((f) => /\.tsx?$/.test(f))
      .map(file).join("\n");
    expect(code).not.toMatch(/Zarqan|Najma|Mirsal|El Nilein|Keka/i);
  });

  it("labels the demo and fills its holes", () => {
    expect(say("en", "demo.name")).toBe("Demo feed");
    expect(say("en", "demo.note", { bank: "X" })).toMatch(
      /Nothing real is contacted/);
    expect(say("ar", "toast.read", { added: 1, dups: 2 })).toMatch(/1.*2/);
  });

  it("has one page, for HR and the General manager, none for IT", () => {
    expect(AREAS.map((a) => a.id)).toEqual(["ledger.feed"]);
    expect(AREAS[0]).toMatchObject({ roles: ["hr", "gm"], noIt: true,
      section: "reports", group: "finance" });
  });
});
