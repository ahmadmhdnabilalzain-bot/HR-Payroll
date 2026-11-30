import { describe, expect, it } from "vitest";
import { consolidate } from "../../src/entities/consolidate";
import { SAMPLE_RATES, ENTITIES, GROUP_EMPLOYEES }
  from "../../src/entities/data";
import { formatMinor } from "../../src/entities/format";
import { journalsOf, trialBalance } from "../../src/entities/ic";
import { NoRate, convert, parseRate, rateOn, rateText }
  from "../../src/entities/money";
import { balanced, entityPay, members } from "../../src/entities/pay";
import { ENTITIES_INITIAL, reduceEntities, whyNotMove, whyNotPost,
  type EntitiesAction } from "../../src/entities/state";
import { AR, EN } from "../../src/entities/words";
import { INITIAL } from "../../src/demo/state";

const base = { ...INITIAL, role: "gm" as const, readOnly: false,
  seatGrants: [] as never[] };
const on = (s = base) => reduceEntities(s, { type: "ent-view", on: true,
  by: "x" } as EntitiesAction);
const E = (s: typeof base) => s.entities;

describe("rates and conversion", () => {
  it("parses six decimals and rejects the rest", () => {
    expect(parseRate("3.6725")).toBe(3_672_500n);
    expect(parseRate("0.000001")).toBe(1n);
    expect(parseRate("3.12345678")).toBeNull();
    expect(parseRate("-1")).toBeNull();
    expect(parseRate("abc")).toBeNull();
    expect(rateText(3_672_500n)).toBe("3.6725");
    expect(rateText(1_000_000n)).toBe("1.00");
  });
  it("uses the latest rate on or before the date, never a guess", () => {
    const r = rateOn(SAMPLE_RATES, "EUR", "2026-10-22");
    expect(r !== "aed" && r.date).toBe("2026-10-20");
    expect(() => rateOn(SAMPLE_RATES, "EUR", "2026-09-01"))
      .toThrow(NoRate);
    expect(rateOn(SAMPLE_RATES, "AED", "2026-01-01")).toBe("aed");
  });
  it("converts through the dirham pivot, half up", () => {
    // USD 100.00 at 3.6725 is AED 367.25.
    expect(convert(SAMPLE_RATES, 10_000n, "USD", "AED", "2026-10-23"))
      .toBe(36_725n);
    // SAR to INR through the dirham.
    // SAR 1,000.00 is AED 979.30, which is INR 22,559.… at 0.04341.
    expect(convert(SAMPLE_RATES, 100_000n, "SAR", "INR", "2026-10-23"))
      .toBe(2_255_932n);
    expect(convert(SAMPLE_RATES, 5n, "AED", "AED", "2026-10-23")).toBe(5n);
  });
  it("formats with the typographic minus", () => {
    expect(formatMinor(-120_050n, "SAR", "en")).toBe("−SAR 1,200.50");
    expect(formatMinor(380_000n, "USD", "en")).toBe("USD 3,800.00");
  });
});

describe("group pay and journals", () => {
  const ctx = ENTITIES_INITIAL.entities;
  it("converts each person at the pay date and keeps the working", () => {
    const p = entityPay(ctx, "e-digital", "2026-10");
    expect(p.lines).toHaveLength(6);
    const eur = p.lines.find((l) => l.ccy === "EUR")!;
    expect(eur.working.date).toBe("2026-10-23");
    expect(eur.working.foreign).toBe(eur.gross);
    expect(eur.accrual.date).toBe("2026-10-20");
    expect(eur.difference).toBe(eur.paid - eur.accrued);
    expect(p.paid).toBe(p.lines.reduce((n, l) => n + l.paid, 0n));
  });
  it("posts an accrual and a payment that both balance", () => {
    let s = on();
    s = reduceEntities(s, { type: "ent-pay-post", entityId: "e-digital",
      month: "2026-10", by: "x", on: "2026-10-23" });
    const post = E(s).posts[0]!;
    expect(post.journals.every(balanced)).toBe(true);
    const tb = trialBalance(journalsOf(E(s), "e-digital"));
    const dr = tb.reduce((n, r) => n + r.debit, 0n);
    const cr = tb.reduce((n, r) => n + r.credit, 0n);
    expect(dr).toBe(cr);
    // A second post of the same month is refused.
    expect(whyNotPost(E(s), "e-digital", "2026-10")).not.toBeNull();
    expect(reduceEntities(s, { type: "ent-pay-post", entityId: "e-digital",
      month: "2026-10", by: "x", on: "2026-10-23" })).toBe(s);
  });
  it("refuses to post with a rate missing", () => {
    const s = on();
    // Void every SAR row: no rate is left, so nothing is guessed.
    const voids = ["RT-0010", "RT-0011", "RT-0012"].map((id) =>
      ({ id, by: "x", on: "d", reason: "wrong sheet" }));
    expect(whyNotPost({ ...E(s), voids }, "e-gulf", "2026-10"))
      .toBe("e.err.postRate|SAR|2026-10-20");
  });
});

describe("recharges post a pair in each entity's currency", () => {
  it("balances both halves and keeps the foreign amount", () => {
    let s = on();
    s = reduceEntities(s, { type: "ent-recharge", by: "x", on: "d",
      input: { from: "e-digital", to: "e-india", date: "2026-10-23",
        ccy: "USD", amount: 1_000_00n, memo: "Shared tooling" } });
    const r = E(s).recharges[0]!;
    expect(r.journals).toHaveLength(2);
    expect(r.journals.every(balanced)).toBe(true);
    const inr = r.journals.find((j) => j.entityId === "e-india")!;
    expect(inr.lines[0]!.foreign?.ccy).toBe("USD");
    expect(inr.lines[0]!.debit).toBe(convert(SAMPLE_RATES, 1_000_00n,
      "USD", "INR", "2026-10-23"));
    expect(r.journals[0]!.pairId).toBe(`${r.journals[1]!.id}`);
  });
  it("refuses the same entity twice", () => {
    const s = on();
    expect(reduceEntities(s, { type: "ent-recharge", by: "x", on: "d",
      input: { from: "e-gulf", to: "e-gulf", date: "2026-10-23",
        ccy: "SAR", amount: 100n, memo: "no" } })).toBe(s);
  });
});

describe("moves and consolidation", () => {
  it("moves a person on the effective date, not before", () => {
    let s = on();
    s = reduceEntities(s, { type: "ent-move", personId: "grp-004",
      to: "e-gulf", effective: "2026-10-30", reason: "Regional cover",
      costCentre: "GLF-OPS", pay: null, by: "x", on: "d" });
    expect(E(s).moves).toHaveLength(1);
    expect(members(E(s), "e-gulf", "2026-10-29")
      .some((m) => m.personId === "grp-004")).toBe(false);
    expect(members(E(s), "e-gulf", "2026-10-30")
      .some((m) => m.personId === "grp-004")).toBe(true);
  });
  it("needs the new pay for a person of the bank", () => {
    const s = on();
    expect(whyNotMove(E(s), "emp-010", "e-gulf", "2026-11-01", "Posting",
      "GLF-SAL", null)).toBe("e.err.movePay");
  });
  it("totals headcount and cost in dirhams with the working", () => {
    const c = consolidate(ENTITIES_INITIAL.entities, "2026-10",
      { headcount: 31, grossFils: 93_868_094n });
    expect(c.headcount).toBe(31 + GROUP_EMPLOYEES.length);
    expect(c.rows).toHaveLength(ENTITIES.length);
    expect(c.costAed).toBe(c.rows.reduce((n, r) => n + r.costAed, 0n));
    expect(c.rows[0]!.costAed).toBe(93_868_094n);
  });
});

describe("the switch and who may act", () => {
  it("is off by default and ignores everything while off", () => {
    expect(ENTITIES_INITIAL.entities.groupView).toBe(false);
    const s = base;
    expect(reduceEntities(s, { type: "ent-rate-add", ccy: "USD",
      date: "2026-10-24", rate: "3.67", source: "Bank sheet", by: "x",
      on: "d" })).toBe(s);
  });
  it("refuses the IT manager, the board and an employee", () => {
    const s = on();
    const rate: EntitiesAction = { type: "ent-rate-add", ccy: "USD",
      date: "2026-10-24", rate: "3.67", source: "Bank sheet", by: "x",
      on: "d" };
    for (const who of [{ role: "it" }, { readOnly: true },
      { role: "employee" }, { role: "manager" }]) {
      const t = { ...s, ...who } as typeof s;
      expect(reduceEntities(t, rate)).toBe(t);
    }
    expect(E(reduceEntities(s, rate)).rates).toHaveLength(1);
  });
});

describe("words", () => {
  it("English and Arabic have the same keys and placeholders", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    const ph = (t: string): string[] =>
      (t.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(EN)) {
      expect(ph(AR[k] ?? "")).toEqual(ph(EN[k] ?? ""));
    }
    expect(Object.values(AR).join(" ")).not.toMatch(/approved|معتمد/);
  });
});
