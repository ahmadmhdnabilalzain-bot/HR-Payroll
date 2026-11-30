import { describe, expect, it } from "vitest";
import { EngineError, fils, noSplit, splitNet, splitNetPercent }
  from "../src";

describe("splitNet", () => {
  it("now plus held is the net, to the fils", () => {
    const s = splitNet(fils(1000001n), fils(250000n));
    expect(s.now).toBe(250000n);
    expect(s.held).toBe(750001n);
    expect(s.now + s.held).toBe(s.net);
    expect(s.trace[0]!.id).toBe("selpay.split");
  });
  it.each([0n, -5n, 1000n, 1001n])("refuses now = %s", (n) => {
    expect(() => splitNet(fils(1000n), fils(n))).toThrow(EngineError);
  });
  it("tells the whole hold from paying everything", () => {
    const code = (n: bigint): string => {
      try { splitNet(fils(1000n), fils(n)); } catch (e) {
        return (e as EngineError).code;
      }
      return "";
    };
    expect(code(0n)).toBe("SPLIT_NOW_TOO_LOW");
    expect(code(1000n)).toBe("SPLIT_NOW_TOO_HIGH");
  });
  it("refuses a person with no net", () => {
    expect(() => splitNet(fils(0n), fils(1n))).toThrow(EngineError);
  });
});

describe("splitNetPercent", () => {
  it("rounds half up in fils and keeps the invariant", () => {
    const s = splitNetPercent(fils(33333n), 5000n);
    expect(s.now).toBe(16667n);
    expect(s.held).toBe(16666n);
    for (const net of [101n, 99999n, 93373094n]) {
      for (const bp of [100n, 3333n, 5000n, 9900n]) {
        const x = splitNetPercent(fils(net), bp);
        expect(x.now + x.held).toBe(x.net);
        expect(x.held >= 0n && x.now > 0n).toBe(true);
      }
    }
  });
  it("refuses 0, 100 and a tiny net that rounds to nothing", () => {
    expect(() => splitNetPercent(fils(1000n), 0n)).toThrow(EngineError);
    expect(() => splitNetPercent(fils(1000n), 10000n)).toThrow(EngineError);
    expect(() => splitNetPercent(fils(10n), 1n)).toThrow(EngineError);
  });
});

describe("noSplit", () => {
  it("pays all now and holds nothing", () => {
    const s = noSplit(fils(500n));
    expect(s.now).toBe(500n);
    expect(s.held).toBe(0n);
  });
});
