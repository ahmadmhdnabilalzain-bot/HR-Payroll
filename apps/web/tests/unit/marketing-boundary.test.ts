import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Marketing sits beside CRM, never inside it: it reaches CRM only
 * through src/marketing/ports.ts, and the one file that imports the crm
 * folder is wiring/marketing-crm.adapter.ts. The core, finance and
 * every other module never name marketing, so deleting the folder
 * leaves everything standing.
 */
const REPO = resolve(import.meta.dirname, "..", "..", "..", "..");
const WEB = "apps/web/src";

function sources(dir: string): string[] {
  const out: string[] = [];
  const walk = (abs: string): void => {
    for (const name of readdirSync(abs)) {
      const p = join(abs, name);
      if (statSync(p).isDirectory()) {
        if (name !== "node_modules" && name !== "dist") walk(p);
      } else if (/\.(ts|tsx)$/.test(name)) out.push(relative(REPO, p));
    }
  };
  walk(join(REPO, dir));
  return out.sort();
}

const IMPORT = /(?:from\s*|import\s*\(\s*|import\s+)["']([^"']+)["']/g;
const importsOf = (file: string): string[] =>
  [...readFileSync(join(REPO, file), "utf8").matchAll(IMPORT)]
    .map((m) => m[1]!);

const NAMES_CRM = /(^|[/\-_])crm([/\-_]|$)|^@payroll\/engine\/crm/;
const ALL = sources(WEB);
const OWN = ALL.filter((f) => f.startsWith(`${WEB}/marketing/`));
const ADAPTER = `${WEB}/wiring/marketing-crm.adapter.ts`;

describe("marketing never names CRM", () => {
  it("scans the module", () => {
    expect(OWN.length).toBeGreaterThan(30);
  });

  it("no marketing file imports crm, sales, insights or the engine crm", () => {
    for (const f of OWN) {
      for (const i of importsOf(f)) {
        expect(NAMES_CRM.test(i), `${f} imports ${i}`).toBe(false);
        expect(/^\.\.\/(sales|insights)(\/|$)/.test(i),
          `${f} imports ${i}`).toBe(false);
      }
    }
  });

  it("takes only meOf from payrun, as CRM does, and no other module", () => {
    const FOLDERS = ["crm", "sales", "insights", "stock", "purchase",
      "ledger", "payables", "recon", "pay", "people"];
    for (const f of OWN) {
      for (const i of importsOf(f).filter((x) => x.startsWith(".."))) {
        const top = i.split("/")[1];
        expect(FOLDERS, `${f} imports ${i}`).not.toContain(top);
        if (top === "payrun") expect(i).toBe("../payrun/flow/view");
      }
    }
  });
});

describe("nothing outside marketing names it", () => {
  const OUTSIDE = ALL.filter((f) => !OWN.includes(f) && f !== ADAPTER);

  it("the one adapter is the only crm-importing marketing file", () => {
    expect(ALL).toContain(ADAPTER);
    expect(importsOf(ADAPTER).some((i) => i.includes("../crm/"))).toBe(true);
  });

  it("no file outside imports a marketing path", () => {
    const bad = OUTSIDE.filter((f) => importsOf(f).some((i) =>
      /(^|\/)marketing(\/|$|[-.])/.test(i)));
    expect(bad).toEqual([]);
  });

  it.each(["ledger", "payables", "recon", "reports", "shell", "payrun",
    "pay", "people", "tenant"])("finance folder %s never imports marketing",
  (d) => {
    const files = ALL.filter((f) => f.startsWith(`${WEB}/${d}/`));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      expect(importsOf(f).filter((i) => /marketing/i.test(i)), f)
        .toEqual([]);
    }
  });

  it("the kernel registry names no module", () => {
    const reg = readFileSync(join(REPO, WEB, "kernel/registry.ts"), "utf8");
    expect(reg).toContain("import.meta.glob");
    expect(reg).not.toMatch(/marketing/i);
    expect(reg).not.toMatch(/crm/i);
  });
});
