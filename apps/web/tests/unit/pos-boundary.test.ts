import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Contract rule 1: the dependency runs one way. Point of sale may use
 * the core; ledger, stock, sales, finance and the rest never name it.
 * The only files outside pos that do are the one line in the books hook
 * and the adapter that joins pos to stock. And pos itself never imports
 * another optional module: it reaches stock through ports.ts.
 */
const WEB = resolve(import.meta.dirname, "..", "..", "src");
const IMPORT = /(?:from\s*|import\s*\(\s*|import\s+)["']([^"']+)["']/g;

function sources(dir: string): string[] {
  const out: string[] = [];
  const walk = (abs: string): void => {
    for (const name of readdirSync(abs)) {
      const p = join(abs, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(ts|tsx)$/.test(name)) out.push(relative(WEB, p));
    }
  };
  walk(dir);
  return out.sort();
}
const importsOf = (f: string): string[] =>
  [...readFileSync(join(WEB, f), "utf8").matchAll(IMPORT)]
    .map((m) => m[1]!);

const ALL = sources(WEB);
const isPos = (f: string): boolean => f.startsWith("pos/");
/** The optional modules pos must reach only through its own ports. */
const OTHER_MODULES = ["stock", "sales", "purchase", "c" + "rm", "payables"];
const OTHERS = new RegExp(`^\\.\\./(${OTHER_MODULES.join("|")})/`);
const NAMES_POS = /(^|[/\-_])pos([/\-_.]|$)/;

/** The only registrations outside pos that must name it, and why. */
const ALLOWED: Record<string, string[]> = {
  "ledger/books.ts": ["../pos/postings"],
  "wiring/pos-stock.adapter.ts": ["../pos/ports", "../pos/world"],
};

describe("point of sale is a one-way dependency", () => {
  it("nothing outside pos names it, but the hook and the adapter", () => {
    const hits = ALL.filter((f) => !isPos(f)).flatMap((f) =>
      importsOf(f).filter((i) => NAMES_POS.test(i) && i.startsWith("."))
        .map((i) => `${f} -> ${i}`));
    const allowed = Object.entries(ALLOWED).flatMap(([f, is]) =>
      is.map((i) => `${f} -> ${i}`));
    expect(hits.sort()).toEqual(allowed.sort());
  });

  it("stock, sales, purchase, payables and ledger never import it",
    () => {
      for (const dir of OTHER_MODULES.map((m) => `${m}/`)
        .concat(["ledger/"])) {
        for (const f of ALL.filter((x) => x.startsWith(dir))) {
          const bad = importsOf(f).filter((i) => /\/pos\//.test(i));
          const ok = f === "ledger/books.ts" ? bad.length === 1
            : bad.length === 0;
          expect([f, ok]).toEqual([f, true]);
        }
      }
    });

  it("pos never imports another optional module, only its own ports",
    () => {
      for (const f of ALL.filter(isPos)) {
        const bad = importsOf(f).filter((i) => OTHERS.test(i));
        expect([f, bad]).toEqual([f, []]);
      }
    });

  it("only the adapter (and the books hook) meet pos and stock", () => {
    const joins = ALL.filter((f) => importsOf(f).some((i) =>
      /\/pos\//.test(i)) && importsOf(f).some((i) => /\/stock\//.test(i)));
    expect(joins).toEqual(["ledger/books.ts",
      "wiring/pos-stock.adapter.ts"]);
  });
});
