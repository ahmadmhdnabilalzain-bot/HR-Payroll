/**
 * Server side (Node). `initServerMonitor` is the one call the API's
 * start-up makes. With no DSN it returns false and does nothing: the
 * SDK is not initialised, no handler is installed, nothing is sent.
 */
import * as Sentry from "@sentry/node";
import {
  isEnabled,
  readMonitorConfig,
  SERVER_ENV,
  type MonitorConfig,
} from "./config";
import type { ScrubOptions } from "./event";
import { sharedOptions } from "./options";

type NodeOptions = NonNullable<Parameters<typeof Sentry.init>[0]>;

export interface ServerMonitorHooks {
  /** A scrubber failure or event drop, by reason only (no content). */
  onDrop?: (reason: string) => void;
  /** Test seam: replaces the network transport. */
  transport?: NodeOptions["transport"];
  scrub?: ScrubOptions;
}

let active = false;

/** Starts reporting if a DSN is set. Returns whether it is on. */
export function initServerMonitor(
  env: Readonly<Record<string, string | undefined>>,
  hooks: ServerMonitorHooks = {},
  cfg: MonitorConfig = readMonitorConfig(env, SERVER_ENV),
): boolean {
  if (!isEnabled(cfg) || active) return active;
  const shared = sharedOptions(cfg, hooks.scrub ?? {}, hooks.onDrop);
  Sentry.init({
    ...shared,
    integrations: [
      Sentry.onUncaughtExceptionIntegration(),
      // strict keeps Node's own behaviour for a rejection nobody handles.
      Sentry.onUnhandledRejectionIntegration({ mode: "strict" }),
      Sentry.linkedErrorsIntegration(),
      Sentry.dedupeIntegration(),
    ],
    ...(hooks.transport === undefined ? {} : { transport: hooks.transport }),
  });
  active = true;
  return true;
}

export interface ServerErrorContext {
  requestId: string;
  /** The router's path pattern (`/v1/employees/:id`), never the URL. */
  route?: string | undefined;
  /** The contract route id, when the request matched one. */
  routeId?: string | null | undefined;
  /** The signed-in user's id; only an opaque hash of it is sent. */
  userId?: string | null | undefined;
}

/** Reports one unhandled error. A no-op while monitoring is off. */
export function reportServerError(err: unknown, ctx: ServerErrorContext):
  void {
  if (!active) return;
  try {
    Sentry.withScope((scope) => {
      scope.setTags({ runtime: "node", request_id: ctx.requestId,
        ...(ctx.route === undefined ? {} : { route: ctx.route }),
        ...(ctx.routeId == null ? {} : { route_id: ctx.routeId }) });
      if (ctx.userId != null) scope.setUser({ id: ctx.userId });
      Sentry.captureException(err);
    });
  } catch {
    // Reporting must never break the answer the caller is waiting for.
  }
}

/** Sends what is queued and stops (for shutdown). */
export async function closeServerMonitor(timeoutMs = 2000):
  Promise<void> {
  if (!active) return;
  active = false;
  await Sentry.close(timeoutMs);
}

/** Waits for queued events to leave (tests, shutdown). */
export const flushServerMonitor = (timeoutMs = 2000): Promise<boolean> =>
  Sentry.flush(timeoutMs);

export const serverMonitorActive = (): boolean => active;
