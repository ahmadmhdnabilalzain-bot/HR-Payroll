import { describe, expect, it } from "vitest";
import { monthlyFromOption, monthlyOptionValue }
  from "../../src/pay/sandbox/amountPick";

const LIST = [
  { monthly: 20000n, text: "AED 200.00" },
  { monthly: 30000n, text: "AED 300.00" },
  { monthly: 50000n, text: "AED 500.00" },
];

describe("sandbox amount select", () => {
  it("names each option by its position, never the amount", () => {
    expect(monthlyOptionValue(LIST, 30000n)).toBe("1");
    for (const x of LIST) {
      expect(monthlyOptionValue(LIST, x.monthly)).not.toContain(
        String(x.monthly));
    }
  });

  it("maps a chosen position back to its amount", () => {
    expect(monthlyFromOption(LIST, "2")).toBe(50000n);
    expect(monthlyFromOption(LIST, "0")).toBe(20000n);
  });

  it("refuses a position that is not in the list", () => {
    expect(monthlyFromOption(LIST, "9")).toBeNull();
    expect(monthlyFromOption(LIST, "")).toBeNull();
  });
});
