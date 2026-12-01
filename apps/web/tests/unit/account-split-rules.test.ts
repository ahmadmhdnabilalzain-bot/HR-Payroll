import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { fileSplits, payslipSplit } from "../../src/acct-split/file";
import { splitProblems, type BankAccount, type SplitInput }
  from "../../src/acct-split/rules";
import { ACCT_SPLIT_INITIAL, reduceAcctSplit, type AcctSplitSlice }
  from "../../src/acct-split/state";

// Fictional data only. Valid UAE IBANs (mod-97 checked).
const IBAN_MAIN = "AE760331000000012345678";
const IBAN_SAVE = "AE490331000000012345679";
const NET = fils(93_373_094n);
const NOW = "2026-12";

const acct = (id: string, iban: string): BankAccount => ({ id,
  label: id, holderName: "Layla Demo", bankName: "Zarqan Demo Bank",
  iban, routingCode: "033100000" });

const input = (over: Partial<SplitInput> = {}): SplitInput => ({
  main: acct("main", IBAN_MAIN),
  extras: [{ ...acct("x0", IBAN_SAVE), share: { kind: "fixed",
    amount: fils(50_000n) } }],
  reason: "",
  ...over,
});

const on: AcctSplitSlice = { acctSplit: { ...ACCT_SPLIT_INITIAL.acctSplit,
  enabled: true } };

function request(s: AcctSplitSlice, by = "emp-1") {
  return reduceAcctSplit(s, { type: "acct-split-request", id: 1,
    employeeId: "emp-1", input: input(), net: NET, by, on: "2026-12-01" });
}

describe("account split: the setting", () => {
  it("is off by default and a request changes nothing while off", () => {
    expect(ACCT_SPLIT_INITIAL.acctSplit.enabled).toBe(false);
    const before = ACCT_SPLIT_INITIAL;
    const after = request(before);
    expect(after).toBe(before);
    expect(after.acctSplit.requests).toHaveLength(0);
  });

  it("while off, the payslip and the file show nothing", () => {
    expect(payslipSplit(ACCT_SPLIT_INITIAL.acctSplit, "emp-1", NOW, NET))
      .toBeNull();
    expect(fileSplits(ACCT_SPLIT_INITIAL.acctSplit, NOW, () => NET))
      .toEqual({});
  });
});

describe("account split: validation", () => {
  it("accepts two valid fictional accounts", () => {
    expect(splitProblems(input(), NET)).toEqual([]);
  });

  it("refuses an IBAN with a wrong check digit", () => {
    const bad = input({ extras: [{ ...acct("x0", "AE760331000000012345679"),
      share: { kind: "fixed", amount: fils(50_000n) } }] });
    expect(splitProblems(bad, NET).map((p) => p.code))
      .toContain("IBAN_CHECKSUM");
  });

  it("refuses a fixed amount above the net", () => {
    const over = input({ extras: [{ ...acct("x0", IBAN_SAVE),
      share: { kind: "fixed", amount: fils(NET + 1n) } }] });
    expect(splitProblems(over, NET).map((p) => p.code))
      .toEqual(["SPLIT_REFUSED"]);
  });

  it("refuses a request that the rules do not accept, in the reducer",
    () => {
      const over = input({ extras: [{ ...acct("x0", IBAN_SAVE),
        share: { kind: "fixed", amount: fils(NET + 1n) } }] });
      const s = reduceAcctSplit({ ...on }, { type: "acct-split-request",
        id: 1, employeeId: "emp-1", input: over, net: NET, by: "emp-1",
        on: "2026-12-01" });
      expect(s.acctSplit.requests).toHaveLength(0);
    });
});

describe("account split: sign-off and the second person", () => {
  it("a bank change is held until a second person signs off", () => {
    let s = request(on);
    s = reduceAcctSplit(s, { type: "acct-split-hr", id: 1, by: "hr-1",
      on: "2026-12-02", effectiveMonth: "2027-01", current: NOW });
    expect(s.acctSplit.requests[0]!.status).toBe("waiting-second");
    // Held: no file line and no payslip line yet.
    expect(fileSplits(s.acctSplit, "2027-01", () => NET)).toEqual({});
    expect(payslipSplit(s.acctSplit, "emp-1", "2027-01", NET)).toBeNull();
  });

  it("the second sign-off cannot be the requester or HR", () => {
    let s = request(on);
    s = reduceAcctSplit(s, { type: "acct-split-hr", id: 1, by: "hr-1",
      on: "2026-12-02", effectiveMonth: "2027-01", current: NOW });
    for (const by of ["emp-1", "hr-1"]) {
      s = reduceAcctSplit(s, { type: "acct-split-second", id: 1, by,
        on: "2026-12-03" });
      expect(s.acctSplit.requests[0]!.status).toBe("waiting-second");
    }
    s = reduceAcctSplit(s, { type: "acct-split-second", id: 1, by: "gm-1",
      on: "2026-12-03" });
    expect(s.acctSplit.requests[0]!.status).toBe("in-force");
  });

  it("HR cannot sign off its own request or choose a past month", () => {
    const s = request(on);
    expect(reduceAcctSplit(s, { type: "acct-split-hr", id: 1,
      by: "emp-1", on: "2026-12-02", effectiveMonth: "2027-01",
      current: NOW })).toBe(s);
    expect(reduceAcctSplit(s, { type: "acct-split-hr", id: 1, by: "hr-1",
      on: "2026-12-02", effectiveMonth: "2026-11", current: NOW }))
      .toBe(s);
  });
});

describe("account split: the lines and the file", () => {
  it("in force from the chosen month: the lines add up to the net", () => {
    let s = request(on);
    s = reduceAcctSplit(s, { type: "acct-split-hr", id: 1, by: "hr-1",
      on: "2026-12-02", effectiveMonth: "2027-01", current: NOW });
    s = reduceAcctSplit(s, { type: "acct-split-second", id: 1, by: "gm-1",
      on: "2026-12-03" });
    expect(payslipSplit(s.acctSplit, "emp-1", "2026-12", NET)).toBeNull();
    const slip = payslipSplit(s.acctSplit, "emp-1", "2027-01", NET);
    expect(slip && "lines" in slip).toBe(true);
    const lines = slip && "lines" in slip ? slip.lines : [];
    expect(lines.reduce((n, l) => n + l.amount, 0n)).toBe(NET);
    const file = fileSplits(s.acctSplit, "2027-01", () => NET);
    const total = file["emp-1"]!.reduce((n, l) => n + l.amount, 0n);
    expect(total).toBe(NET);
    expect(file["emp-1"]!.map((l) => l.account))
      .toEqual([IBAN_MAIN, IBAN_SAVE]);
  });
});
