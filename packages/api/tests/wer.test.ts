import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  characterErrorRate,
  isCodeSwitched,
  normalizeForWer,
  wordErrorRate,
} from "../src/meetings/wer";

describe("word error rate", () => {
  it("identical text gives 0", () => {
    expect(wordErrorRate("we meet at ten", "we meet at ten").wer).toBe(0);
  });
  it("one substitution and one insertion over three words", () => {
    const r = wordErrorRate("the cat sat", "the bat sat on");
    expect(r).toEqual({ wer: 2 / 3, substitutions: 1, deletions: 0,
      insertions: 1, refWords: 3 });
    expect(wordErrorRate("a b c", "a c").deletions).toBe(1);
  });
  it("Arabic normalisation", () => {
    expect(normalizeForWer("إجتماعُ الغدِ")).toEqual(["اجتماع", "الغد"]);
    expect(normalizeForWer("مدرسة على")).toEqual(["مدرسه", "علي"]);
  });
  it("case and punctuation do not count", () => {
    expect(normalizeForWer("Meeting, at 10!"))
      .toEqual(normalizeForWer("meeting at 10"));
  });
  it("code switching and empty references", () => {
    expect(isCodeSwitched("نرسل report بكرة")).toBe(true);
    expect(isCodeSwitched("send the report")).toBe(false);
    expect(wordErrorRate("", "").wer).toBe(0);
    expect(wordErrorRate("", "x").wer).toBe(1);
    expect(characterErrorRate("abc", "abd")).toBeCloseTo(1 / 3);
  });
  it("a text against itself is 0; never negative", () => {
    fc.assert(fc.property(fc.string(), fc.string(), (a, b) => {
      expect(wordErrorRate(a, a).wer).toBe(0);
      expect(wordErrorRate(a, b).wer).toBeGreaterThanOrEqual(0);
    }));
  });
});
