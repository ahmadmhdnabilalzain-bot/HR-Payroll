import { describe, expect, it } from "vitest";
import {
  PAYX_RATE_MAX,
  payxAddLayoutSource,
  payxAllocate,
  payxConvert,
  payxConvertLines,
  payxCreditSplit,
  payxDemoLayout,
  payxDivRound,
  payxExchange,
  payxFormatRate,
  payxFxRun,
  payxLayoutsAvailable,
  payxParseRate,
  payxRateProblem,
  type PayxBatch,
} from "../src/index";

const rate = (t: string): bigint => {
  const r = payxParseRate(t);
  if (!r.ok) throw new Error(r.code);
  return r.rate;
};

describe("payx rate", () => {
  it("parses six decimals and refuses the rest", () => {
    expect(rate("3.6725")).toBe(3_672_500n);
    expect(payxFormatRate(3_672_500n)).toBe("3.672500");
    expect(payxParseRate("0")).toEqual({ ok: false,
      code: "not-positive" });
    expect(payxParseRate("-1")).toEqual({ ok: false, code: "bad-rate" });
    expect(payxParseRate("3.1234567")).toEqual({ ok: false,
      code: "bad-rate" });
    expect(payxParseRate("9999999")).toEqual({ ok: false,
      code: "too-large" });
    expect(payxRateProblem(PAYX_RATE_MAX)).toBeNull();
    expect(payxRateProblem(PAYX_RATE_MAX + 1n)).toBe("too-large");
    expect(payxRateProblem(0n)).toBe("not-positive");
  });
});

describe("payx rounding", () => {
  it("is half up, away from zero", () => {
    expect(payxDivRound(5n, 10n)).toBe(1n);
    expect(payxDivRound(4n, 10n)).toBe(0n);
    expect(payxDivRound(-5n, 10n)).toBe(-1n);
    expect(payxConvert(1n, 500_000n)).toBe(1n);
    expect(payxConvert(1n, 499_999n)).toBe(0n);
  });

  it("allocates by largest remainder and adds up", () => {
    const parts = payxAllocate(100n, [1n, 1n, 1n]);
    expect(parts).toEqual([34n, 33n, 33n]);
    expect(payxAllocate(7n, [0n, 0n]).reduce((a, b) => a + b, 0n))
      .toBe(7n);
    expect(payxAllocate(-100n, [1n, 1n, 1n])).toEqual([-34n, -33n, -33n]);
  });
});

describe("payx conversion tie-out", () => {
  it("lines add up to the total conversion, awkward rounding", () => {
    // Three lines, each a half-fil up on its own: 0.5 fils x 3 = 1.5.
    const lines = [{ id: "a", foreign: 1n }, { id: "b", foreign: 1n },
      { id: "c", foreign: 1n }];
    const c = payxConvertLines(lines, 500_000n);
    expect(c.aedTotal).toBe(2n); // 3 x 0.5 = 1.5, rounded half up
    expect(c.roundedSum).toBe(3n);
    expect(c.difference).toBe(-1n);
    expect(c.lines.reduce((a, l) => a + l.aed, 0n)).toBe(c.aedTotal);
    expect(c.adjustedId).toBe("a");
  });

  it("gives the difference to the largest line", () => {
    const c = payxConvertLines([{ id: "s", foreign: 10_001n },
      { id: "l", foreign: 123_457n }, { id: "m", foreign: 55_555n }],
    rate("3.6725"));
    expect(c.lines.reduce((a, l) => a + l.aed, 0n)).toBe(c.aedTotal);
    expect(c.adjustedId).toBe("l");
    const moved = c.lines.filter((l) => l.tieOut !== 0n);
    expect(moved.length === 0 || moved[0]?.id === "l").toBe(true);
  });

  it("ties out for many random-looking documents", () => {
    let seed = 7n;
    const next = (): bigint => (seed = (seed * 6364136223846793005n +
      1442695040888963407n) % (1n << 62n));
    for (let k = 0; k < 200; k++) {
      const n = 1 + Number(next() % 6n);
      const lines = Array.from({ length: n }, (_, i) => ({ id: `l${i}`,
        foreign: 1n + (next() % 900_000n) }));
      const r = 1n + (next() % 9_999_999n);
      const c = payxConvertLines(lines, r);
      expect(c.lines.reduce((a, l) => a + l.aed, 0n)).toBe(c.aedTotal);
      expect(c.aedTotal).toBe(payxConvert(c.foreignTotal, r));
    }
  });

  it("refuses a bad rate", () => {
    expect(() => payxConvertLines([{ id: "a", foreign: 1n }], 0n))
      .toThrow();
  });
});

describe("payx realised difference", () => {
  const bill = { foreign: 100_000n, netAed: 367_250n, vat: 18_363n };

  it("pays at a higher rate: a loss, positive", () => {
    const pay = payxConvert(100_000n, rate("3.70"));
    const r = payxFxRun(bill, [{ id: "p1", kind: "pay", foreign: 100_000n,
      payAed: pay }]);
    expect(r.steps[0]?.difference).toBe(370_000n - 367_250n);
    expect(payxExchange(r.steps[0]?.difference ?? 0n)).toBe("loss");
    expect(r.left).toEqual({ foreign: 0n, netAed: 0n, vat: 0n });
    expect(r.steps[0]?.vat).toBe(18_363n);
  });

  it("pays at a lower rate: a gain, negative", () => {
    const pay = payxConvert(100_000n, rate("3.60"));
    const r = payxFxRun(bill, [{ id: "p1", kind: "pay", foreign: 100_000n,
      payAed: pay }]);
    expect(r.steps[0]?.difference).toBe(-7_250n);
    expect(payxExchange(-7_250n)).toBe("gain");
    expect(payxExchange(0n)).toBe("none");
  });

  it("splits a part payment pro rata and leaves nothing stranded", () => {
    const r = payxFxRun({ foreign: 1_001n, netAed: 3_676n, vat: 184n },
      [{ id: "a", kind: "pay", foreign: 500n, payAed: 1_838n },
        { id: "b", kind: "pay", foreign: 501n, payAed: 1_840n }]);
    const booked = r.steps.reduce((a, s) => a + s.bookedAed, 0n);
    const vat = r.steps.reduce((a, s) => a + s.vat, 0n);
    expect(booked).toBe(3_676n);
    expect(vat).toBe(184n);
    expect(r.left.foreign).toBe(0n);
  });

  it("ignores a step over what is left", () => {
    const r = payxFxRun(bill, [{ id: "x", kind: "pay", foreign: 100_001n,
      payAed: 1n }]);
    expect(r.steps[0]?.over).toBe(true);
    expect(r.left.foreign).toBe(100_000n);
  });
});

describe("payx credit split", () => {
  const accounts = [{ account: "6120", net: 60_000n },
    { account: "6420", net: 40_000n }];

  it("reverses VAT pro rata and spreads the net", () => {
    const c = payxCreditSplit({ amount: 52_500n, billGross: 105_000n,
      billVat: 5_000n, accounts });
    expect(c.vat).toBe(2_500n);
    expect(c.net).toBe(50_000n);
    expect(c.byAccount).toEqual([{ account: "6120", net: 30_000n },
      { account: "6420", net: 20_000n }]);
  });

  it("takes all the VAT on the whole bill and adds up on awkward ones", () => {
    const whole = payxCreditSplit({ amount: 105_000n, billGross: 105_000n,
      billVat: 5_000n, accounts });
    expect(whole.vat).toBe(5_000n);
    const odd = payxCreditSplit({ amount: 3n, billGross: 7n, billVat: 1n,
      accounts });
    expect(odd.vat + odd.net).toBe(3n);
    expect(odd.byAccount.reduce((a, x) => a + x.net, 0n)).toBe(odd.net);
  });
});

describe("payx layout port", () => {
  const batch: PayxBatch = { ref: "PB-0007", date: "2026-11-30",
    lines: [{ supplierName: "Sample Supplies, LLC", iban: "AE0000",
      bankName: "Sample Bank", amount: 125_050n, reference: "INV-1" },
    { supplierName: "Other Co", iban: "AE1111", bankName: "Sample Bank",
      amount: 99n, reference: "INV-2 INV-3" }] };

  it("falls back to the demo layout when no registry exists", () => {
    const all = payxLayoutsAvailable();
    expect(all.map((l) => l.id)).toEqual(["demo-csv"]);
    expect(all[0]?.label).toBe("Demo layout (comma separated)");
  });

  it("builds the sample batch's file text", () => {
    const f = payxDemoLayout.build(batch);
    expect(f.fileName).toBe("PB-0007-demo.csv");
    expect(f.text).toBe([
      "H,PB-0007,2026-11-30,2,1251.49,AED",
      'D,1,"Sample Supplies, LLC",AE0000,Sample Bank,1250.50,AED,INV-1',
      "D,2,Other Co,AE1111,Sample Bank,0.99,AED,INV-2 INV-3",
      "T,2,1251.49", ""].join("\r\n"));
  });

  it("offers a registered layout first, keeps the demo, drops a bad one",
    () => {
      const mine = { id: "x", label: "X",
        build: () => ({ fileName: "x.txt", text: "x" }) };
      const off = payxAddLayoutSource(() => [mine]);
      const bad = payxAddLayoutSource(() => { throw new Error("down"); });
      expect(payxLayoutsAvailable().map((l) => l.id))
        .toEqual(["x", "demo-csv"]);
      off();
      bad();
      expect(payxLayoutsAvailable().map((l) => l.id)).toEqual(["demo-csv"]);
    });
});
