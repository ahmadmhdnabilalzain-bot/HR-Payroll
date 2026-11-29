import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { scrubText } from "../src/text";
import {
  AMOUNTS,
  EIDS,
  EMAILS,
  IBANS,
  NAMES_ARABIC,
  NAMES_PLAIN,
  NAMES_QUOTED,
  PHONES,
  TOKENS,
  UUIDS,
  compact,
} from "./samples";

const frames = [
  (v: string) => `Employee salary ${v} is invalid`,
  (v: string) => `Failed to pay ${v}`,
  (v: string) => `${v} not found`,
  (v: string) => `Unexpected value (${v}) in row`,
  (v: string) => `bad input: ${v}.`,
];

function survives(out: string, value: string): boolean {
  return out.includes(value) || compact(out).includes(compact(value));
}

describe("scrubText removes every sensitive shape", () => {
  const kinds: [string, string[]][] = [["amount", AMOUNTS],
    ["iban", IBANS], ["emirates id", EIDS], ["phone", PHONES],
    ["email", EMAILS], ["token", TOKENS], ["uuid", UUIDS]];
  for (const [kind, values] of kinds) {
    it(`${kind}, in five sentence shapes`, () => {
      for (const v of values) {
        for (const f of frames) {
          const out = scrubText(f(v));
          expect(survives(out, v), `${kind} ${v} -> ${out}`).toBe(false);
        }
      }
    });
  }

  it("quoted names, plain capitalised names and Arabic names", () => {
    for (const n of NAMES_QUOTED) {
      for (const q of ["'", '"', "`"]) {
        const out = scrubText(`Employee ${q}${n}${q} not found`);
        expect(out, out).not.toContain(n);
      }
    }
    for (const n of [...NAMES_PLAIN, ...NAMES_ARABIC]) {
      const out = scrubText(`Cannot pay ${n} today`);
      expect(out, out).not.toContain(n);
    }
  });

  it("an extra masker (the web's maskMoney) runs first", () => {
    const out = scrubText("paid zork late", [(s) => s.replace("zork", "Q")]);
    expect(out).toBe("paid Q late");
  });

  it("keeps the readable parts of a message", () => {
    expect(scrubText("Cannot read properties of undefined (reading 'x')"))
      .toBe("Cannot read properties of undefined (reading 'x')");
    expect(scrubText("Network request failed")).toBe(
      "Network request failed");
    expect(scrubText("row 42 of 7")).toBe("row 42 of 7");
  });

  it("is idempotent and bounded", () => {
    const once = scrubText("pay AED 1,250.00 to 'Ahmed' now");
    expect(scrubText(once)).toBe(once);
    expect(scrubText("x".repeat(50_000)).length).toBeLessThanOrEqual(2000);
  });

  it("property: no value survives inside random text", () => {
    const value = fc.constantFrom(...AMOUNTS, ...IBANS, ...EIDS, ...PHONES,
      ...EMAILS, ...TOKENS, ...UUIDS);
    const words = fc.array(fc.constantFrom("failed", "while", "saving",
      "row", "for", "the", "value", "error:", "at", "step"),
    { maxLength: 6 });
    fc.assert(fc.property(words, value, words, (a, v, b) => {
      const out = scrubText(`${a.join(" ")} ${v} ${b.join(" ")}`);
      return !survives(out, v);
    }), { numRuns: 400 });
  });

  it("property: a random amount of 3+ digits never survives", () => {
    fc.assert(fc.property(
      fc.integer({ min: 100, max: 99_999_999 }),
      fc.integer({ min: 0, max: 99 }),
      (n, cents) => {
        const grouped = n.toLocaleString("en-US");
        const text = `salary ${grouped}.${String(cents).padStart(2, "0")}` +
          ` and ${n}`;
        const out = scrubText(text);
        return !/\d{3}/.test(out) && !out.includes(grouped);
      }), { numRuns: 400 });
  });
});
