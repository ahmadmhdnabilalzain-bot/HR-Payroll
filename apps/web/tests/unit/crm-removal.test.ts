import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildRegistry, registry } from "../../src/kernel/registry";

/**
 * Deleting the module leaves the rest standing (LEDGER 24dm: the master
 * has everything on and no switches; what makes a client copy safe is
 * the one-way dependency, ports with a fallback and industry as data).
 * "Delete" here means: take the crm module out of the registry, as
 * deleting its folders does, and see that nothing else notices.
 */
const all = registry().modules;
const without = all.filter((m) => m.id !== "crm");
const kept = buildRegistry(without);

describe("the registry without the crm module", () => {
  it("has the module to take out, and the rest after it", () => {
    expect(all.map((m) => m.id)).toContain("crm");
    expect(without).toHaveLength(all.length - 1);
  });

  it("passes check(): no clash, no module requiring crm", () => {
    expect(() => kept.check()).not.toThrow();
    for (const m of without) {
      expect(m.requires ?? [], m.id).not.toContain("crm");
    }
  });

  it("has no crm area, section, item kind, slice or action type", () => {
    const ids = kept.areas().map((a) => a.id);
    expect(ids.filter((i) => i.startsWith("crm."))).toEqual([]);
    expect(ids).not.toContain("setup.crm-templates");
    expect(kept.areas().filter((a) => a.group === "sales")).toEqual([]);
    expect(kept.sections()).not.toContain("crm");
    expect(kept.itemKinds().filter((k) => /crm/.test(k))).toEqual([]);
    expect(Object.keys(kept.slices().initial)).not.toContain("crm");
    expect([...kept.slices().reducers.keys()]
      .filter((t) => t.startsWith("crm-"))).toEqual([]);
    expect([...kept.audit().keys()].filter((t) => t.startsWith("crm-")))
      .toEqual([]);
  });

  it("the full registry did have all of them (the test can fail)", () => {
    const ids = registry().areas().map((a) => a.id);
    expect(ids.filter((i) => i.startsWith("crm."))).toHaveLength(9);
    expect(ids).toContain("setup.crm-templates");
    expect(registry().sections()).toContain("crm");
    expect(Object.keys(registry().slices().initial)).toContain("crm");
    expect(registry().ownerOf("area", "crm.quotes")).toBe("crm");
  });

  it("no other module's areas, notes, tasks or tiles name crm", () => {
    const named = (id: string): boolean => /^crm([.\-]|$)/.test(id);
    for (const m of without) {
      const own = [
        ...(m.areas?.() ?? []).flatMap((g) => g.areas.map((a) => a.id)),
        ...(m.notes?.() ?? []).map((n) => n.id),
        ...(m.tailNotes?.() ?? []).map((n) => n.id),
        ...(m.tasks?.() ?? []).map((t) => t.id),
        ...(m.tiles?.() ?? []).map((t) => t.id),
      ];
      expect(own.filter(named), m.id).toEqual([]);
      for (const g of m.areas?.() ?? []) {
        for (const a of g.areas) {
          if (typeof a.route !== "function") {
            expect(a.route.section, a.id).not.toBe("crm");
          }
        }
      }
    }
    expect(kept.notes().filter((n) => named(n.id))).toEqual([]);
    expect(kept.tasks().filter((t) => named(t.id))).toEqual([]);
  });

  it("the other notes and tasks still come from the others", () => {
    expect(kept.notes().length).toBe(registry().notes().length - 1);
    expect(kept.tasks().length).toBe(registry().tasks().length - 1);
    expect(registry().notes().map((n) => n.id)).toContain("crm");
    expect(kept.areas().length).toBe(registry().areas().length -
      registry().areas().filter((a) => registry().ownerOf("area", a.id)
        === "crm").length);
  });
});

/* ---- the registrations to remove ---------------------------------- */

const REPO = resolve(import.meta.dirname, "..", "..", "..", "..");
const OWN_NAME = /(^|[-_.])crm([-_.]|$)/i;
/** The module's own files: a folder or a file named for it. */
const ownedPath = (rel: string): boolean =>
  rel.split("/").some((seg) => OWN_NAME.test(seg));

/** What a real registration looks like: a path, an id, an identifier or
 * a quoted module name. The bare word "CRM" in a CV or a sentence, or
 * letters that happen to spell it, are not registrations. */
const REGISTRATION = new RegExp("(/crm\\b|\\bcrm[-._]|[-._\"']crm\\b|" +
  "\\bCrm[A-Z]|\\bCRM_|\\bcrm[A-Z]|registerCrm|\"crm\"|sales_(manager|rep))");

/** Files the test suite writes itself (leak-route lists, golden text):
 * the removal kit regenerates them (LEAK_ROUTES_WRITE=1, the golden
 * spec), so they are one registration, not one per file. */
const GENERATED = /^apps\/web\/e2e\/(leak-routes\.[dt]\/|golden\/)/;

function mentions(): string[] {
  const roots = ["apps/web/src", "apps/web/tests", "apps/web/e2e",
    "apps/web/scripts", "apps/web/package.json"];
  for (const p of readdirSync(join(REPO, "packages"))) {
    for (const d of ["src", "tests", "migrations", "package.json"]) {
      roots.push(`packages/${p}/${d}`);
    }
  }
  const out: string[] = [];
  const walk = (abs: string): void => {
    let st;
    try { st = statSync(abs); } catch { return; }
    const rel = relative(REPO, abs);
    if (st.isDirectory()) {
      if (/(^|\/)(node_modules|dist)$/.test(rel)) return;
      for (const n of readdirSync(abs)) walk(join(abs, n));
      return;
    }
    if (ownedPath(rel) || GENERATED.test(rel) ||
      !/\.(ts|tsx|json|mjs|sql|css|md)$/.test(rel)) {
      return;
    }
    if (REGISTRATION.test(readFileSync(abs, "utf8"))) out.push(rel);
  };
  roots.forEach((r) => walk(join(REPO, r)));
  return out.sort();
}

/**
 * Every file outside the crm folders and the files named for it that
 * says "crm" (real findings from a search of the sources, 30 Nov 2026).
 * A new stray registration fails this test loudly: add it here only
 * with a reason, and so to the list of things a client copy removes.
 */
const REGISTRATIONS_TO_REMOVE: Record<string, string> = {
  // The web app.
  "apps/web/src/api/contract.ts": "re-exports the crm shapes and the " +
    "shipped templates from @payroll/contract",
  "apps/web/src/nav/seats.ts": "seat grants sales_manager and " +
    "sales_rep, and crm area ids on the finance read grants",
  "apps/web/src/nav/biz.ts": "the Sales business lists the crm route " +
    "section as one group; without the module the group is empty and " +
    "the rest of Sales stays",
  "apps/web/tests/unit/search-pages.test.ts": "names the Sales pipeline " +
    "page; the kit drops that line with the module",
  "apps/web/tests/unit/shell-nav.test.ts": "expects crm pages under " +
    "Sales; the kit drops those lines with the module",
  "apps/web/src/setup/home/summary.ts": "the Setup home line for " +
    "setup.crm-templates",
  "apps/web/src/i18n/en/errors.ts": "CRM_* error texts (English)",
  "apps/web/src/i18n/ar/errors.ts": "CRM_* error texts (Arabic)",
  "apps/web/scripts/e2e-shards.mjs": "the crm e2e spec in a shard",
  "apps/web/e2e/shards.d/sales.json": "the sales group's shard list " +
    "(deleted whole by the kit)",
  // Generated lists (e2e/leak-routes.d and .t, e2e/golden) are not listed
  // here: the kit regenerates them (LEAK_ROUTES_WRITE=1, golden spec).
  // Web tests that list every module, area, action or state slice.
  "apps/web/tests/unit/boundaries.test.ts": "allows @payroll/engine/crm",
  "apps/web/tests/unit/helpers/optional-ids.ts": "id list the boundary " +
    "test scans; a missing folder is skipped, so harmless to leave",
  "apps/web/tests/unit/module-boundary.test.ts": "fixtures and the " +
    "known-exception list name crm; harmless to leave",
  "apps/web/tests/unit/kernel-registry.test.ts": "the inbox note and " +
    "task id lists name crm (its areas, action types and state keys " +
    "live in src/crm/kernel.expect.ts and go with the folder)",
  // The packages.
  "packages/api/src/app.ts": "mounts registerCrmRoutes",
  "packages/api/tests/helpers/api-flow.ts": "crm in the flow helper",
  "packages/api/tests/helpers/seed-rows.ts": "crm seed rows",
  "packages/api/tests/leak.test.ts": "crm tables in the leak test",
  "packages/api/tests/wfh-settings.test.ts": "lists crm_contacts.title " +
    "as a personal-data column",
  "packages/contract/src/errors.ts": "re-exports the crm error codes",
  "packages/contract/src/examples.ts": "re-exports the crm examples",
  "packages/contract/src/index.ts": "re-exports crm, crm-templates, " +
    "crm-api",
  "packages/contract/src/registry.ts": "adds the crm routes to the table",
  "packages/contract/src/routes.ts": "adds the crm route paths",
  "packages/engine/package.json": "the ./crm export",
  "packages/engine/tests/purity.test.ts": "the ./crm entry point map",
};
/* Also removed with the module, but with no "crm" in the text:
 * apps/web/src/nav/groups.ts holds the group "sales" (only crm areas
 * use it: asserted above), and migration 951_crm.sql, the crm folders
 * of packages/api and packages/engine, and the crm-named files of
 * packages/contract are found by name. */

describe("the registrations a client copy removes", () => {
  it("are exactly the listed files (a stray one fails here)", () => {
    expect(mentions()).toEqual(Object.keys(REGISTRATIONS_TO_REMOVE).sort());
  });

  it("the module's own files are found by folder and by name", () => {
    const names = (dir: string): string[] => readdirSync(join(REPO, dir));
    expect(names("apps/web/src")).toContain("crm");
    expect(names("packages/api/src")).toContain("crm");
    expect(names("packages/engine/src")).toContain("crm");
    expect(names("packages/api/migrations")).toContain("951_crm.sql");
    expect(names("packages/contract/src")).toEqual(expect.arrayContaining([
      "crm.ts", "crm-api.ts", "crm-templates.ts", "routes-crm.ts"]));
  });

  it("the kernel, the shell and finance are not on the list", () => {
    const keys = Object.keys(REGISTRATIONS_TO_REMOVE);
    for (const k of keys) {
      expect(k).not.toMatch(
        /\/(kernel|shell|ledger|payables|recon|payrun|pay|people)\//);
    }
    expect(readFileSync(join(REPO, "apps/web/src/nav/groups.ts"), "utf8"))
      .toContain('"sales"');
  });
});
