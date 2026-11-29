import { describe, expect, it } from "vitest";
import { ask, wordsOf, type Place } from "../../src/desk/concierge/model";

const places: Place[] = [
  { id: "me.payslip", label: "My payslip", words: "salary pay slip month",
    href: "#/pay/me", where: "Pay" },
  { id: "me.leave", label: "My leave", words: "holiday annual balance " +
    "days off request", href: "#/me/leave", where: "Me" },
  { id: "people.visas", label: "Expiring papers",
    words: "visa residence emirates id passport renew",
    href: "#/people/expiring", where: "People" },
  { id: "pay.run", label: "Run pay", words: "payroll month run",
    href: "#/pay-run", where: "Pay" },
];

describe("the concierge routes words to screens", () => {
  it("folds plurals and drops filler", () => {
    expect(wordsOf("Where are my payslips?")).toEqual(["payslip"]);
    expect(wordsOf("I want to take a holiday")).toEqual(["take",
      "holiday"]);
  });
  it("finds the screen whose name or words fit, best first", () => {
    expect(ask("where is my payslip", places)[0]?.place.id)
      .toBe("me.payslip");
    expect(ask("how many days off do I have", places)[0]?.place.id)
      .toBe("me.leave");
    expect(ask("renew a visa", places)[0]?.place.id)
      .toBe("people.visas");
  });
  it("says which of the person's words matched", () => {
    expect(ask("annual balance", places)[0]?.matched)
      .toEqual(["annual", "balance"]);
  });
  it("gives nothing when nothing fits, and nothing for filler", () => {
    expect(ask("purple elephants", places)).toEqual([]);
    expect(ask("the and to", places)).toEqual([]);
    expect(ask("", places)).toEqual([]);
  });
  it("lists at most five", () => {
    const many = Array.from({ length: 9 }, (_x, i): Place => ({
      id: `p${String(i)}`, label: `Leave ${String(i)}`, words: "",
      href: "#/", where: "Me" }));
    expect(ask("leave", many).length).toBe(5);
  });
});
