import type { RouteDef } from "@payroll/contract";
import type { HandlerDeps } from "../deps";
import type { Limit } from "./rate-limit";

/**
 * The default limits for every signed-in company route, per user and
 * per company in each fixed minute, counted in the database by the
 * shared limiter (`rate-limit.ts`), so they hold across API
 * instances. Product defaults, not rulings: nobody has set these
 * numbers (LEDGER 24br). A route that also has its own gate (the
 * letter renders) keeps it; this one runs first.
 *
 * - read: a GET that answers JSON.
 * - write: a POST, PUT or PATCH.
 * - heavy: a file or export download, an upload, or a read that walks
 *   a whole company (see HEAVY_ROUTES).
 */
export interface RequestLimits {
  read: Limit;
  write: Limit;
  heavy: Limit;
}

export const PRODUCTION_REQUEST_LIMITS: RequestLimits = {
  read: { name: "req-read", perUser: 600, perCompany: 6000 },
  write: { name: "req-write", perUser: 120, perCompany: 1200 },
  heavy: { name: "req-heavy", perUser: 20, perCompany: 120 },
};

/** Reads that loop over every person or recompute a whole chain. */
export const HEAVY_ROUTES: ReadonlySet<string> = new Set([
  "verifyAuditChain", "getWfhSummary", "getLedgerIntegrity",
]);

export type LimitClass = keyof RequestLimits;

/**
 * Which limit a request falls under. `csv` is true when the query asks
 * for the CSV form of a route that can answer either.
 */
export function limitClassOf(def: RouteDef, csv: boolean): LimitClass {
  if (HEAVY_ROUTES.has(def.id)) return "heavy";
  if (def.bodyLimit !== undefined) return "heavy";
  if (def.contentType === "text/plain" || def.contentType === "binary") {
    return "heavy";
  }
  if (def.contentType === "text/csv-optional" && csv) return "heavy";
  return def.method === "GET" ? "read" : "write";
}

export const requestLimitsOf = (deps: HandlerDeps): RequestLimits =>
  deps.requestLimits ?? PRODUCTION_REQUEST_LIMITS;
