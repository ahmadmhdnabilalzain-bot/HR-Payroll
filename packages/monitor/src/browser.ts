/**
 * Browser side. `initBrowserMonitor` is the one call the web entry
 * makes. With no DSN it does nothing. No session replay, no console,
 * click, fetch or navigation breadcrumbs, no tracing integration, no
 * HTTP context (the SDK would attach the address, referrer and headers).
 */
import * as Sentry from "@sentry/browser";
import {
  isEnabled,
  readMonitorConfig,
  WEB_ENV,
  type MonitorConfig,
} from "./config";
import type { ScrubOptions } from "./event";
import { sharedOptions } from "./options";
import { routePattern } from "./route";

type BrowserOptions = NonNullable<Parameters<typeof Sentry.init>[0]>;

export interface BrowserMonitorHooks {
  onDrop?: (reason: string) => void;
  /** Test seam: replaces the network transport. */
  transport?: BrowserOptions["transport"];
  scrub?: ScrubOptions;
}

let active = false;

export function initBrowserMonitor(
  env: Readonly<Record<string, string | undefined>>,
  hooks: BrowserMonitorHooks = {},
  cfg: MonitorConfig = readMonitorConfig(env, WEB_ENV),
): boolean {
  if (!isEnabled(cfg) || active) return active;
  const shared = sharedOptions(cfg, hooks.scrub ?? {}, hooks.onDrop);
  Sentry.init({
    ...shared,
    integrations: [
      Sentry.globalHandlersIntegration(),
      Sentry.linkedErrorsIntegration(),
      Sentry.dedupeIntegration(),
    ],
    ...(hooks.transport === undefined ? {} : { transport: hooks.transport }),
  });
  active = true;
  return true;
}

/** Reports a caught error, with the route as a pattern (not the URL). */
export function reportBrowserError(
  err: unknown,
  where: { path?: string; userId?: string | null } = {},
): void {
  if (!active) return;
  try {
    Sentry.withScope((scope) => {
      scope.setTags({ runtime: "browser",
        route: routePattern(where.path ?? "") });
      if (where.userId != null) scope.setUser({ id: where.userId });
      Sentry.captureException(err);
    });
  } catch {
    // Never let reporting break the screen.
  }
}

export async function closeBrowserMonitor(timeoutMs = 2000):
  Promise<void> {
  if (!active) return;
  active = false;
  await Sentry.close(timeoutMs);
}

export const browserMonitorActive = (): boolean => active;
