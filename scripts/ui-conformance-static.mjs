/**
 * The parts of the UI conformance audit that need no browser: the
 * routed screens (one per route shape, from the route lists in
 * apps/web/e2e/leak-routes.d that tests/unit/leak-routes keeps equal to
 * the navigation registry) and the Skeleton rule read from the source.
 * Used by scripts/ui-conformance.mjs, tests/unit/ui-conformance.test.ts
 * and e2e/ui-conformance.spec.ts.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const WEB = resolve(HERE, "..", "apps", "web");
const ROUTES = join(WEB, "e2e", "leak-routes.d");

/** Seats tried in this order; a screen is audited as the first seat that
 * may open it. */
export const SEATS = ["hr", "gm", "employee", "finance_officer",
  "accountant", "pro_coordinator", "office_admin", "compliance_officer",
  "fleet_manager", "recruiter", "branch_manager", "manager", "it",
  "auditor_readonly"];
/**
 * The grant seats the list above does not name: found in the route
 * lists, so a seat a module brings (its folder carries it) needs no
 * edit here. They rank after every named seat, so they audit only a
 * screen no named seat may open, and the live walk signs in as each.
 */
export function grantSeatKeys() {
  const keys = new Set();
  for (const f of readdirSync(ROUTES).filter((x) => x.endsWith(".json"))) {
    for (const k of Object.keys(JSON.parse(readFileSync(join(ROUTES, f),
      "utf8")))) {
      if (!SEATS.includes(k)) keys.add(k);
    }
  }
  return [...keys].sort();
}
const rankOf = (seat) => {
  const i = SEATS.indexOf(seat);
  return i === -1 ? SEATS.length : i;
};
/** One screen per route shape: record ids are folded to ":id". */
export const shape = (r) => r.replace(/\/[A-Za-z]*[-_]?\d[\w.-]*/g, "/:id");

export function screens() {
  const byShape = new Map();
  for (const f of readdirSync(ROUTES).filter((x) => x.endsWith(".json"))) {
    const d = JSON.parse(readFileSync(join(ROUTES, f), "utf8"));
    for (const [seat, list] of Object.entries(d)) {
      for (const hash of list) {
        const key = shape(hash);
        const have = byShape.get(key);
        const rank = rankOf(seat);
        if (have === undefined || rank < have.rank) {
          byShape.set(key, { key, hash, seat, rank,
            module: have?.module ?? f.replace(/\.json$/, "") });
        }
      }
    }
  }
  return [...byShape.values()].sort((a, b) => a.key.localeCompare(b.key));
}

/**
 * Every screen one seat may open, whether or not an earlier seat also
 * opens it. `screens()` audits each shape once, as the first seat in
 * SEATS; a grant seat that ranks last is never the first, so it would
 * be checked nowhere. The live walk (e2e/ui-conformance.spec.ts) signs
 * in as each such seat and walks its own list with this.
 */
export function seatScreens(seat) {
  const byShape = new Map();
  for (const f of readdirSync(ROUTES).filter((x) => x.endsWith(".json"))) {
    const d = JSON.parse(readFileSync(join(ROUTES, f), "utf8"));
    for (const hash of d[seat] ?? []) {
      const key = shape(hash);
      if (!byShape.has(key)) {
        byShape.set(key, { key, hash, seat, rank: rankOf(seat),
          module: f.replace(/\.json$/, "") });
      }
    }
  }
  return [...byShape.values()].sort((a, b) => a.key.localeCompare(b.key));
}

/**
 * The Skeleton rule, read from the source (a loading state is not on
 * screen long enough to probe): a Suspense fallback must be the shared
 * Loading or a Skeleton, never null or a bare line of text. Fallbacks
 * that stand for "nothing to show yet" in the shell are listed here.
 */
const FALLBACK_OK =
  /(^|\/)(App|shell\/CompanyStatus|shell\/actions\/ActionHost)\.tsx$/;
export function skeletonFindings() {
  const out = [];
  const walk = (dir) => {
    for (const n of readdirSync(dir)) {
      const f = join(dir, n);
      if (statSync(f).isDirectory()) walk(f);
      else if (f.endsWith(".tsx")) {
        const rel = f.slice(join(WEB, "src").length + 1);
        if (FALLBACK_OK.test(rel)) continue;
        const text = readFileSync(f, "utf8");
        const re = /<Suspense fallback=\{\s*([^\s}][^]{0,60})/g;
        for (let m = re.exec(text); m !== null; m = re.exec(text)) {
          if (/^(<Loading|<SetupLoading|<Skeleton)/.test(m[1])) continue;
          const line = text.slice(0, m.index).split("\n").length;
          out.push(`${rel}:${line}`);
        }
      }
    }
  };
  walk(join(WEB, "src"));
  return out.sort();
}

