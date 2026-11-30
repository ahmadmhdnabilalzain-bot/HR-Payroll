import { describe, expect, it } from "vitest";
import { demoMailbox } from "../../src/notify/email/channel";
import {
  EMAIL_KINDS,
  MONEY_NAME,
  placeholdersOf,
  TEMPLATES,
} from "../../src/notify/email/templates";

const ok = (kind: string, to: string, params: Record<string, string>) =>
  demoMailbox().prepare({ kind, to, params, language: "en", seq: 3 });

describe("templates", () => {
  it("has the same placeholders in en and ar and declares them", () => {
    for (const k of EMAIL_KINDS) {
      const t = TEMPLATES[k];
      expect(placeholdersOf(t.ar.subject)).toEqual(
        placeholdersOf(t.en.subject));
      expect(placeholdersOf(t.ar.body)).toEqual(placeholdersOf(t.en.body));
      const used = new Set([...placeholdersOf(t.en.body),
        ...placeholdersOf(t.en.subject)]);
      for (const u of used) expect(t.params).toContain(u);
      expect(Object.keys(t.sample).sort()).toEqual([...t.params].sort());
    }
  });
  it("never says approved, never carries money", () => {
    for (const k of EMAIL_KINDS) {
      const t = TEMPLATES[k];
      const all = [t.en.subject, t.en.body, t.ar.subject, t.ar.body]
        .join(" ");
      expect(all).not.toMatch(/approv/i);
      expect(all).not.toMatch(/\d[\d,.]*\s?(AED|Dh)|AED\s?\d/i);
      for (const p of t.params) expect(p).not.toMatch(MONEY_NAME);
    }
  });
});

describe("demo mailbox", () => {
  const c = demoMailbox();
  it("is simulated and labelled", () => {
    expect(c.describe().simulated).toBe(true);
    expect(c.describe().labelKey).toBe("Demo mailbox");
  });
  it("prepares a declared message", () => {
    const r = ok("leave-booked", "a@zarqan.example",
      { name: "A", from: "2026-12-01", to: "2026-12-02" });
    expect(r.ok && r.prepared.reference).toBe("EML-0003");
  });
  it("refuses bad address, undeclared, money and missing params", () => {
    expect(ok("test-notice", "nope", { name: "A" }))
      .toEqual({ ok: false, code: "bad-address" });
    expect(ok("test-notice", "a@b.example", { name: "A", x: "1" }))
      .toEqual({ ok: false, code: "param-not-declared" });
    expect(ok("test-notice", "a@b.example", { name: "A", amount: "1" }))
      .toEqual({ ok: false, code: "money-param" });
    expect(ok("test-notice", "a@b.example", { name: "12,000.00" }))
      .toEqual({ ok: false, code: "money-value" });
    expect(ok("test-notice", "a@b.example", {}))
      .toEqual({ ok: false, code: "param-missing" });
    expect(ok("zzz", "a@b.example", {}))
      .toEqual({ ok: false, code: "unknown-kind" });
  });
  it("queues on send and decides status by address", () => {
    const good = ok("test-notice", "a@b.example", { name: "A" });
    const bad = ok("test-notice", "a@demo-unreachable.example",
      { name: "A" });
    if (!good.ok || !bad.ok) throw new Error("prepare");
    expect(c.send(good.prepared).state).toBe("queued");
    expect(c.status(c.send(good.prepared), good.prepared).state)
      .toBe("delivered");
    expect(c.status(c.send(bad.prepared), bad.prepared))
      .toMatchObject({ state: "failed", reason: "demo-unreachable" });
  });
});
