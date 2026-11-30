import { describe, expect, it } from "vitest";
import { moveStatus, newestFirst, parseMinor, parsePay, signed,
  whereEveryone } from "../../src/entities/c-moves";
import { pairBalances, previewRecharge, workingOf }
  from "../../src/entities/c-recharge";
import { reduceEntities, whyNotMove, type EntitiesAction }
  from "../../src/entities/state";
import { AR, EN } from "../../src/entities/words";
import { AR_C, EN_C } from "../../src/entities/words-c";
import { INITIAL } from "../../src/demo/state";

const base = { ...INITIAL, role: "gm" as const, readOnly: false,
  seatGrants: [] as never[] };
const act = (s: typeof base, a: EntitiesAction) => reduceEntities(s, a);
const on = act(base, { type: "ent-view", on: true, by: "x" });
const TODAY = "2026-10-27";
const move = (s: typeof base, personId: string, to: string, effective: string,
  centre: string, pay: null | { ccy: "AED"; basic: bigint; housing: bigint;
    transport: bigint } = null) => act(s, { type: "ent-move", personId, to,
  effective, reason: "Team change", costCentre: centre, pay, by: "x",
  on: "2026-10-27T09:30" });

describe("move status", () => {
  it("is Scheduled only after today", () => {
    expect(moveStatus({ effective: "2026-10-28" }, TODAY)).toBe("scheduled");
    expect(moveStatus({ effective: TODAY }, TODAY)).toBe("inEffect");
    expect(moveStatus({ effective: "2026-10-01" }, TODAY)).toBe("inEffect");
  });
  it("lists the newest recorded first", () => {
    const s = move(move(on, "grp-001", "e-gulf", "2026-10-01", "GLF-SAL"),
      "grp-004", "e-gulf", "2026-12-01", "GLF-OPS");
    expect(newestFirst(s.entities.moves).map((m) => m.personId))
      .toEqual(["grp-004", "grp-001"]);
  });
});

describe("where everyone is", () => {
  const count = (s: typeof base, id: string, date: string) =>
    whereEveryone(s.entities, 31, date).find((w) => w.entityId === id)!;
  it("starts with the roster and no change", () => {
    expect(count(on, "e-digital", TODAY).count).toBe(6);
    expect(count(on, "e-bank", TODAY).count).toBe(31);
    expect(count(on, "e-india", TODAY).change).toBe(0);
  });
  it("moves a group person on the effective date, not before", () => {
    const s = move(on, "grp-001", "e-gulf", "2026-11-15", "GLF-SAL");
    expect(count(s, "e-digital", TODAY).count).toBe(6);
    expect(count(s, "e-digital", "2026-11-15").count).toBe(5);
    expect(count(s, "e-gulf", "2026-11-15").change).toBe(1);
    expect(count(s, "e-digital", "2026-11-15").change).toBe(-1);
  });
  it("takes a bank person out of the bank, with pay in the move", () => {
    const pay = { ccy: "AED" as const, basic: 500_000n, housing: 0n,
      transport: 0n };
    const s = move(on, "emp-001", "e-digital", "2026-10-01", "DIG-SUP",
      pay);
    const bank = count(s, "e-bank", TODAY);
    expect(bank.count).toBe(30);
    expect(bank.movedOut).toEqual(["emp-001"]);
    expect(count(s, "e-digital", TODAY).people).toContain("emp-001");
  });
  it("needs pay for a bank person moving into a group entity", () => {
    expect(whyNotMove(on.entities, "emp-001", "e-digital", TODAY,
      "Team change", "DIG-SUP", null)).toMatch(/needs their new pay/);
  });
});

describe("pay lines", () => {
  it("reads minor units and refuses the rest", () => {
    expect(parseMinor("18000.5")).toBe(1_800_050n);
    expect(parseMinor("1,000")).toBeNull();
    expect(parseMinor("1.234")).toBeNull();
    expect(parsePay("USD", "100", "", "")?.housing).toBe(0n);
    expect(parsePay("USD", "x", "", "")).toBeNull();
    expect(signed(-2)).toBe("−2");
    expect(signed(3)).toBe("+3");
  });
});

describe("the recharge preview", () => {
  const input = { from: "e-digital", to: "e-india", date: TODAY,
    ccy: "USD" as const, amount: 100_000n, memo: "Shared tooling" };
  it("is a balanced pair, each half in its own base currency", () => {
    const pv = previewRecharge(on.entities, input);
    if (pv.kind !== "pair") throw new Error("expected a pair");
    expect(pv.journals).toHaveLength(2);
    expect(pairBalances(pv.journals)).toBe(true);
    // USD 1,000.00 at 3.6725 is AED 3,672.50; at INR 0.04341 it is INR.
    expect(pv.journals[0]!.lines[0]!.debit).toBe(367_250n);
    expect(pv.journals[1]!.lines[0]!.account).toBe("6900");
    expect(pv.journals[1]!.lines[0]!.foreign?.ccy).toBe("USD");
    expect(workingOf(on.entities, "e-india", input).to).toBe("INR");
  });
  it("says why it cannot be shown, and names a missing rate", () => {
    expect(previewRecharge(on.entities, { ...input, to: "e-digital" }))
      .toMatchObject({ kind: "none", missing: null });
    const old = previewRecharge(on.entities, { ...input,
      date: "2026-01-01" });
    expect(old).toMatchObject({ kind: "none",
      missing: { ccy: "USD", date: "2026-01-01" } });
  });
});

describe("words", () => {
  it("has every key in both languages with the same placeholders", () => {
    const keys = Object.keys(EN_C);
    expect(Object.keys(AR_C).sort()).toEqual([...keys].sort());
    const ph = (t: string) => (t.match(/\{\w+\}/g) ?? []).sort().join();
    for (const k of keys) {
      expect(ph(AR_C[k] ?? "")).toBe(ph(EN_C[k] ?? ""));
      expect(EN[k]).toBe(EN_C[k]);
      expect(AR[k]).toBe(AR_C[k]);
      expect(EN_C[k]).not.toMatch(/approved|Keka/i);
    }
  });
});
