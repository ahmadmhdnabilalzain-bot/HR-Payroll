import { loadChannelConfig } from "../config-channels";

type Env = Record<string, string | undefined>;

/** DEMO_MODE=1 turns the demo environment on; anything else is off. */
export function demoModeOf(env: Env): boolean {
  return env.DEMO_MODE === "1";
}

/**
 * In demo mode no real provider may be configured: every outside
 * service is an in-memory fake, so nothing can leave the system.
 * Throws naming the groups that are set.
 */
export function assertDemoEnv(env: Env): void {
  const ch = loadChannelConfig(env);
  const set = Object.entries(ch).filter(([, v]) => v !== null)
    .map(([k]) => k);
  if (set.length > 0) {
    throw new Error("DEMO_MODE=1 refuses real channel settings: " +
      `${set.join(", ")} (remove them; demo channels are fakes)`);
  }
}

/** The commands that rewrite the database refuse without DEMO_MODE=1. */
export function requireDemoMode(env: Env, command: string): void {
  if (!demoModeOf(env)) {
    throw new Error(`${command} needs DEMO_MODE=1: it rewrites the ` +
      "database and is for the demo environment only");
  }
  assertDemoEnv(env);
}
