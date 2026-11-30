/**
 * The one serve path. `main.ts` (migrate, then serve) and
 * `deploy/serve.ts` (serve only, as the runtime role) both call
 * `startServer`, so the monitor, the health routes and the graceful
 * shutdown cannot drift apart between the two entry points.
 */
import { serve } from "@hono/node-server";
import { initServerMonitor } from "@payroll/monitor/node";
import { createApp } from "./app";
import { buildChannelPorts } from "./channels/wire";
import type { Config } from "./config";
import type { Db } from "./db/db";
import { openPg } from "./db/pg";
import { assertRuntimeRole } from "./db/role-check";
import { systemDeps } from "./deps";
import { opsExtras, startConfiguredScheduler } from "./jobs/start";
import { buildSha, withHealth } from "./monitor/health";
import { uptimeLog } from "./monitor/uptime-log";
import { letterRenderer } from "./pdf/setup";
import { fsBlobStore } from "./storage/fs-blob";

export interface ServeOpts {
  /** Extra fields for the `listening` log line. */
  note?: Record<string, unknown>;
  /** Install SIGTERM and SIGINT handlers (default true). */
  signals?: boolean;
  /** The process environment (default process.env). */
  env?: Record<string, string | undefined>;
}

export interface RunningServer {
  /** Stops the scheduler, the listener and the PDF browser. */
  stop: () => Promise<void>;
  port: number;
}

const log = (line: Record<string, unknown>) =>
  process.stdout.write(`${JSON.stringify(line)}\n`);

/** Opens the runtime-role pool and refuses an unsafe role. */
export async function openRuntimeDb(cfg: Config): Promise<Db> {
  const db = await openPg(cfg.databaseUrl, { runtime: true,
    onIdleError: log });
  await assertRuntimeRole(db);
  return db;
}

/** Builds the app on `db` and listens; the single serve implementation. */
export function runServer(db: Db, cfg: Config, opts: ServeOpts = {})
  : RunningServer {
  const env = opts.env ?? process.env;
  const pdf = letterRenderer(cfg, log);
  const uptime = uptimeLog();
  const deps = systemDeps(db, cfg.masterKey, fsBlobStore(cfg.receiptsDir),
    { channels: buildChannelPorts(cfg), pdf,
      trustProxyHops: cfg.trustProxyHops,
      signupEnabled: cfg.signupEnabled, uptime, ...opsExtras(cfg) });
  const app = createApp(deps);
  const scheduler = startConfiguredScheduler(cfg, deps, db);
  const build = buildSha(env);
  initServerMonitor({ MONITOR_RELEASE: build, ...env });
  const served = withHealth(app, { db, build, now: () => Date.now(),
    log: uptime });
  const server = serve({ fetch: served.fetch, port: cfg.port });
  let stopping: Promise<void> | null = null;
  const stop = (): Promise<void> => {
    stopping ??= (async () => {
      scheduler?.stop();
      server.close();
      await pdf.close();
    })();
    return stopping;
  };
  if (opts.signals !== false) {
    const exit = () => void stop().finally(() => process.exit(0));
    process.once("SIGTERM", exit);
    process.once("SIGINT", exit);
  }
  const addr = server.address();
  const port = typeof addr === "object" && addr !== null ? addr.port
    : cfg.port;
  log({ event: "listening", port, ...opts.note });
  return { stop, port };
}

/** Opens the runtime database, then serves. */
export async function startServer(cfg: Config, opts: ServeOpts = {})
  : Promise<RunningServer> {
  return runServer(await openRuntimeDb(cfg), cfg, opts);
}
