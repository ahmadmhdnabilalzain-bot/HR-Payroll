import { describe, expect, it } from "vitest";
import {
  FeedError,
  checkLine,
  dedupe,
  demoFeed,
  fils,
  liveFeed,
  parseFeedSetting,
  type FeedLine,
  type FeedTransport,
} from "../src/index";

/** The bank feed port (LEDGER 24dj): demo, live refusal, dedupe. */
const line = (reference: string, date: string, n = 100): FeedLine => ({
  reference, date, valueDate: date, narrative: "DEMO LINE",
  direction: "debit", amount: fils(BigInt(n)) });
const LINES = [line("B", "2026-10-28"), line("A", "2026-10-27"),
  line("C", "2026-10-28")];

describe("the demo feed", () => {
  const feed = demoFeed(LINES);
  it("is labelled, simulated and connected", async () => {
    expect(feed.describe()).toMatchObject({ id: "demo",
      name: "Demo feed", simulated: true });
    expect(await feed.status()).toEqual({ state: "connected",
      simulated: true });
  });
  it("reads everything from the start, oldest first", async () => {
    const r = await feed.pull(null);
    expect(r.lines.map((l) => l.reference)).toEqual(["A", "B", "C"]);
    expect(r.through).toBe("2026-10-28");
  });
  it("repeats the day it starts from, so overlap is real", async () => {
    const r = await feed.pull("2026-10-28");
    expect(r.lines.map((l) => l.reference)).toEqual(["B", "C"]);
    expect((await feed.pull("2026-11-01")).lines).toEqual([]);
    expect((await feed.pull("2026-11-01")).through).toBe("2026-11-01");
  });
  it("gives the same answer every time (no memory)", async () => {
    expect(await feed.pull(null)).toEqual(await feed.pull(null));
  });
  it("refuses a line that is not well formed", () => {
    expect(() => checkLine(line("", "2026-10-28"))).toThrow(FeedError);
    expect(() => checkLine(line("X", "28 Oct"))).toThrow(FeedError);
    expect(() => checkLine(line("X", "2026-10-28", 0))).toThrow(FeedError);
    expect(() => demoFeed([line("", "2026-10-28")])).toThrow(FeedError);
  });
});

describe("the live feed", () => {
  const set = { id: "live" as const, name: "", secretRef: "BANK_FEED_KEY" };
  it("refuses with NOT_CONNECTED until a transport exists", async () => {
    const feed = liveFeed(set);
    expect(feed.describe().simulated).toBe(false);
    expect(await feed.status()).toEqual({ state: "not-connected",
      simulated: false });
    await expect(feed.pull(null)).rejects.toMatchObject(
      { code: "NOT_CONNECTED" });
  });
  it("reads through a transport and checks every line", async () => {
    const t: FeedTransport = { pull: async () => LINES };
    const r = await liveFeed(set, t).pull(null);
    expect(r.lines).toHaveLength(3);
    const bad: FeedTransport = { pull: async () => [line("", "2026-10-28")] };
    await expect(liveFeed(set, bad).pull(null)).rejects.toMatchObject(
      { code: "BAD_LINE" });
  });
  it("carries only the name of a secret", () => {
    expect(parseFeedSetting(set)).toEqual(set);
    for (const v of ["abc123secret", "sk_live_1234", "has space", ""]) {
      expect(() => parseFeedSetting({ ...set, secretRef: v }))
        .toThrow(FeedError);
    }
    expect(() => parseFeedSetting({ ...set, password: "x" }))
      .toThrow(FeedError);
    expect(() => parseFeedSetting({ id: "bank" })).toThrow(FeedError);
  });
});

describe("dedupe", () => {
  it("keeps a reference once, across reads and inside one", () => {
    const first = dedupe(new Set(), [...LINES, line("A", "2026-10-27")]);
    expect(first.fresh.map((l) => l.reference)).toEqual(["B", "A", "C"]);
    expect(first.duplicates).toHaveLength(1);
    const seen = new Set(first.fresh.map((l) => l.reference));
    const again = dedupe(seen, LINES);
    expect(again.fresh).toEqual([]);
    expect(again.duplicates).toHaveLength(3);
  });
});
