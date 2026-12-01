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
/** The other tenants' full lists, one file each (the unit test writes
 * them). */
const TENANT_DIR = join(import.meta.dirname, "leak-routes.t");
/** The routes that open only with a finance switch on (`leak-routes.on`,
 * written by the unit test). Kept apart from the default list, so the
 * switched-off scan and the golden text never move. */
const ON_DIR = join(import.meta.dirname, "leak-routes.on");

export type LeakRoutes = Record<string, string[]>;

/**
 * The routes to walk: the default tenant's (the golden text reads the
 * same list), or, given a tenant id, that tenant's own list.
 */
/** The routes that open once the finance switches are on (HR and the
 * General manager switch them on in the page before the walk). */
export function leakRoutesOn(): LeakRoutes {
  const out: LeakRoutes = {};
  for (const f of readdirSync(ON_DIR).filter((f) => f.endsWith(".json"))
    .sort()) {
    const part = JSON.parse(readFileSync(join(ON_DIR, f), "utf8")) as
      LeakRoutes;
    for (const [seat, routes] of Object.entries(part)) {
      out[seat] = [...(out[seat] ?? []), ...routes];
    }
  }
  return out;
}

export function leakRoutes(tenant: string | null = null): LeakRoutes {
  if (tenant !== null) {
    return JSON.parse(readFileSync(join(TENANT_DIR, `${tenant}.json`),
      "utf8")) as LeakRoutes;
  }
  const out: LeakRoutes = {};
  const names = readdirSync(DIR).filter((f) => f.endsWith(".json")).sort();
  // `core` first, then the modules by name; a route counts once.
  names.sort((a, b) => (a === "core.json" ? -1 : b === "core.json" ? 1
    : a.localeCompare(b)));
  for (const f of names) {
    const part = JSON.parse(readFileSync(join(DIR, f), "utf8")) as
      LeakRoutes;
    for (const [seat, routes] of Object.entries(part)) {
      const have = out[seat] ??= [];
      for (const r of routes) if (!have.includes(r)) have.push(r);
    }
  }
  return out;
}
