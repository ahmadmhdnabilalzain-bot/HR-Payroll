import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Contract rule 1, for the helpdesk's server side: the dependency runs
 * one way. The helpdesk (contract shapes, the engine's SLA maths, the
 * API routes and migration) may use the core; nothing in the core names
 * it, so deleting its files and the registrations listed here leaves
 * the rest standing. The web side has its own test
 * (helpdesk-boundary.test.ts). Only shipped sources are read.
 */
const REPO = resolve(import.meta.dirname, "..", "..", "..", "..");
const PKGS = readdirSync(join(REPO, "packages"));

function files(dir: string, ext: RegExp): string[] {
  const out: string[] = [];
  const walk = (abs: string): void => {
    let st;
    try { st = statSync(abs); } catch { return; }
    if (st.isDirectory()) {
      if (/(^|\/)(node_modules|dist)$/.test(abs)) return;
      for (const n of readdirSync(abs)) walk(join(abs, n));
    } else if (ext.test(abs)) out.push(relative(REPO, abs));
  };
  walk(join(REPO, dir));
  return out.sort();
}

const SRC = PKGS.flatMap((p) => files(`packages/${p}/src`, /\.ts$/));
const IMPORT = /(?:from\s*|import\s*\(\s*|import\s+)["']([^"']+)["']/g;
const importsOf = (f: string): string[] =>
  [...readFileSync(join(REPO, f), "utf8").matchAll(IMPORT)]
    .map((m) => m[1]!);

const NAMES = /(^|[/\-_])helpdesk([/\-_]|$)|^@payroll\/engine\/helpdesk/;
const OWN_NAME = /(^|[-_.])helpdesk([-_.]|$)/i;
/** The module's own files: a folder or a file named for it. */
const own = (rel: string): boolean =>
  rel.split("/").some((seg) => OWN_NAME.test(seg));
const OUTSIDE = SRC.filter((f) => !own(f));

/** The only registrations that must name the helpdesk, and why. */
const ALLOWED_NAMING: Record<string, string[]> = {
  "packages/api/src/app.ts": ["./routes/helpdesk"], // mounts the routes
  "packages/contract/src/index.ts": ["./helpdesk", "./helpdesk-api"],
  "packages/contract/src/errors.ts": ["./errors-helpdesk"],
  "packages/contract/src/examples.ts": ["./examples-helpdesk"],
  "packages/contract/src/registry.ts": ["./registry-helpdesk"],
  "packages/contract/src/routes.ts": ["./routes-helpdesk"],
};

describe("helpdesk server side: one-way dependency", () => {
  it("scans a real number of files", () => {
    expect(SRC.length).toBeGreaterThan(1000);
    expect(SRC.filter(own).length).toBeGreaterThanOrEqual(10);
  });

  it("only the listed registrations import a helpdesk path", () => {
    const found: Record<string, string[]> = {};
    for (const f of OUTSIDE) {
      const hits = importsOf(f).filter((i) => NAMES.test(i));
      if (hits.length > 0) found[f] = hits;
    }
    expect(found).toEqual(ALLOWED_NAMING);
  });

  it.each(["ledger", "payables", "payroll", "people", "expenses",
    "tenant", "audit"])("api folder %s never imports the helpdesk", (d) => {
    const list = SRC.filter((f) => f.startsWith(`packages/api/src/${d}/`));
    expect(list.length).toBeGreaterThan(0);
    for (const f of list) {
      expect(importsOf(f).filter((i) => NAMES.test(i)), f).toEqual([]);
    }
  });

  it("the helpdesk reaches only a few core folders of the api", () => {
    const API = "packages/api/src";
    const used = new Set<string>();
    for (const f of SRC.filter((x) => x.startsWith(`${API}/helpdesk/`))) {
      for (const i of importsOf(f)) {
        if (!i.startsWith("..")) continue;
        const top = resolve(REPO, f, "..", i);
        const rel = relative(join(REPO, API), top).split("/")[0]!;
        if (rel !== "helpdesk") used.add(rel);
      }
    }
    // errors, db, request context, tenant read.
    expect([...used].sort()).toEqual(["coded-error", "db", "http",
      "tenant"]);
  });

  it("the route file takes one ledger helper, its error mapper", () => {
    const f = "packages/api/src/routes/helpdesk.ts";
    expect(importsOf(f).filter((i) => i.includes("ledger")))
      .toEqual(["../ledger/api-errors"]);
  });

  it("the engine entry point is pure and used only by the api", () => {
    const users = SRC.filter((f) => importsOf(f).includes(
      "@payroll/engine/helpdesk"));
    expect(users.every((f) => f.startsWith("packages/api/src/helpdesk/")))
      .toBe(true);
    for (const f of SRC.filter((x) =>
      x.startsWith("packages/engine/src/helpdesk/"))) {
      expect(importsOf(f).every((i) => i.startsWith("./")), f).toBe(true);
    }
  });
});

/** Files outside the module's own that say "helpdesk": what a client
 * copy without the helpdesk removes (a stray one fails loudly). */
const REGISTRATIONS_TO_REMOVE: Record<string, string> = {
  "packages/api/src/app.ts": "mounts registerHelpdeskRoutes",
  "packages/api/src/security/support-routes.ts": "maps the helpdesk " +
    "read routes to the helpdesk-read support scope (names only)",
  "packages/api/tests/helpers/api-flow.ts": "helpdesk in the flow helper",
  "packages/api/tests/helpers/security-support-seats-flow.ts":
    "grants helpdesk-read in the support seat flow",
  "packages/api/tests/helpers/seed-rows.ts": "helpdesk seed rows",
  "packages/api/tests/leak.test.ts": "helpdesk routes have their own " +
    "tests, so the leak test skips them",
  "packages/api/tests/security-support-holder.test.ts":
    "helpdesk-read cases for a seat holder without the header",
  "packages/api/tests/security-support-routes.test.ts":
    "helpdesk-read route cases for a support seat",
  "packages/api/tests/security-support.test.ts":
    "helpdesk-read scope cases",
  "packages/contract/src/errors.ts": "re-exports the helpdesk errors",
  "packages/contract/src/examples.ts": "re-exports the examples",
  "packages/contract/src/index.ts": "re-exports helpdesk, helpdesk-api",
  "packages/contract/src/registry.ts": "adds the helpdesk schemas",
  "packages/contract/src/routes.ts": "adds the helpdesk routes",
  "packages/contract/src/security-support.ts":
    "the helpdesk-read support scope",
  "packages/engine/package.json": "the ./helpdesk export",
  "packages/engine/tests/purity.test.ts": "lists the helpdesk entry",
};

describe("the helpdesk server registrations a client copy removes", () => {
  const all = PKGS.flatMap((p) => ["src", "tests", "migrations"]
    .flatMap((d) => files(`packages/${p}/${d}`, /\.(ts|sql|json)$/))
    .concat([`packages/${p}/package.json`]));
  const mentions = all.filter((f) => !own(f) && /helpdesk/i.test(
    readFileSync(join(REPO, f), "utf8"))).sort();

  it("are exactly the listed files", () => {
    expect(mentions).toEqual(Object.keys(REGISTRATIONS_TO_REMOVE).sort());
  });

  it("the module's own files are found by folder and by name", () => {
    expect(readdirSync(join(REPO, "packages/api/src")))
      .toContain("helpdesk");
    expect(readdirSync(join(REPO, "packages/engine/src")))
      .toContain("helpdesk");
    expect(readdirSync(join(REPO, "packages/api/migrations")))
      .toContain("2142_helpdesk.sql");
    expect(readdirSync(join(REPO, "packages/contract/src")))
      .toEqual(expect.arrayContaining(["helpdesk.ts", "helpdesk-api.ts",
        "routes-helpdesk.ts", "errors-helpdesk.ts"]));
  });
});
