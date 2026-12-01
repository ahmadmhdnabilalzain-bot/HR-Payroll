import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  appendLog,
  demoProvider,
  draftFromIncoming,
  EXCHANGE_DEFAULT,
  type ExchangeInvoice,
  type MessageEvent,
  newDemoStore,
  retry,
  setEnabled,
  WORDS,
} from "../../src/einvx";

const AT = "2026-12-01T09:00:00Z";

function invoice(number: string, over: Partial<ExchangeInvoice> = {}):
  ExchangeInvoice {
  return {
    number,
    issueDate: "2026-11-30",
    seller: { name: "Sample Seller LLC", trn: "100000000000003" },
    buyer: { name: "Sample Buyer LLC", trn: "100000000000011" },
    lines: [{ description: "Consulting", net: 100000, vat: 5000 }],
    ...over,
  };
}

function on() {
  const store = newDemoStore(setEnabled(EXCHANGE_DEFAULT, true));
  return { store, p: demoProvider(store) };
}

describe("switch", () => {
  it("is off by default and setEnabled returns a new config", () => {
    expect(EXCHANGE_DEFAULT.enabled).toBe(false);
    const next = setEnabled(EXCHANGE_DEFAULT, true);
    expect(next.enabled).toBe(true);
    expect(EXCHANGE_DEFAULT.enabled).toBe(false);
  });

  it("switch off refuses everything and records nothing", () => {
    const store = newDemoStore();
    const p = demoProvider(store);
    expect(p.send({ invoice: invoice("INV-0002"), at: AT })).toEqual({
      outcome: "switch-off", reasons: ["switch-off"],
    });
    expect(p.status("DP-0001", AT)).toEqual({
      state: "refused", reasons: ["switch-off"],
    });
    expect(retry(store, "DP-0001", AT)).toEqual({
      state: "refused", reasons: ["switch-off"],
    });
    expect(p.receive(AT)).toEqual([]);
    expect(store.log).toEqual([]);
    expect(store.sent.size).toBe(0);
    expect(store.refs.size).toBe(0);
    expect(store.received.size).toBe(0);
    expect(store.seq).toBe(0);
    expect(store.feedCursor).toBe(0);
  });
});

describe("send", () => {
  it("queues with a zero-padded ref and logs the send", () => {
    const { store, p } = on();
    expect(p.send({ invoice: invoice("INV-0002"), at: AT })).toEqual({
      outcome: "queued", ref: "DP-0001",
    });
    expect(store.log.at(-1)).toMatchObject({
      kind: "send", outcome: "queued", ref: "DP-0001",
      invoiceNumber: "INV-0002",
    });
  });

  it("refuses a missing buyer TRN as not-ready", () => {
    const { store, p } = on();
    const inv = invoice("INV-0002", { buyer: { name: "X", trn: " " } });
    expect(p.send({ invoice: inv, at: AT })).toEqual({
      outcome: "not-ready", reasons: ["buyer-trn-missing"],
    });
    expect(store.seq).toBe(0);
    expect(store.sent.size).toBe(0);
  });

  it("refuses a line with net of zero or less", () => {
    const { p } = on();
    const inv = invoice("INV-0002", {
      lines: [{ description: "Nil", net: 0, vat: null }],
    });
    expect(p.send({ invoice: inv, at: AT })).toEqual({
      outcome: "not-ready", reasons: ["line-net-invalid"],
    });
  });

  it("refuses an amount that is not whole fils", () => {
    const { store, p } = on();
    const inv = invoice("INV-0002", {
      lines: [{ description: "Half", net: 1234.5, vat: 61.7 }],
    });
    expect(p.send({ invoice: inv, at: AT })).toEqual({
      outcome: "not-ready", reasons: ["amount-not-whole-fils"],
    });
    expect(store.sent.size).toBe(0);
  });

  it("refuses a duplicate number and records only a refusal", () => {
    const { store, p } = on();
    p.send({ invoice: invoice("INV-0002"), at: AT });
    const before = store.log.length;
    expect(p.send({ invoice: invoice("INV-0002"), at: AT })).toEqual({
      outcome: "duplicate", reasons: ["already-sent"],
    });
    expect(store.log.length).toBe(before + 1);
    expect(store.log.at(-1)).toMatchObject({
      kind: "refusal", outcome: "duplicate",
    });
    expect(store.sent.size).toBe(1);
    expect(store.seq).toBe(1);
  });
});

describe("status", () => {
  it("an even invoice is queued on the first poll, accepted after", () => {
    const { p } = on();
    const ref = (p.send({ invoice: invoice("INV-0002"), at: AT }) as
      { ref: string }).ref;
    expect(p.status(ref, AT)).toEqual({ state: "queued" });
    expect(p.status(ref, AT)).toEqual({ state: "accepted-for-exchange" });
  });

  it("an odd invoice is rejected on the first poll", () => {
    const { p } = on();
    const ref = (p.send({ invoice: invoice("INV-0001"), at: AT }) as
      { ref: string }).ref;
    expect(p.status(ref, AT)).toEqual({
      state: "rejected", reasons: ["buyer-trn-format"],
    });
  });

  it("an unknown ref is refused", () => {
    const { p } = on();
    expect(p.status("DP-9999", AT)).toEqual({
      state: "refused", reasons: ["unknown-ref"],
    });
  });
});

describe("retry", () => {
  it("re-polls a queued ref and never re-sends", () => {
    const { store, p } = on();
    const ref = (p.send({ invoice: invoice("INV-0004"), at: AT }) as
      { ref: string }).ref;
    p.status(ref, AT);
    const seq = store.seq;
    const sent = store.sent.size;
    expect(retry(store, ref, AT)).toEqual({ state: "accepted-for-exchange" });
    expect(store.seq).toBe(seq);
    expect(store.sent.size).toBe(sent);
    expect(store.log.at(-1)).toMatchObject({ kind: "retry" });
  });

  it("refuses to re-poll a ref that is no longer queued", () => {
    const { store, p } = on();
    const ref = (p.send({ invoice: invoice("INV-0001"), at: AT }) as
      { ref: string }).ref;
    p.status(ref, AT);
    expect(retry(store, ref, AT)).toEqual({
      state: "refused", reasons: ["not-queued"],
    });
  });
});

describe("receive", () => {
  it("makes drafts, skips a duplicate number, and runs out", () => {
    const { store, p } = on();
    const first = p.receive(AT);
    expect(first.map((i) => i.number)).toEqual(["INC-0001", "INC-0002"]);
    const draft = draftFromIncoming(first[1]!);
    expect(draft).toEqual({
      state: "draft", supplierName: "Sample Supplier Two LLC",
      number: "INC-0002", issueDate: "2026-11-24",
      lines: [
        { description: "Courier, 3 parcels", net: 18750, vat: 937 },
        { description: "Packing material", net: 4200, vat: 210 },
      ],
      totalFils: 18750 + 937 + 4200 + 210,
    });
    const second = p.receive(AT);
    expect(second.map((i) => i.number)).toEqual(["INC-0003"]);
    expect(store.log.some((e) => e.outcome === "skipped" &&
      e.reasons.includes("already-received"))).toBe(true);
    expect(p.receive(AT)).toEqual([]);
    expect(store.received.size).toBe(3);
  });
});

describe("message log", () => {
  it("appends, never edits: earlier entries are unchanged", () => {
    const first: MessageEvent = { at: AT, kind: "send", outcome: "queued",
      reasons: [] };
    const log1 = appendLog([], first);
    const snapshot = JSON.stringify(log1);
    const second: MessageEvent = { at: AT, kind: "refusal",
      outcome: "duplicate", reasons: ["already-sent"] };
    const log2 = appendLog(log1, second);
    expect(log1.length).toBe(1);
    expect(log2.length).toBe(2);
    expect(JSON.stringify(log1)).toBe(snapshot);
    expect(log2[0]).toEqual(first);
    expect(log2[1]).toEqual(second);
    expect(Object.isFrozen(log2[1])).toBe(true);
  });
});

describe("words", () => {
  it("has an English and Arabic line for every key", () => {
    for (const [key, pair] of Object.entries(WORDS)) {
      expect(pair, key).toHaveLength(2);
      const [en, ar] = pair;
      expect(en.trim().length, key).toBeGreaterThan(0);
      expect(ar.trim().length, key).toBeGreaterThan(0);
      expect(ar, key).not.toBe(en);
    }
    expect(WORDS.exchanged[0]).toMatch(/exchanged through the Demo provider/i);
  });

  it("uses no forbidden English word", () => {
    const forbidden = /\b(approved|accredited|certified|valid|accepted by)\b/i;
    for (const [key, [en]] of Object.entries(WORDS)) {
      expect(forbidden.test(en), key).toBe(false);
    }
  });
});

describe("module text", () => {
  it("never says approved", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const dir = join(here, "..", "..", "src", "einvx");
    for (const f of readdirSync(dir)) {
      expect(readFileSync(join(dir, f), "utf8").toLowerCase(), f)
        .not.toContain("approved");
    }
  });
});
