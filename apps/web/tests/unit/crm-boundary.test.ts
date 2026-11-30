import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Contract rule 1 (docs/specs/2026-11-30-commercial-modules-contract.md):
 * the dependency runs one way. CRM may use the core; the core never
 * names CRM. Industry is data and other modules are reached through
 * ports.ts, so deleting the crm folders leaves everything standing.
 * Tests, e2e and docs are out of scope; only shipped sources are read.
 */
const REPO = resolve(import.meta.dirname, "..", "..", "..", "..");
const WEB = "apps/web/src";
const pkgSrc = (p: string): string => `packages/${p}/src`;

function sources(dir: string): string[] {
  const out: string[] = [];
  const walk = (abs: string): void => {
    for (const name of readdirSync(abs)) {
      const p = join(abs, name);
      if (statSync(p).isDirectory()) {
        if (name !== "node_modules" && name !== "dist") walk(p);
      } else if (/\.(ts|tsx)$/.test(name)) {
        out.push(relative(REPO, p));
      }
    }
  };
  walk(join(REPO, dir));
  return out.sort();
}

const IMPORT = /(?:from\s*|import\s*\(\s*|import\s+)["']([^"']+)["']/g;
const importsOf = (file: string): string[] =>
  [...readFileSync(join(REPO, file), "utf8").matchAll(IMPORT)]
    .map((m) => m[1]!);

/** Does an import specifier name a CRM path or the engine's crm? */
const NAMES_CRM = /(^|[/\-_])crm([/\-_]|$)|^@payroll\/engine\/crm/;

/** The module's own files: its folders, and files named for it. */
const OWN_DIRS = [`${WEB}/crm/`, `${pkgSrc("api")}/crm/`,
  `${pkgSrc("engine")}/crm/`];
const OWN_NAME = /(^|[-_.])crm([-_.]|$)/i;
const isCrm = (f: string): boolean =>
  OWN_DIRS.some((d) => f.startsWith(d)) ||
  OWN_NAME.test(f.split("/").pop()!);

const ALL = [WEB, ...readdirSync(join(REPO, "packages")).map(pkgSrc)]
  .flatMap(sources);
const OUTSIDE = ALL.filter((f) => !isCrm(f));

/**
 * The only registrations that must name CRM, and why. Everything else
 * is found by glob (the kernel) or by the contract package (the web
 * shim `src/api/contract.ts` imports "@payroll/contract" and so never
 * names a crm path).
 */
const ALLOWED_NAMING_CRM: Record<string, string[]> = {
  "packages/api/src/app.ts": ["./routes/crm"], // mounts the routes
  "packages/contract/src/index.ts": ["./crm", "./crm-templates",
    "./crm-api"], // the package barrel re-exports the shapes
  "packages/contract/src/errors.ts": ["./errors-crm"], // error codes
  "packages/contract/src/examples.ts": ["./examples-crm"], // examples
  "packages/contract/src/registry.ts": ["./registry-crm"], // route table
  "packages/contract/src/routes.ts": ["./routes-crm"], // route paths
};

describe("one-way dependency: nothing in the core names CRM", () => {
  it("scans a real number of files", () => {
    expect(ALL.length).toBeGreaterThan(1000);
    expect(OUTSIDE.length).toBeGreaterThan(1000);
  });

  it("only the listed registrations import a crm path", () => {
    const found: Record<string, string[]> = {};
    for (const f of OUTSIDE) {
      const hits = importsOf(f).filter((i) => NAMES_CRM.test(i));
      if (hits.length > 0) found[f] = hits;
    }
    expect(found).toEqual(ALLOWED_NAMING_CRM);
  });

  it("no web file outside src/crm imports the crm folder", () => {
    const bad = OUTSIDE.filter((f) => f.startsWith(`${WEB}/`) &&
      importsOf(f).some((i) => NAMES_CRM.test(i)));
    expect(bad).toEqual([]);
  });

  it("nobody outside CRM imports @payroll/engine/crm", () => {
    const bad = OUTSIDE.filter((f) => importsOf(f).includes(
      "@payroll/engine/crm"));
    expect(bad).toEqual([]);
  });

  it("the kernel finds modules by glob and names no module", () => {
    const reg = readFileSync(join(REPO, WEB, "kernel/registry.ts"),
      "utf8");
    expect(reg).toContain('import.meta.glob');
    expect(reg).not.toMatch(/crm/i);
  });

  it.each(["ledger", "payables", "recon", "reports", "shell", "payrun",
    "pay", "people", "tenant"])("web folder %s never imports crm", (d) => {
    const files = ALL.filter((f) => f.startsWith(`${WEB}/${d}/`));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      expect(importsOf(f).filter((i) => NAMES_CRM.test(i)), f).toEqual([]);
    }
  });

  it.each(["ledger", "payables"])("api finance folder %s never imports " +
    "the crm folder", (d) => {
    const files = ALL.filter((f) => f.startsWith(`${pkgSrc("api")}/${d}/`));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      expect(importsOf(f).filter((i) => NAMES_CRM.test(i)), f).toEqual([]);
    }
  });

  it("the contract and engine core never import their crm files", () => {
    const core = OUTSIDE.filter((f) => f.startsWith(pkgSrc("engine")) ||
      f.startsWith(pkgSrc("demo-data")) || f.startsWith(pkgSrc("wps")));
    for (const f of core) {
      expect(importsOf(f).filter((i) => NAMES_CRM.test(i)), f).toEqual([]);
    }
  });
});

/** The first folder a relative import reaches, or null if it stays. */
function topFolder(file: string, spec: string, root: string):
  string | null {
  if (!spec.startsWith(".")) return null;
  const abs = resolve(REPO, dirname(file), spec);
  const rel = relative(join(REPO, root), abs);
  if (rel.startsWith("..")) return `(outside ${root})`;
  return rel.split("/")[0]!;
}

describe("CRM reaches the core, never finance internals", () => {
  const web = ALL.filter((f) => f.startsWith(`${WEB}/crm/`));

  /** Core folders CRM may use (crm -> core is allowed), and why. */
  const WEB_ALLOWED: Record<string, string> = {
    api: "the one place the contract package is imported (shapes)",
    demo: "the store: state, route, audit state, data types",
    ui: "Money, RowLink, Toast, mask, buttons: the shared shells",
    components: "the explain drawer",
    pdf: "the letterhead PDF engine",
    kernel: "defineModule and the module UI hooks",
    nav: "the seat grants and area types",
    lib: "the shared CSV writer",
    i18n: "format helpers and the language provider",
    home: "session-rows: notes and tasks rows for Home",
    signoff: "helpers meOf only (as payables does): who is signed in",
  };

  it("scans the module's files", () => {
    expect(web.length).toBeGreaterThan(40);
  });

  it("imports only the documented core folders", () => {
    const used = new Set<string>();
    for (const f of web) {
      for (const i of importsOf(f)) {
        const top = topFolder(f, i, WEB);
        if (top !== null && top !== "crm") used.add(top);
      }
    }
    for (const u of used) expect(Object.keys(WEB_ALLOWED), u).toContain(u);
    expect([...used].sort()).toEqual(Object.keys(WEB_ALLOWED).sort());
  });

  it("never imports ledger, payables, recon or the other finance", () => {
    const FINANCE = ["ledger", "payables", "recon", "reports", "shell",
      "pay", "people", "tenant", "otherpay", "payhist", "payfx"];
    for (const f of web) {
      for (const i of importsOf(f)) {
        const top = topFolder(f, i, WEB);
        expect(FINANCE, `${f} imports ${i}`).not.toContain(top);
      }
    }
  });

  it("takes only one helper from signoff and one from home", () => {
    const specs = (folder: string): string[] => web.flatMap((f) =>
      importsOf(f).filter((i) => topFolder(f, i, WEB) === folder));
    expect(new Set(specs("signoff"))).toEqual(new Set([
      "../signoff/helpers"]));
    expect(new Set(specs("home"))).toEqual(new Set([
      "../home/inbox/session-rows"]));
  });

  it("reaches sales and stock only through ports.ts", () => {
    const names = /sales|stock|invoice|inventory/i;
    const bad = web.filter((f) => f !== `${WEB}/crm/ports.ts`).flatMap(
      (f) => importsOf(f).filter((i) => i.startsWith("..") &&
        names.test(i) && !i.startsWith("../ui/")).map((i) => `${f} ${i}`));
    expect(bad).toEqual([]);
  });

  it("the api crm folder uses the same few core helpers", () => {
    const API = pkgSrc("api");
    const files = ALL.filter((f) => f.startsWith(`${API}/crm/`));
    const used = new Set<string>();
    for (const f of files) {
      for (const i of importsOf(f)) {
        const top = topFolder(f, i, API);
        if (top !== null && top !== "crm") used.add(top);
      }
    }
    // errors, db, request context, audit trail and tenant read.
    expect([...used].sort()).toEqual(["audit", "coded-error", "db",
      "http", "tenant"]);
  });

  it("the api route file takes one ledger helper, its error mapper", () => {
    const f = `${pkgSrc("api")}/routes/crm.ts`;
    const ledger = importsOf(f).filter((i) => i.includes("ledger"));
    expect(ledger).toEqual(["../ledger/api-errors"]);
    expect(importsOf(f).some((i) => i.includes("payables"))).toBe(false);
  });
});
