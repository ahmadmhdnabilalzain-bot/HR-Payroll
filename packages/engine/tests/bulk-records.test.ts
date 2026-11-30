import { describe, expect, it } from "vitest";
import {
  balanceDue,
  checkSwift,
  filsOfText,
  ibanCountry,
  importRevisions,
  type RevisionFacts,
} from "../src/bulk";
import { fils } from "../src/money";

describe("the balance still due to a leaver", () => {
  it("is the settlement less what was paid", () => {
    const r = balanceDue(fils(1000000n), [fils(250000n), fils(50000n)]);
    expect(r.value).toEqual({ due: 1000000n, paid: 300000n,
      balance: 700000n, state: "due" });
    expect(r.trace.at(-1)?.result).toBe("700000");
  });
  it("says settled and overpaid", () => {
    expect(balanceDue(fils(5n), [fils(5n)]).value.state).toBe("settled");
    expect(balanceDue(fils(5n), [fils(6n)]).value.state).toBe("overpaid");
    expect(balanceDue(fils(5n), []).value.balance).toBe(5n);
  });
  it("refuses a negative due or a payment of nothing", () => {
    expect(() => balanceDue(fils(-1n), [])).toThrow();
    expect(() => balanceDue(fils(5n), [fils(0n)])).toThrow();
  });
});

const F: Record<string, RevisionFacts> = {
  "emp-1": { joiningDate: "2021-03-01", currentBasic: 1200000,
    stored: ["2022-01-01"] },
};
const facts = (id: string): RevisionFacts | null => F[id] ?? null;
const HEAD = "employee_id,effective_date,basic_monthly,reason";
const imp = (...rows: string[]) =>
  importRevisions([HEAD, ...rows].join("\n"), facts, "2026-10-27");

describe("past salary revisions from a file", () => {
  it("reads amounts in dirhams to whole fils", () => {
    expect(filsOfText("12500")).toBe(1250000);
    expect(filsOfText("12500.5")).toBe(1250050);
    expect(filsOfText("12,500")).toBeNull();
    expect(filsOfText("-5")).toBeNull();
  });

  it("keeps good rows in date order with the basic before each", () => {
    const r = imp("emp-1,2024-01-01,12000,Annual review",
      "emp-1,2021-03-01,9000,On joining", "emp-1,2023-01-01,10500,");
    expect(r.problems).toEqual([]);
    expect(r.rows.map((x) => [x.effective, x.basic, x.before])).toEqual([
      ["2021-03-01", 900000, null], ["2023-01-01", 1050000, 900000],
      ["2024-01-01", 1200000, 1050000]]);
    expect(r.warnings).toEqual([]);
  });

  it("warns when the last row is not today's basic", () => {
    const r = imp("emp-1,2024-01-01,11000,");
    expect(r.warnings).toEqual([{ employeeId: "emp-1",
      code: "last-differs", last: 1100000, current: 1200000 }]);
  });

  it("refuses rows before joining, in the future, stored or twice", () => {
    const r = imp("emp-1,2020-12-31,9000,", "emp-1,2026-11-01,9000,",
      "emp-1,2022-01-01,9000,", "emp-1,2023-05-01,0,",
      "emp-1,2023-06-01,9000,", "emp-1,2023-06-01,9100,",
      "emp-x,2023-06-01,9000,", ",bad,9000,");
    expect(r.problems.map((p) => [p.line, p.code])).toEqual([
      [2, "before-joining"], [3, "in-future"], [4, "already-stored"],
      [5, "bad-amount"], [7, "duplicate"], [8, "unknown-employee"],
      [9, "need-employee"], [9, "bad-date"]]);
    expect(r.rows.map((x) => x.line)).toEqual([6]);
  });
});

describe("the SWIFT code's form", () => {
  it("passes 8 and 11 character codes, cleaned", () => {
    expect(checkSwift("zrqd ae ad")).toEqual({ code: "ZRQDAEAD",
      problems: [] });
    expect(checkSwift("ZRQDAEADXXX", "AE07 0331 2345").problems)
      .toEqual([]);
  });
  it("names each part that is wrong", () => {
    expect(checkSwift("").problems).toEqual(["empty"]);
    expect(checkSwift("ZRQDAE").problems).toEqual(["length"]);
    expect(checkSwift("ZR1DA3A_").problems).toEqual(["bank", "country",
      "location"]);
    expect(checkSwift("ZRQDAEAD-X1").problems).toEqual(["branch"]);
  });
  it("says when the IBAN's country is another", () => {
    expect(checkSwift("ZRQDGB2L", "AE07 0331").problems)
      .toEqual(["country-differs"]);
    expect(ibanCountry("ae07")).toBe("AE");
    expect(ibanCountry(null)).toBeNull();
  });
});
