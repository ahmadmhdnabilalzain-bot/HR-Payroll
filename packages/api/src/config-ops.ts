type Env = Record<string, string | undefined>;

/**
 * Operating numbers and the key list (LEDGER 24ai). Each has a default
 * that matches what the code did before it became a setting, so an
 * environment that sets none of them behaves as it did.
 */
export interface OpsConfig {
  /**
   * PAYROLL_MASTER_KEY_PREVIOUS: older master keys, newest first,
   * comma separated. They only open what they sealed; every new value
   * is sealed with PAYROLL_MASTER_KEY.
   */
  previousMasterKeys: Uint8Array[];
  /**
   * MFA_RECENT_MINUTES: how new a code check must be for the routes
   * marked `recentMfa`. Default 15.
   */
  mfaRecentMinutes: number;
  /**
   * JOBS_INTERVAL_MINUTES: run the safe purge jobs inside the API
   * process every this many minutes. Default 0: not run (an external
   * scheduler calls `main.ts jobs`).
   */
  jobsIntervalMinutes: number;
}

export const DEFAULT_MFA_RECENT_MINUTES = 15;

const KEY_MESSAGE = "PAYROLL_MASTER_KEY must be 32 bytes base64";

/** A 32 byte key from base64, or null. */
export function parseMasterKey(text: string | undefined): Uint8Array | null {
  const ok = text !== undefined && /^[A-Za-z0-9+/]+={0,2}$/.test(text);
  const key = ok ? Buffer.from(text, "base64") : Buffer.alloc(0);
  return key.length === 32 ? new Uint8Array(key) : null;
}

function whole(env: Env, name: string, fallback: number, min: number,
  max: number, problems: string[]): number {
  const v = env[name];
  if (v === undefined || v.trim() === "") return fallback;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) {
    problems.push(`${name} must be a whole number from ${min} to ${max}`);
    return fallback;
  }
  return n;
}

/** Every problem is listed by name, never with a value. */
export function opsProblems(env: Env): string[] {
  const problems: string[] = [];
  readOps(env, problems);
  return problems;
}

export function loadOpsConfig(env: Env): OpsConfig {
  return readOps(env, []);
}

function readOps(env: Env, problems: string[]): OpsConfig {
  const previous: Uint8Array[] = [];
  const list = (env.PAYROLL_MASTER_KEY_PREVIOUS ?? "").trim();
  if (list !== "") {
    for (const part of list.split(",")) {
      const key = parseMasterKey(part.trim());
      if (key === null) {
        problems.push("PAYROLL_MASTER_KEY_PREVIOUS must be 32 bytes " +
          "base64 each, comma separated");
        break;
      }
      previous.push(key);
    }
  }
  const current = parseMasterKey(env.PAYROLL_MASTER_KEY);
  const all = current === null ? previous : [current, ...previous];
  const ids = new Set(all.map((k) => Buffer.from(k).toString("base64")));
  if (ids.size !== all.length) {
    problems.push("PAYROLL_MASTER_KEY_PREVIOUS repeats a key");
  }
  return { previousMasterKeys: previous,
    mfaRecentMinutes: whole(env, "MFA_RECENT_MINUTES",
      DEFAULT_MFA_RECENT_MINUTES, 1, 480, problems),
    jobsIntervalMinutes: whole(env, "JOBS_INTERVAL_MINUTES", 0, 0, 1440,
      problems) };
}

export { KEY_MESSAGE };
