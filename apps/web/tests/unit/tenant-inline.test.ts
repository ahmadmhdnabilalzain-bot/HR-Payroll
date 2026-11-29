import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { hitsIn, sourceFiles, withoutComments }
  from "../helpers/inline-strings";

/**
 * The words of one client in the text of the code itself (LEDGER 24bs,
 * review F13 and F14). The catalogue scan (tenant-forbidden) never sees
 * a string written inside a screen, a navigation label, an API message
 * or the contract copy. This scan reads those: comments are removed, so
 * only text a person can see (or a key that names the demo bank) counts.
 *
 * It is a ratchet like the catalogue scan. `tenant-inline.baseline.json`
 * lists, per file, how many hits each pattern has today. A new file with
 * a hit, or a file with more hits than listed, fails. A cleaned file is
 * reported (stale) and never fails; rewrite the baseline with
 * `TENANT_INLINE_WRITE=1`. The fix is to say the word through
 * `apps/web/src/tenant/say.ts` (theEmployer, payrollBank, salaryFile),
 * never to raise the baseline. Left out: the catalogues (their own
 * scan), the demo data (the demo bank's own, its own scan) and the
 * tenant mechanism itself.
 */
const ROOT = join(__dirname, "..", "..", "..", "..");
const BASELINE = join(__dirname, "tenant-inline.baseline.json");
const DIRS = ["apps/web/src", "packages/contract/src", "packages/api/src"];
const SKIP = /\/i18n\/|\/demo\/data\/|\/tenant\/|\/mock\/seed/;

/** The employee's own bank words are generic (tenant spec 8.1). */
const GENERIC = "(?! (?:letter|details|account|statement|reference|" +
  "table)\\b)";

const PATTERNS = {
  theBank: new RegExp(`\\bthe bank(?:'s)?\\b${GENERIC}`, "gi"),
  zarqan: /Zarqan|زرقان|zarqan-demo/g,
  numberPrefix: /\bZD?B-|\bZDB\d/g,
  salaryFile: /salary files?\b/gi,
} as const;
type Name = keyof typeof PATTERNS;
type Counts = Partial<Record<Name, number>>;

function scan(): Record<string, Counts> {
  const out: Record<string, Counts> = {};
  for (const d of DIRS) {
    for (const f of sourceFiles(join(ROOT, d))) {
      if (SKIP.test(f)) continue;
      for (const [name, re] of Object.entries(PATTERNS)) {
        const hits = hitsIn(f, ROOT, re);
        const file = hits[0]?.file;
        if (file === undefined) continue;
        (out[file] ??= {})[name as Name] = hits.length;
      }
    }
  }
  return out;
}

const now = scan();
const base: Record<string, Counts> = existsSync(BASELINE)
  ? JSON.parse(readFileSync(BASELINE, "utf8")) as Record<string, Counts>
  : {};

describe("client words in the code's own text", () => {
  it("scans a real tree", () => {
    expect(Object.keys(now).length).toBeGreaterThan(20);
  });

  it("the scanner skips comments and keeps strings", () => {
    const code = withoutComments(
      "// the bank here\n/* Zarqan */ const a = \"the bank // x\";\n" +
      "const b = `salary file`; // trailing Zarqan\n");
    expect(code).not.toContain("Zarqan");
    expect(code).toContain("the bank // x");
    expect(code).toContain("salary file");
  });

  it("each pattern catches a planted word and spares a generic one", () => {
    const hit = (n: Name, s: string): number =>
      (s.match(PATTERNS[n]) ?? []).length;
    expect(hit("theBank", "Ask the bank to confirm")).toBe(1);
    expect(hit("theBank", "Send the bank letter")).toBe(0);
    expect(hit("zarqan", "Zarqan Demo Bank, زرقان")).toBe(2);
    expect(hit("numberPrefix", "ZB-1042 and ZDB-77 and ZDB12")).toBe(3);
    expect(hit("salaryFile", "The salary file and Salary Files")).toBe(2);
  });

  it("no file has a hit above its baseline (say it through say.ts)", () => {
    const worse: string[] = [];
    for (const [file, counts] of Object.entries(now)) {
      for (const [name, n] of Object.entries(counts)) {
        const was = base[file]?.[name as Name] ?? 0;
        if (n > was) worse.push(`${file} ${name}: ${was} -> ${n}`);
      }
    }
    if (process.env["TENANT_INLINE_WRITE"] === "1") {
      writeFileSync(BASELINE, `${JSON.stringify(now, null, 1)}\n`);
      return;
    }
    expect(worse).toEqual([]);
  });

  it("reports (never fails on) a file cleaned since the baseline", () => {
    const stale = Object.keys(base).filter((f) => now[f] === undefined);
    // A list, not a failure: rewrite with TENANT_INLINE_WRITE=1.
    expect(Array.isArray(stale)).toBe(true);
  });
});
