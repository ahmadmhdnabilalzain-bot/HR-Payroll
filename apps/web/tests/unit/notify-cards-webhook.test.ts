import { describe, expect, it } from "vitest";
import { CARDS_INITIAL, reduceCards } from "../../src/notify/cards/state";
import { checkTarget, demoWebhook, intentOf } from
  "../../src/notify/cards/webhook";
import type { PendingDecision } from "../../src/notify/cards/cards";

const D: PendingDecision = { id: "ap-1", kind: "leave",
  requester: { en: "A", ar: "ا" }, title: { en: "Leave", ar: "إجازة" },
  due: "2026-12-05", path: "#/item/decision/ap-1" };

describe("demo webhook", () => {
  const ch = demoWebhook();
  it("is simulated and labelled", () => {
    expect(ch.describe()).toMatchObject({ id: "demo-webhook",
      simulated: true, labelKey: "Demo webhook" });
  });
  it("refuses links and secrets", () => {
    for (const bad of ["https://x.test/a", "hooks.slack.com", "", "a b",
      "a.b"]) {
      expect(checkTarget(bad)).not.toBeNull();
      expect(ch.prepare(intentOf("slack", bad, D, 1)).ok).toBe(false);
    }
    expect(checkTarget("finance-team")).toBeNull();
  });
  it("prepares a card for each tool and delivers", () => {
    for (const tool of ["teams", "slack"] as const) {
      const r = ch.prepare(intentOf(tool, "finance-team", D, 7));
      if (!r.ok) throw new Error(r.code);
      expect(r.prepared.reference).toBe("CARD-0007");
      expect(JSON.parse(r.prepared.body.en)).toBeTruthy();
      const rec = ch.send(r.prepared);
      expect(rec.state).toBe("queued");
      expect(ch.status(rec, r.prepared)).toMatchObject({
        state: "delivered" });
    }
  });
  it("unreachable targets fail", () => {
    const r = ch.prepare(intentOf("teams", "unreachable-ops", null, 2));
    if (!r.ok) throw new Error(r.code);
    expect(ch.status(ch.send(r.prepared), r.prepared)).toMatchObject({
      state: "failed", reason: "demo-unreachable" });
  });
});

describe("slice", () => {
  const post = { reference: "CARD-0001", decisionId: null,
    kind: "test" as const, tool: "teams" as const, target: "x1",
    by: "A", on: "2026-11-30" };
  it("is off by default and ignores posts while off", () => {
    expect(CARDS_INITIAL.notifyCards.settings.on).toBe(false);
    expect(reduceCards(CARDS_INITIAL, { type: "ncards-test", post }))
      .toBe(CARDS_INITIAL);
  });
  it("appends and settles once", () => {
    let s = reduceCards(CARDS_INITIAL, { type: "ncards-setting", by: "A",
      on: "d", settings: { ...CARDS_INITIAL.notifyCards.settings,
        on: true } });
    s = reduceCards(s, { type: "ncards-test", post });
    s = reduceCards(s, { type: "ncards-settle", reference: "CARD-0001",
      state: "delivered", reason: "demo-delivered", by: "A", on: "d" });
    s = reduceCards(s, { type: "ncards-settle", reference: "CARD-0001",
      state: "failed", reason: "x", by: "A", on: "d" });
    expect(s.notifyCards.posts).toHaveLength(1);
    expect(s.notifyCards.posts[0]).toMatchObject({ seq: 1,
      state: "delivered" });
    expect(s.notifyCards.nextSeq).toBe(2);
  });
});
