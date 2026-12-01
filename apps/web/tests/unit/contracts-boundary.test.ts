import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { filesUnder, readWeb, WEB_ROOT } from "../helpers/files";

/**
 * Contract rule 1 (docs/specs/2026-11-30-commercial-modules-contract.md):
 * the dependency runs one way. Contracts may use the core; ledger,
 * payables, finance, sales, purchase, CRM and stock never name it, and it
 * reaches the documents, CRM, purchase and supplier records only through
 * ports.ts, installed by wiring/contracts-*.adapter.ts. Deleting the
 * folder and those four adapter files leaves everything standing.
 */
const SRC = filesUnder("src", [".ts", ".tsx"]);
const IMPORT = /(?:from\s*|import\s*\(\s*|import\s+)["']([^"']+)["']/g;
const importsOf = (f: string): string[] =>
  [...readWeb(f).matchAll(IMPORT)].map((m) => m[1]!);

const NAMES = /(^|[/\-_.])contracts([/\-_.]|$)/;
const OWN = (f: string): boolean => f.startsWith("src/contracts/") ||
  /^src\/wiring\/contracts-[a-z]+\.adapter\.ts$/.test(f);
const OUTSIDE = SRC.filter((f) => !OWN(f));

/** The folders that must never name Contracts (a list in one string). */
const NEVER = ("ledger payables recon reports books budgets assets sales " +
  "purchase stock docs einvoice shell pay people tenant crm").split(" ");

const topFolder = (file: string, spec: string): string | null => {
  if (!spec.startsWith(".")) return null;
  const abs = resolve(WEB_ROOT, dirname(file), spec);
  const rel = relative(join(WEB_ROOT, "src"), abs);
  return rel.startsWith("..") ? "(outside)" : rel.split("/")[0]!;
};

describe("one-way dependency: nothing names Contracts", () => {
  it("scans a real number of files", () => {
    expect(OUTSIDE.length).toBeGreaterThan(1000);
    expect(SRC.filter(OWN).length).toBeGreaterThan(30);
  });

  it("no file outside the module and its adapters imports it", () => {
    const bad = OUTSIDE.filter((f) => importsOf(f).some((i) =>
      i.startsWith(".") && NAMES.test(i)));
    expect(bad).toEqual([]);
  });

  // A client copy that deleted a module has no such folder to scan.
  const THERE = NEVER.filter((d) => SRC.some((f) =>
    f.startsWith(`src/${d}/`)));
  it.each(THERE)("web folder %s never imports it", (d) => {
    const files = SRC.filter((f) => f.startsWith(`src/${d}/`));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      expect(importsOf(f).filter((i) => NAMES.test(i)), f).toEqual([]);
    }
  });

  it("the posting hook does not know Contracts, and it has no postings",
    () => {
      const books = SRC.includes("src/ledger/books.ts")
        ? readWeb("src/ledger/books.ts") : "";
      expect(books).not.toMatch(/contracts/i);
      expect(SRC).not.toContain("src/contracts/postings.ts");
    });

  it("the kernel finds the module by glob and names it nowhere", () => {
    expect(readWeb("src/kernel/registry.ts")).not.toMatch(/contracts/i);
  });
});

describe("Contracts reaches the core, never another module", () => {
  const own = SRC.filter((f) => f.startsWith("src/contracts/"));
  const ALLOWED = ["components", "demo", "home", "i18n", "kernel", "nav",
    "signoff", "tenant", "ui"];

  it("imports only the documented core folders", () => {
    const used = new Set<string>();
    for (const f of own) {
      for (const i of importsOf(f)) {
        const top = topFolder(f, i);
        if (top !== null && top !== "contracts") used.add(top);
      }
    }
    for (const u of used) expect(ALLOWED, u).toContain(u);
  });

  it("never imports documents, CRM, purchase, payables, stock, sales or "
    + "the ledger", () => {
    const OTHERS = [...NEVER.filter((x) => x !== "tenant"), "wiring"];
    for (const f of own) {
      for (const i of importsOf(f)) {
        expect(OTHERS, `${f} imports ${i}`).not.toContain(topFolder(f, i));
      }
    }
  });

  it("the adapters take only ports.ts from this module", () => {
    for (const f of SRC.filter((x) => /wiring\/contracts-/.test(x))) {
      const mine = importsOf(f).filter((i) => i.includes("contracts/"));
      expect(mine, f).toEqual(["../contracts/ports"]);
    }
  });
});
