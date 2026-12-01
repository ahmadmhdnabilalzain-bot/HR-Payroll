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
 * The routes behind the switches: the talent ones (the development plans
 * are off by default; the succession person, role and pool pages are on
 * by default) and the B3 ones (pre-boarding, the candidate portal and
 * benefits, off by default). They live here because the golden text reads
 * leak-routes.d and must not change. The leak scan walks these after it
 * turns the switches on; the golden text does not read them.
 */
const ON_DIR = join(import.meta.dirname, "leak-routes.s");
/** The other tenants' full lists, one file each (the unit test writes
 * them). */
const TENANT_DIR = join(import.meta.dirname, "leak-routes.t");
/**
 * The routes of the two Engagement extras (polls; recognition points and
 * rewards). They are walked only with their Setup switches on, by the
 * `with extras on` tests of leak-scan.spec.ts. Kept out of leak-routes.d:
 * with the switches off those routes answer "Not available", and the
 * golden text and the blank walks read leak-routes.d.
 * tests/unit/leak-routes.test.ts keeps the file honest.
 */
const XTRA_FILE = join(import.meta.dirname, "leak-routes.x", "xtra.json");
/** The routes that open only with a finance switch on (`leak-routes.on`,
 * written by the unit test). Kept apart from the default list, so the
 * switched-off scan and the golden text never move. */
const FIN_ON_DIR = join(import.meta.dirname, "leak-routes.on");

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

/** The routes of the switched-on features (see ON_DIR). */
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

/** The finance routes that open once the three finance switches are on
 * (HR and the General manager switch them on in the page first). */
export function finLeakRoutesOn(): LeakRoutes {
  return readRoutes(FIN_ON_DIR);
}

/** The switch-on walk's routes per seat (see XTRA_FILE above). */
export function xtraLeakRoutes(): LeakRoutes {
  return JSON.parse(readFileSync(XTRA_FILE, "utf8")) as LeakRoutes;
}
