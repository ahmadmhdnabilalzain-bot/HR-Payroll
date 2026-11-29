/**
 * Monitor settings. Off unless a DSN is set: with no DSN nothing is
 * initialised, no network request is made and no event is built.
 *
 * One DSN switches the backend (GlitchTip, or Sentry cloud as the
 * fallback). The DSN comes from the environment or the deployment's
 * config only. It is never in the repository.
 */
export interface MonitorConfig {
  /** Empty means monitoring is off. */
  dsn: string;
  environment: string;
  /** The git sha of the build; one release per client repository. */
  release: string;
  /** The client this deployment belongs to; becomes the `tenant` tag. */
  tenant: string;
  /** Share of errors sent, 0 to 1. Default 1. */
  errorSampleRate: number;
  /** Share of requests traced, 0 to 1. Default 0 (off). */
  tracesSampleRate: number;
}

/** The setting names, so Node and Vite can use their own prefixes. */
export interface MonitorEnvNames {
  dsn: string;
  environment: string;
  release: string;
  tenant: string;
  errorSampleRate: string;
  tracesSampleRate: string;
}

export const SERVER_ENV: MonitorEnvNames = {
  dsn: "MONITOR_DSN",
  environment: "MONITOR_ENVIRONMENT",
  release: "MONITOR_RELEASE",
  tenant: "MONITOR_TENANT",
  errorSampleRate: "MONITOR_ERROR_SAMPLE_RATE",
  tracesSampleRate: "MONITOR_TRACES_SAMPLE_RATE",
};

export const WEB_ENV: MonitorEnvNames = {
  dsn: "VITE_MONITOR_DSN",
  environment: "VITE_MONITOR_ENVIRONMENT",
  release: "VITE_MONITOR_RELEASE",
  tenant: "VITE_MONITOR_TENANT",
  errorSampleRate: "VITE_MONITOR_ERROR_SAMPLE_RATE",
  tracesSampleRate: "VITE_MONITOR_TRACES_SAMPLE_RATE",
};

type Source = Readonly<Record<string, string | undefined>>;

function rate(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw.trim() === "") return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= 1 ? n : fallback;
}

function label(raw: string | undefined, fallback: string): string {
  const v = (raw ?? "").trim();
  return /^[A-Za-z0-9._:@/-]{1,100}$/u.test(v) ? v : fallback;
}

/** A DSN is an https (or http, for a self-hosted test) address. */
function dsnOf(raw: string | undefined): string {
  const v = (raw ?? "").trim();
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:" ? v : "";
  } catch {
    return "";
  }
}

/** Reads the settings. A missing or malformed DSN leaves it off. */
export function readMonitorConfig(
  env: Source,
  names: MonitorEnvNames = SERVER_ENV,
): MonitorConfig {
  return {
    dsn: dsnOf(env[names.dsn]),
    environment: label(env[names.environment], "production"),
    release: label(env[names.release], "unknown"),
    tenant: label(env[names.tenant], "unset"),
    errorSampleRate: rate(env[names.errorSampleRate], 1),
    tracesSampleRate: rate(env[names.tracesSampleRate], 0),
  };
}

export const isEnabled = (cfg: MonitorConfig): boolean => cfg.dsn !== "";
