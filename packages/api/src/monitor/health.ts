/**
 * Uptime-monitor routes: `GET /healthz` (the process is up) and
 * `GET /readyz` (the database answers). No sign-in, no company data.
 *
 * They are outside the contract table on purpose: the contract lists
 * the product API, and the conformance test requires exactly that list.
 * `withHealth` answers these two paths first and passes everything else
 * to the app untouched, so no existing route, body limit or rate rule
 * changes.
 *
 * Rate rule: /healthz does no work. /readyz asks the database at most
 * once every five seconds whatever the call rate (the answer is
 * cached), so a flood of calls cannot become a flood of queries. Both
 * answer only `ok` or `fail` and the build sha.
 */
import { Hono } from "hono";
import type { Db } from "../db/db";
import { pingDb } from "../db/ping";
import { securityHeaders } from "../http/security-headers";
import type { UptimeLog } from "./uptime-log";

export const READY_CACHE_MS = 5000;
const READY_TIMEOUT_MS = 2000;
const SHA = /^[0-9a-f]{7,40}$/u;

type Source = Readonly<Record<string, string | undefined>>;

/** The git sha this build came from, or "unknown". */
export function buildSha(env: Source): string {
  for (const k of ["BUILD_SHA", "GIT_SHA", "RENDER_GIT_COMMIT",
    "SOURCE_COMMIT"]) {
    const v = (env[k] ?? "").trim().toLowerCase();
    if (SHA.test(v)) return v;
  }
  return "unknown";
}

export interface HealthOpts {
  db: Db;
  build: string;
  now: () => number;
  /** Where each answer is written down (the uptime record). */
  log?: UptimeLog;
}

export function healthApp(h: HealthOpts): Hono {
  const app = new Hono();
  let cached: { at: number; ok: boolean } | null = null;
  let pending: Promise<boolean> | null = null;
  app.use("*", securityHeaders());
  // Only a real database check is written down, once per check (at
  // most one per READY_CACHE_MS): a caller cannot add entries, and
  // /healthz (which checks nothing) never counts as "up".
  const note = (ok: boolean) =>
    h.log?.record({ at: new Date(h.now()).toISOString(), target: "readyz",
      ok });
  app.get("/healthz", (c) => {
    return c.json({ status: "ok", build: h.build });
  });
  app.get("/readyz", async (c) => {
    const t = h.now();
    const fresh = cached !== null && t >= cached.at &&
      t - cached.at < READY_CACHE_MS;
    let ok: boolean;
    if (fresh && cached !== null) {
      ok = cached.ok;
    } else {
      // One query in flight at a time: every caller that arrives while
      // it runs waits for that same answer, so a burst of calls cannot
      // become a burst of queries.
      pending ??= pingDb(h.db, READY_TIMEOUT_MS).then((r) => {
        cached = { at: t, ok: r };
        note(r);
        pending = null;
        return r;
      });
      ok = await pending;
    }
    return c.json({ status: ok ? "ok" : "fail", build: h.build },
      ok ? 200 : 503);
  });
  return app;
}

type Fetch = (req: Request) => Response | Promise<Response>;

/** A fetch handler that answers the health paths and defers the rest. */
export function withHealth(inner: { fetch: Fetch }, h: HealthOpts):
  { fetch: Fetch } {
  // Hono's request handlers, bound once. They answer requests in
  // process; nothing here reaches the network.
  const health = healthApp(h);
  const askHealth = health.fetch.bind(health);
  const askInner = inner.fetch.bind(inner);
  return {
    fetch: (req) => {
      const path = new URL(req.url).pathname;
      return path === "/healthz" || path === "/readyz"
        ? askHealth(req) : askInner(req);
    },
  };
}
