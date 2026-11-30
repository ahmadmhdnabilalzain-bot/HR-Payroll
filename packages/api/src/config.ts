import {
  httpsUrl,
  loadChannelConfig,
  type ChannelConfig,
} from "./config-channels";
import {
  KEY_MESSAGE,
  loadOpsConfig,
  opsProblems,
  parseMasterKey,
  type OpsConfig,
} from "./config-ops";

export interface Config extends OpsConfig {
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

const masterKey = parseMasterKey;

type Env = Record<string, string | undefined>;

/** Fewer distinct bytes than this is not a random key. */
const MIN_DISTINCT_KEY_BYTES = 16;

/**
 * A deployed API runs with NODE_ENV=production (the image sets it).
 * Exactly that value, not "anything but development": a local run
 * with the variable unset keeps its defaults.
 */
export const isProduction = (env: Env) => env.NODE_ENV === "production";

/** The variable names, never a value, in one message. */
function refuse(problems: string[]): never {
  throw new Error(`Refusing to start: ${problems.length} problem(s) with ` +
    `the environment:\n${problems.map((p) => `- ${p}`).join("\n")}`);
}

/** What every run needs: present and well formed. */
function problemsOf(env: Env): string[] {
  const problems: string[] = [];
  if (masterKey(env.PAYROLL_MASTER_KEY) === null) {
    problems.push(KEY_MESSAGE);
  }
  if (env.DATABASE_URL === undefined || env.DATABASE_URL === "") {
    problems.push("DATABASE_URL is required");
  }
  const port = Number(env.PORT ?? "8787");
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    problems.push("PORT must be a whole number from 1 to 65535");
  }
  if (env.RECEIPTS_DIR === undefined || env.RECEIPTS_DIR === "") {
    problems.push("RECEIPTS_DIR is required");
  }
  const hops = Number(env.TRUST_PROXY_HOPS ?? "0");
  if (!Number.isInteger(hops) || hops < 0 || hops > 3) {
    problems.push("TRUST_PROXY_HOPS must be a whole number from 0 to 3");
  }
  return [...problems, ...opsProblems(env)];
}

/**
 * What a deployed API needs on top (NODE_ENV=production): the proxy
 * count as a decision, not a default (a wrong count shares one address
 * key across callers, or lets a caller choose its own), and a master
 * key that looks random.
 */
export function productionProblems(env: Env): string[] {
  const problems: string[] = [];
  if (env.TRUST_PROXY_HOPS === undefined || env.TRUST_PROXY_HOPS === "") {
    problems.push("TRUST_PROXY_HOPS is required in production (the " +
      "number of reverse proxies in front of the API, 0 to 3)");
  }
  const key = masterKey(env.PAYROLL_MASTER_KEY);
  if (key !== null && new Set(key).size < MIN_DISTINCT_KEY_BYTES) {
    problems.push("PAYROLL_MASTER_KEY is not random (too few distinct " +
      "bytes in production)");
  }
  problems.push(...productionRoleProblems(env));
  if (env.RECEIPTS_DIR !== undefined && env.RECEIPTS_DIR !== "" &&
    !env.RECEIPTS_DIR.startsWith("/")) {
    problems.push("RECEIPTS_DIR must be an absolute path in production");
  }
  return problems;
}

/** The user name inside a postgres URL, or null (never a value out). */
function dbUser(url: string | undefined): string | null {
  if (url === undefined || url === "") return null;
  try {
    return decodeURIComponent(new URL(url).username);
  } catch {
    return null;
  }
}

/** Login names that are a superuser by habit, not the app's roles. */
const SUPERUSER_STYLE = new Set(["postgres", "root", "admin", "rdsadmin"]);

/**
 * Production database roles (deploy/init-roles.sql): the runtime login
 * is not a superuser-style name, and it is not the migration owner's
 * login (the runtime role owns no table). Names only, never a value.
 */
function productionRoleProblems(env: Env): string[] {
  const problems: string[] = [];
  const runtime = dbUser(env.DATABASE_URL);
  if (runtime !== null && SUPERUSER_STYLE.has(runtime)) {
    problems.push("DATABASE_URL uses a superuser-style account name in " +
      "production; use the runtime role from deploy/init-roles.sql");
  }
  const owner = dbUser(env.MIGRATE_DATABASE_URL);
  if (runtime !== null && owner !== null && runtime === owner) {
    problems.push("DATABASE_URL and MIGRATE_DATABASE_URL use the same " +
      "user in production; the runtime role must not own the tables");
  }
  return problems;
}

/**
 * Pure: the environment is passed in (only main.ts reads it). Every
 * missing or bad required variable is reported together, by name, so
 * a deployment is fixed in one pass; nothing starts until all pass.
 */
export function loadConfig(env: Env): Config {
  const problems = problemsOf(env);
  if (problems.length > 0) refuse(problems);
  const hops = Number(env.TRUST_PROXY_HOPS ?? "0");
  const databaseUrl = env.DATABASE_URL!;
  return { databaseUrl, migrateUrl: env.MIGRATE_DATABASE_URL ?? databaseUrl,
    masterKey: masterKey(env.PAYROLL_MASTER_KEY)!,
    port: Number(env.PORT ?? "8787"), receiptsDir: env.RECEIPTS_DIR!,
    channels: loadChannelConfig(env),
    publicApiBaseUrl: httpsUrl(env, "PUBLIC_API_BASE_URL"),
    publicAppBaseUrl: httpsUrl(env, "PUBLIC_APP_BASE_URL"),
    chromePath: env.CHROME_PATH === undefined || env.CHROME_PATH === ""
      ? null : env.CHROME_PATH,
    chromeNoSandbox: env.CHROME_NO_SANDBOX === "1",
    jobsListUrl: env.JOBS_LIST_DATABASE_URL === undefined ||
      env.JOBS_LIST_DATABASE_URL === "" ? null
      : env.JOBS_LIST_DATABASE_URL,
    trustProxyHops: hops, signupEnabled: signupEnabledFrom(env),
    ...loadOpsConfig(env) };
}

/**
 * A login that bypasses row-level security (JOBS_LIST_DATABASE_URL) is
 * for the one-off key rotation only. The serving API, the migration and
 * the other jobs refuse to start with it in their environment, so a
 * leaked environment of those processes never holds it.
 */
export function jobsListProblems(env: Env): string[] {
  const v = env.JOBS_LIST_DATABASE_URL;
  return v === undefined || v === "" ? [] : [
    "JOBS_LIST_DATABASE_URL must not be set here: only " +
    "`main.ts rotate-master-key` may be given a login that bypasses " +
    "row-level security"];
}

/**
 * The entry points' loader (main.ts, deploy/serve.ts): loadConfig,
 * with the production rules added and every problem listed at once.
 */
export function loadStartConfig(env: Env,
  opts: { allowJobsList?: boolean } = {}): Config {
  const problems = [...problemsOf(env),
    ...(isProduction(env) ? productionProblems(env) : []),
    ...(opts.allowJobsList === true ? [] : jobsListProblems(env))];
  if (problems.length > 0) refuse(problems);
  return loadConfig(env);
}
