import { describe, expect, it } from "vitest";
import { world } from "../../src/marketing/world";
import { spendOf } from "../../src/marketing/calc";
import {
  BOSS, EXEC, MGR, TODAY, as, base, campIn, go, host, personIn,
} from "./marketing-helpers";

const add = (amount: number, spentOn = TODAY) => ({
  type: "mkt-spend-add" as const, campaignId: "camp-s1", amount, spentOn,
note: "typed", ...base });

describe("spend", () => {
  it("accepts whole fils and refuses zero, negative, fractions", () => {
    const s = host(EXEC);
    for (const bad of [0, -5, 1.5, NaN, Infinity, 1e15]) {
      expect(go(s, add(bad))).toBe(s);
    }
    expect(go(s, add(5000, "2026-02-30"))).toBe(s);
    const ok = go(s, add(5000));
    expect(world(ok.marketing).spends.at(-1)).toMatchObject({
      amount: 5000, campaignId: "camp-s1" });
    expect(go(s, { ...add(5), campaignId: "nope" })).toBe(s);
  });

  it("removal keeps the row as removed and the sum drops", () => {
    const s = go(host(EXEC), add(5000));
    const before = spendOf(world(s.marketing).spends, "camp-s1");
    expect(before).toBe(125_000);
    const id = s.marketing.spends[0]!.id;
    const rm = { type: "mkt-spend-remove" as const, id, by: BOSS,
      on: TODAY };
    expect(go(s, rm)).toBe(s);
    const r = go(as(MGR, s), rm);
    expect(r.marketing.spends[0]).toMatchObject({ id, removed: true });
    expect(spendOf(world(r.marketing).spends, "camp-s1")).toBe(120_000);
  });
});

describe("counters and replay", () => {
  it("make unique ids", () => {
    let s = host(EXEC);
    for (const n of ["a", "b", "c"]) {
      s = go(s, { type: "mkt-campaign-save", ...base,
        campaign: campIn({ name: n, utmCampaign: n }) });
    }
    s = go(as(MGR, s), { type: "mkt-person-add", ...base,
      person: personIn("P", "p@x.example") });
    const ids = s.marketing.campaigns.map((c) => c.id);
    expect(ids).toEqual(["camp-0001", "camp-0002", "camp-0003"]);
    const hs = s.marketing.history.map((h) => h.id);
    expect(new Set(hs).size).toBe(hs.length);
  });

  it("reducing the same action twice from one state is equal", () => {
    const s = host(EXEC);
    const a = { type: "mkt-campaign-save" as const, ...base,
      campaign: campIn() };
    expect(go(s, a)).toEqual(go(s, a));
    expect(s.marketing.campaigns).toHaveLength(0);
    expect(s.marketing.next.campaign).toBe(1);
  });

  it("a refused action returns the same object", () => {
    const s = host(EXEC);
    expect(go(s, { type: "mkt-campaign-submit", id: "none", ...base }))
      .toBe(s);
    expect(go(s, { type: "mkt-run-due", by: BOSS, on: TODAY })).toBe(s);
  });
});
