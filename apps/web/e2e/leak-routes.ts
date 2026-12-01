import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The routes the leak scan walks, per seat. They live in one file per
 * module in `e2e/leak-routes.d/` (`core.json` for the routes no area
 * names), so adding a module adds a file instead of editing one long
 * list. `tests/unit/leak-routes.test.ts` keeps the files honest
 * (`LEAK_ROUTES_WRITE=1` rewrites them) and node reads them here, since
 * the specs run in node and cannot ask the app's registry.
 */
const DIR = join(import.meta.dirname, "leak-routes.d");
/**
 * The routes behind the hiring switches (six hiring extras, all OFF by
 * default). They are kept out of `leak-routes.d` so the golden text never
 * walks them; the leak scan turns the switches on as HR and walks them.
 * One file per module, written by the unit test.
 */
const ON_DIR = join(import.meta.dirname, "leak-routes.s");
/** The other tenants' full lists, one file each (the unit test writes
 * them). */
const TENANT_DIR = join(import.meta.dirname, "leak-routes.t");

export type LeakRoutes = Record<string, string[]>;

/**
 * The routes to walk: the default tenant's (the golden text reads the
 * same list), or, given a tenant id, that tenant's own list.
 */
export function leakRoutes(tenant: string | null = null): LeakRoutes {
  if (tenant !== null) {
    return JSON.parse(readFileSync(join(TENANT_DIR, `${tenant}.json`),
      "utf8")) as LeakRoutes;
  }
  return readRoutes(DIR);
}

/** The routes of the hiring switches (see ON_DIR). */
export function leakRoutesOn(): LeakRoutes {
  return readRoutes(ON_DIR);
}

function readRoutes(dir: string): LeakRoutes {
  const out: LeakRoutes = {};
  const names = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
  // `core` first, then the modules by name; a route counts once.
  names.sort((a, b) => (a === "core.json" ? -1 : b === "core.json" ? 1
    : a.localeCompare(b)));
  for (const f of names) {
    const part = JSON.parse(readFileSync(join(dir, f), "utf8")) as
      LeakRoutes;
    for (const [seat, routes] of Object.entries(part)) {
      const have = out[seat] ??= [];
      for (const r of routes) if (!have.includes(r)) have.push(r);
    }
  }
  return out;
}
