import {
  generateSif,
  ibanChecksumOk,
  strictLayout,
  validateSif,
} from "@payroll/wps";
import { describe, expect, it } from "vitest";
import fc from "fast-check";
import {
  fixable,
  ibanStopsFile,
  payeesWithInvalidIban,
  stillMatches,
  withCorrections,
  type Account,
  type Payee,
} from "../src/payroll/payee-account";
import { buildSifBatch } from "../src/payroll/sif";

const GOOD = "AE070331234567890123456";
const GOOD2 = "AE400240043520123456701";
const BAD = "AE070331234567890123465";
const R = "803320101";
const account = (iban: string): Account => ({ routingCode: R, iban });
const payee = (id: string, iban: string | null): Payee =>
  ({ employeeId: id, bank: iban === null ? null : account(iban) });

describe("the approval predicate agrees with the file validator", () => {
  /** What the strict file validator says about one account. */
  function stopsFile(iban: string): boolean {
    const batch = buildSifBatch({ employerId: "0000000123456",
      bankRoutingCode: "802420101", period: { year: 2026, month: 3 },
      payslips: [{ employeeId: "e1", lines: [{ sifBucket: "fixed",
        amount: "100.00" }] } as never],
      snapshot: new Map([["e1", { employeeId: "e1", joiningDate:
        "2019-01-01", lastWorkingDate: null, unpaidLeaveDays: 0,
        labourPersonId: "77000000000001", bank: account(iban) } as never]]),
      at: new Date("2026-03-31T15:00:00.000Z") });
    try {
      const text = generateSif(batch).text;
      return validateSif(text, strictLayout, "2026-04-01").some((f) =>
        f.severity === "error" || f.code === "IBAN_CHECKSUM");
    } catch {
      // The generator itself refuses it.
      return true;
    }
  }

  it("for good, wrong-digit, short, long and lower-case accounts", () => {
    for (const iban of [GOOD, GOOD2, BAD, "AE07", GOOD + "0",
      GOOD.toLowerCase(), "GB82WEST12345698765432"]) {
      expect(ibanStopsFile(iban), iban).toBe(stopsFile(iban));
    }
    expect(ibanStopsFile(GOOD)).toBe(false);
    expect(ibanStopsFile(BAD)).toBe(true);
  });

  it("is the checksum and the length, nothing else", () => {
    fc.assert(fc.property(fc.string({ maxLength: 30 }), (s) => {
      expect(ibanStopsFile(s)).toBe(s.length !== 23 || !ibanChecksumOk(s));
    }));
  });
});

describe("payees with an invalid account", () => {
  it("counts a present bad account, not a missing one", () => {
    expect(payeesWithInvalidIban([payee("a", GOOD), payee("b", BAD),
      payee("c", null), payee("d", "AE07")])).toBe(2);
    expect(payeesWithInvalidIban([])).toBe(0);
  });
});

describe("corrections laid over the approved details", () => {
  it("replaces only the named payees and leaves the input alone", () => {
    const input = [payee("a", BAD), payee("b", GOOD)];
    const out = withCorrections(input, new Map([["a", account(GOOD2)]]));
    expect(out[0]!.bank).toEqual(account(GOOD2));
    expect(out[1]).toBe(input[1]);
    expect(input[0]!.bank).toEqual(account(BAD));
  });
});

describe("what a correction may change", () => {
  const live = (o: Record<string, Account | null>) =>
    new Map(Object.entries(o));

  it("takes a blocked payee to a usable live account", () => {
    const r = fixable([payee("a", BAD), payee("b", null)],
      live({ a: account(GOOD), b: account(GOOD2) }));
    expect([...r.fixes.keys()].sort()).toEqual(["a", "b"]);
    expect(r.stillBlocked).toBe(0);
  });

  it("counts a blocked payee whose live account is no better", () => {
    const r = fixable([payee("a", BAD), payee("b", null), payee("c", BAD)],
      live({ a: account(BAD), b: null, c: account(GOOD) }));
    expect([...r.fixes.keys()]).toEqual(["c"]);
    expect(r.stillBlocked).toBe(2);
  });

  it("never replaces a usable approved account", () => {
    const r = fixable([payee("a", GOOD)], live({ a: account(GOOD2) }));
    expect(r.fixes.size).toBe(0);
    expect(r.stillBlocked).toBe(0);
  });

  it("holds for any mix of accounts", () => {
    const iban = fc.constantFrom(GOOD, GOOD2, BAD, "AE07", null);
    fc.assert(fc.property(
      fc.array(fc.tuple(iban, iban), { maxLength: 8 }), (pairs) => {
        const payees = pairs.map(([a], i) => payee(`p${i}`, a));
        const liveMap = new Map(pairs.map(([, b], i) => [`p${i}`,
          b === null ? null : account(b)]));
        const r = fixable(payees, liveMap);
        for (const [id, b] of r.fixes) {
          const p = payees.find((x) => x.employeeId === id)!;
          expect(p.bank === null || ibanStopsFile(p.bank.iban)).toBe(true);
          expect(ibanStopsFile(b.iban)).toBe(false);
        }
        const blockedCount = payees.filter((p) => p.bank === null ||
          ibanStopsFile(p.bank.iban)).length;
        expect(r.fixes.size + r.stillBlocked).toBe(blockedCount);
      }));
  });

  it("a swap after the request is seen", () => {
    const asked = new Map([["a", account(GOOD)]]);
    expect(stillMatches(asked, new Map([["a", account(GOOD)]]))).toBe(true);
    expect(stillMatches(asked, new Map([["a", account(GOOD2)]]))).toBe(false);
    expect(stillMatches(asked, new Map([["a", null]]))).toBe(false);
    expect(stillMatches(asked, new Map())).toBe(false);
  });
});
