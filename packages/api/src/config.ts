import {
  httpsUrl,
  loadChannelConfig,
  type ChannelConfig,
} from "./config-channels";

export interface Config {
  /** Runtime login role: no superuser, no BYPASSRLS, owns no table. */
  databaseUrl: string;
  /** Migration (table owner) role; defaults to databaseUrl. */
  migrateUrl: string;
  masterKey: Uint8Array;
  port: number;
  /** Directory for encrypted receipt files (local-disk blob store). */
  receiptsDir: string;
  /** Plan 13 provider groups (null: not configured). */
  channels: ChannelConfig;
  publicApiBaseUrl: string | null;
  publicAppBaseUrl: string | null;
  /** Chrome or Chromium for letter PDFs; null: letters answer 503. */
  chromePath: string | null;
  /** CHROME_NO_SANDBOX=1: Chrome's sandbox off (needed as root). */
  chromeNoSandbox: boolean;
  /**
   * JOBS_LIST_DATABASE_URL: a role that reads every company past RLS
   * (payroll_backup), for jobs that visit every tenant.
   */
  jobsListUrl: string | null;
  /**
   * TRUST_PROXY_HOPS: reverse proxies in front of the API (0 to 3).
   * Sets how the caller's address is read for sign-in throttling.
   */
  trustProxyHops: number;
  /**
   * SIGNUP_ENABLED: whether `POST /v1/signup` creates a company. Off
   * unless the variable says "1" or "true", or NODE_ENV is
   * "development" or "test". A deployed API (NODE_ENV unset or
   * "production") therefore cannot be used to create companies.
   */
  signupEnabled: boolean;
}

/** The switch: an explicit value wins; otherwise only dev and test. */
export function signupEnabledFrom(env: Record<string, string | undefined>)
  : boolean {
  const v = env.SIGNUP_ENABLED?.trim().toLowerCase();
  if (v === "1" || v === "true") return true;
  if (v === "0" || v === "false") return false;
  if (v !== undefined && v !== "") {
    throw new Error("SIGNUP_ENABLED must be 1, true, 0 or false");
  }
  return env.NODE_ENV === "development" || env.NODE_ENV === "test";
}

const KEY_MESSAGE = "PAYROLL_MASTER_KEY must be 32 bytes base64";

function masterKey(text: string | undefined): Uint8Array | null {
  const ok = text !== undefined && /^[A-Za-z0-9+/]+={0,2}$/.test(text);
  const key = ok ? Buffer.from(text, "base64") : Buffer.alloc(0);
  return key.length === 32 ? new Uint8Array(key) : null;
}

/** Fewer distinct bytes than this is not a random key. */
const MIN_DISTINCT_KEY_BYTES = 16;

/**
 * A deployed API runs with NODE_ENV=production (the image sets it).
 * Exactly that value, not "anything but development": a local run
 * with the variable unset keeps its defaults.
 */
export const isProduction = (env: Record<string, string | undefined>) =>
  env.NODE_ENV === "production";

/** The variable names, never a value, in one message. */
function refuse(problems: string[]): never {
  throw new Error(`Refusing to start: ${problems.length} problem(s) with ` +
    `the environment:\n${problems.map((p) => `- ${p}`).join("\n")}`);
}

function trustProxyHops(env: Record<string, string | undefined>,
  problems: string[]): number {
  const text = env.TRUST_PROXY_HOPS;
  if (isProduction(env) && (text === undefined || text === "")) {
    // A wrong count shares one address key across callers, or lets a
    // caller choose its own: it must be a decision, not a default.
    problems.push("TRUST_PROXY_HOPS is required in production (the " +
      "number of reverse proxies in front of the API, 0 to 3)");
    return 0;
  }
  const hops = Number(text ?? "0");
  if (!Number.isInteger(hops) || hops < 0 || hops > 3) {
    problems.push("TRUST_PROXY_HOPS must be a whole number from 0 to 3");
  }
  return hops;
}

/**
 * Pure: the environment is passed in (only main.ts reads it). Every
 * missing or bad required variable is reported together, by name, so
 * a deployment is fixed in one pass; nothing starts until all pass.
 */
export function loadConfig(env: Record<string, string | undefined>)
  : Config {
  const problems: string[] = [];
  const key = masterKey(env.PAYROLL_MASTER_KEY);
  if (key === null) problems.push(KEY_MESSAGE);
  else if (isProduction(env) &&
    new Set(key).size < MIN_DISTINCT_KEY_BYTES) {
    problems.push("PAYROLL_MASTER_KEY is not random (too few distinct " +
      "bytes in production)");
  }
  const databaseUrl = env.DATABASE_URL;
  if (databaseUrl === undefined || databaseUrl === "") {
    problems.push("DATABASE_URL is required");
  }
  const port = Number(env.PORT ?? "8787");
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    problems.push("PORT must be a whole number from 1 to 65535");
  }
  const receiptsDir = env.RECEIPTS_DIR;
  if (receiptsDir === undefined || receiptsDir === "") {
    problems.push("RECEIPTS_DIR is required");
  }
  const hops = trustProxyHops(env, problems);
  if (problems.length > 0) refuse(problems);
  return { databaseUrl: databaseUrl!,
    migrateUrl: env.MIGRATE_DATABASE_URL ?? databaseUrl!,
    masterKey: key!, port, receiptsDir: receiptsDir!,
    channels: loadChannelConfig(env),
    publicApiBaseUrl: httpsUrl(env, "PUBLIC_API_BASE_URL"),
    publicAppBaseUrl: httpsUrl(env, "PUBLIC_APP_BASE_URL"),
    chromePath: env.CHROME_PATH === undefined || env.CHROME_PATH === ""
      ? null : env.CHROME_PATH,
    chromeNoSandbox: env.CHROME_NO_SANDBOX === "1",
    jobsListUrl: env.JOBS_LIST_DATABASE_URL === undefined ||
      env.JOBS_LIST_DATABASE_URL === "" ? null
      : env.JOBS_LIST_DATABASE_URL,
    trustProxyHops: hops, signupEnabled: signupEnabledFrom(env) };
}
