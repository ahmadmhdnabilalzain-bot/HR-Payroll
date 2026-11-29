import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ACCOUNTS } from "../../src/ledger/accounts";
import { AREAS } from "../../src/ledger/areas";
import { WORDS, say, type WordKey } from "../../src/ledger/words";

const OWN = join(__dirname, "..", "..", "src", "ledger");
const file = (n: string): string => readFileSync(join(OWN, n), "utf8");
/** The holes a text fills; the tenant's words may be left out of the
 * Arabic, which can say "the file" in its own way. */
const TENANT = new Set(["salaryFile", "SalaryFile", "payrollBank"]);
const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").filter((h) => !TENANT.has(h)).sort();
const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
  string]][];

describe("the ledger's words", () => {
  it("has English and Arabic for every key, with the same holes", () => {
    for (const [key, [en, ar]] of pairs) {
      expect([key, en.trim() === ""]).toEqual([key, false]);
      expect([key, ar.trim() === ""]).toEqual([key, false]);
      expect([key, holes(ar)]).toEqual([key, holes(en)]);
    }
  });

  it("writes the Arabic in Arabic letters, and marks it for review", () => {
    for (const [key, [, ar]] of pairs) {
      expect([key, /[؀-ۿ]/.test(ar)]).toEqual([key, true]);
    }
    for (const f of ["words.ts", "accounts.ts", "areas.ts"]) {
      expect(file(f)).toMatch(/NEEDS NATIVE REVIEW/);
      expect(file(f)).not.toMatch(/native[- ]reviewed|reviewed by a native/i);
    }
  });

  it("uses the app's decision words and makes no claim", () => {
    const all = pairs.map(([, [en]]) => en).join("\n");
    expect(all).not.toMatch(/\bapprov/i);
    expect(all).not.toMatch(/keka|compliant|certified|filing-ready|lawful/i);
    const names = ACCOUNTS.map((a) => a.name).join("\n");
    expect(names).not.toMatch(/recoverable|filing-ready|compliant|certified/i);
  });

  it("takes the client's words from the tenant, never its name", () => {
    const code = ["words.ts", "notes.ts", "audit.ts", "JournalsPage.tsx",
      "PaidCard.tsx", "matrix.ts"].map(file).join("\n");
    const names = "Zarqan|Najma|Mirsal|El Nilein|the ba" + "nk\\b";
    expect(code).not.toMatch(new RegExp(names, "i"));
    expect(say("en", "paid.title")).toMatch(/Mark the .+ as paid/);
    expect(say("en", "recon.waiting", { date: "27 October" }))
      .not.toMatch(/\{/);
  });

  it("gives every area both languages and keeps IT out", () => {
    for (const a of AREAS) {
      expect([a.id, a.label.en !== "" && a.label.ar !== ""])
        .toEqual([a.id, true]);
      expect([a.id, a.noIt, a.roles]).toEqual([a.id, true, ["hr", "gm"]]);
    }
  });
});
