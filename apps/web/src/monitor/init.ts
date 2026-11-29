import { isEnabled, readMonitorConfig, WEB_ENV } from "@payroll/monitor";
import { maskMoney } from "../ui/maskText";

type Env = Readonly<Record<string, string | undefined>>;

/**
 * Starts error reporting if `VITE_MONITOR_DSN` is set at build time;
 * otherwise does nothing and loads nothing (the SDK is a dynamic
 * import, so a build without a DSN never runs it). The app's own
 * amount masker runs first on every message, on top of the package's
 * rules. Returns whether reporting is on.
 */
export async function startMonitor(
  env: Env = import.meta.env as unknown as Env,
): Promise<boolean> {
  const cfg = readMonitorConfig(env, WEB_ENV);
  if (!isEnabled(cfg)) return false;
  try {
    const { initBrowserMonitor } = await import("@payroll/monitor/browser");
    return initBrowserMonitor(env, { scrub: { textMasks: [maskMoney] } },
      cfg);
  } catch {
    return false;
  }
}
