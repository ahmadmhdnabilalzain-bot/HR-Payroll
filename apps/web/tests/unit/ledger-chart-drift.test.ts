import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ACCOUNTS, accountsFor } from "../../src/ledger/accounts";

interface JsonAccount {
  code: string;
  name: string;
  nameAr: string;
  type: string;
  normalSide: string;
  class: string;
  modes: string[];
  profile: string | null;
  ctTag: string | null;
}

const JSON_ACCOUNTS = (JSON.parse(readFileSync(join(__dirname,
  "../../../../packages/api/src/ledger/templates/accounts.json"),
"utf8")) as { accounts: JsonAccount[] }).accounts;

/** The 15 accounts added for the expense category map (24bn). */
const MAP_ACCOUNTS = ["5330", "6250", "6260", "6520", "6530", "6540",
  "6550", "6610", "6620", "6630", "6640", "6650", "6660", "6670", "6690"];

/**
 * Accounts of the starting chart the demo does not hold: the SME
 * books' receivables, equity, income and tax expense, and the two
 * intercompany and disposal asset accounts. A new code in the JSON
 * fails here until it is added to the demo or named on purpose.
 */
const NOT_IN_DEMO = ["1150", "1160", "3010", "3020", "4020", "8010"];

/**
 * Demo-only accounts, not on the API chart: the equity line that holds
 * the sample company's opening balances (ledger/books.ts, G2). Named
 * here on purpose, and marked `demo` on the account itself.
 */
const DEMO_ONLY = ["3090"];
const onChart = ACCOUNTS.filter((a) => !DEMO_ONLY.includes(a.code));

describe("the demo chart agrees with the API starting chart", () => {
  it("holds every code the JSON holds, except the named few", () => {
    const demo = new Set(ACCOUNTS.map((a) => a.code));
    const missing = JSON_ACCOUNTS.map((a) => a.code)
      .filter((c) => !demo.has(c));
    expect(missing).toEqual(NOT_IN_DEMO);
    for (const a of onChart) {
      expect(JSON_ACCOUNTS.some((j) => j.code === a.code), a.code)
        .toBe(true);
    }
  });

  it("has the same English and Arabic name, type, side and class", () => {
    for (const a of onChart) {
      const j = JSON_ACCOUNTS.find((x) => x.code === a.code)!;
      expect({ code: a.code, name: a.name, nameAr: a.nameAr,
        type: a.type, normal: a.normal, cls: a.cls }).toEqual({
        code: j.code, name: j.name, nameAr: j.nameAr, type: j.type,
        normal: j.normalSide, cls: j.class });
    }
  });

  it("opens each account in the same mode and profile", () => {
    for (const a of onChart) {
      const j = JSON_ACCOUNTS.find((x) => x.code === a.code)!;
      const modes = a.only === undefined ? ["books", "sub-ledger"]
        : a.only === "B" ? ["books"] : ["sub-ledger"];
      expect([...j.modes].sort(), a.code).toEqual(modes);
      expect(a.profile ?? null, a.code).toBe(j.profile);
    }
  });

  it("keeps the insurer accounts off the client's chart", () => {
    const codes = accountsFor("S").map((a) => a.code);
    for (const c of ["1140", "2610", "6710", "6720", "6730"]) {
      expect(codes).not.toContain(c);
    }
  });

  it("holds the 15 map accounts as plain open expenses", () => {
    for (const c of MAP_ACCOUNTS) {
      const a = ACCOUNTS.find((x) => x.code === c)!;
      expect([a.type, a.cls, a.only]).toEqual(["expense", "normal",
        undefined]);
      expect(JSON_ACCOUNTS.find((x) => x.code === c)!.ctTag, c)
        .not.toBeNull();
    }
  });

  it("marks exactly the named demo-only accounts as demo", () => {
    expect(ACCOUNTS.filter((a) => a.demo === true).map((a) => a.code))
      .toEqual(DEMO_ONLY);
    for (const c of DEMO_ONLY) {
      expect(accountsFor("S").map((a) => a.code)).toContain(c);
      expect(accountsFor("B").map((a) => a.code)).toContain(c);
    }
  });

  it("uses no English name the word ratchet or the money scan reads", () => {
    for (const a of ACCOUNTS) {
      expect(a.name, a.code).not.toMatch(/\bbank\b/i);
      expect(a.name, a.code).not.toMatch(/salary file/i);
      expect(a.name, a.code).toMatch(/^[A-Z][a-z]/);
    }
  });
});
