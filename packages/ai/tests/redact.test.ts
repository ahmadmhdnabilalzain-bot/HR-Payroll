import { describe, expect, it } from "vitest";
import { MAX_QUESTION_LENGTH, redact } from "../src";
import { MONEY_MASK, maskAmountsText } from "../src";

const kinds = (s: string) => {
  const r = redact(s);
  return Object.entries(r.counts).filter(([, n]) => n > 0)
    .map(([k, n]) => `${k}:${n}`);
};

describe("redact", () => {
  it("has every key, zero when none", () => {
    const r = redact("What is my leave balance?");
    expect(Object.keys(r.counts).sort()).toEqual(["amount", "card",
      "email", "emirates-id", "iban", "long-number", "passport", "phone"]);
    expect(r.total).toBe(0);
    expect(r.text).toBe("What is my leave balance?");
  });
  it("keeps short numbers and months", () => {
    for (const s of ["3 days", "March 2026", "leave on 12 March",
      "5 days in 2026"]) {
      expect(redact(s).total, s).toBe(0);
      expect(redact(s).text).toBe(s);
    }
    expect(MAX_QUESTION_LENGTH).toBe(500);
  });
  it("email", () => {
    const r = redact("mail a.b+c@mail.example.ae now");
    expect(r.text).toBe("mail [email] now");
    expect(r.counts.email).toBe(1);
  });
  it("emirates id, Latin and Arabic-Indic", () => {
    expect(redact("id 784-1990-1234567-1 ok").text).toBe("id [emirates-id] ok");
    expect(kinds("784199012345671")).toEqual(["emirates-id:1"]);
    expect(kinds("784 1990 1234567 1")).toEqual(["emirates-id:1"]);
    expect(kinds("٧٨٤-١٩٩٠-١٢٣٤٥٦٧-١")).toEqual(["emirates-id:1"]);
  });
  it("iban", () => {
    expect(kinds("AE070331234567890123456")).toEqual(["iban:1"]);
    expect(kinds("AE07 0331 2345 6789 0123 456")).toEqual(["iban:1"]);
    expect(kinds("GB82 WEST 1234 5698 7654 32")).toEqual(["iban:1"]);
    expect(kinds("AE٠٧٠٣٣١٢٣٤٥٦٧٨٩٠١٢٣٤٥٦")).toEqual(["iban:1"]);
  });
  it("card", () => {
    expect(kinds("4111 1111 1111 1111")).toEqual(["card:1"]);
    expect(kinds("4111-1111-1111-1111")).toEqual(["card:1"]);
    expect(kinds("٤١١١١١١١١١١١١١١١")).toEqual(["card:1"]);
  });
  it("phone", () => {
    expect(kinds("call +971 50 123 4567")).toEqual(["phone:1"]);
    expect(kinds("call 00971501234567")).toEqual(["phone:1"]);
    expect(kinds("call 050 123 4567")).toEqual(["phone:1"]);
    expect(kinds("call 0501234567")).toEqual(["phone:1"]);
    expect(kinds("call ٠٥٠١٢٣٤٥٦٧")).toEqual(["phone:1"]);
    expect(kinds("+44 20 7946 0958")).toEqual(["phone:1"]);
  });
  it("passport and long number", () => {
    expect(kinds("passport N1234567")).toEqual(["passport:1"]);
    expect(kinds("passport AB1234567")).toEqual(["passport:1"]);
    expect(kinds("ref 1234567890123456789012")).toEqual(["long-number:1"]);
    expect(kinds("ref 123456789")).toEqual(["long-number:1"]);
    expect(redact("ref 123456789").text).toBe("ref [number]");
  });
  it("amount", () => {
    expect(redact("my salary is AED 12,500.00").text)
      .toBe("my salary is [amount]");
    expect(kinds("pay 12,500 and 3,000")).toEqual(["amount:2"]);
  });
  it("is deterministic and total adds up", () => {
    const s = "a@b.co 050 123 4567 AED 5,000";
    expect(redact(s)).toEqual(redact(s));
    expect(redact(s).total).toBe(3);
  });
});

describe("maskAmountsText", () => {
  it("masks money, leaves counts", () => {
    expect(maskAmountsText("Net 12,500.00 for March 2026"))
      .toBe(`Net ${MONEY_MASK} for March 2026`);
    expect(maskAmountsText("3 days")).toBe("3 days");
    expect(maskAmountsText("AED 500")).toBe(MONEY_MASK);
    expect(maskAmountsText("٥٠٠٠ درهم")).toBe(MONEY_MASK);
    expect(maskAmountsText("INV-1050")).toBe("INV-1050");
    expect(maskAmountsText("12 of 250")).toBe("12 of 250");
  });
  it("mask text", () => { expect(MONEY_MASK).toBe("AED ••••••"); });
});
