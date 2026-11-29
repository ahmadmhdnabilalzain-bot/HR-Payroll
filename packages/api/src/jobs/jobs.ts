import { dispatchDue } from "../channels/dispatch";
import { deliverDueWebhooks } from "../webhooks/deliver";
import type { HandlerDeps } from "../deps";
import type { Enter } from "../http/context";

/** One background job: run once per `main.ts jobs` call. */
export interface Job {
  name: string;
  run(enter: Enter, deps: HandlerDeps): Promise<Record<string, number>>;
}

/**
 * Jobs that `main.ts jobs` runs once and exits (an external scheduler
 * calls it; none is set up, Ruling 3).
 */
export const JOBS: readonly Job[] = [
  { name: "notification-dispatch", run: async (enter, deps) =>
    ({ ...await dispatchDue(enter, deps) }) },
  { name: "webhook-delivery", run: async (enter, deps) =>
    ({ ...await deliverDueWebhooks(enter, deps) }) },
  { name: "channel-purge", run: purgeChannelState },
  { name: "throttle-purge", run: purgeThrottle },
];

/** Expired SSO states and old rate counters (review M9). */
async function purgeChannelState(enter: Enter, deps: HandlerDeps)
  : Promise<Record<string, number>> {
  return enter({ companyId: null, userId: null }, async (tx) => {
    const [r] = await tx.query<{ states: number; counters: number }>(
      "SELECT * FROM purge_channel_state($1)", [deps.now().toISOString()]);
    return { states: r?.states ?? 0, counters: r?.counters ?? 0 };
  });
}

/** Spent sign-in counters, and sessions ended over a day ago. */
async function purgeThrottle(enter: Enter, deps: HandlerDeps)
  : Promise<Record<string, number>> {
  const now = deps.now();
  return enter({ companyId: null, userId: null }, async (tx) => {
    const [r] = await tx.query<{ counters: number; sessions: number }>(
      "SELECT * FROM purge_throttle($1, $2)",
      [now.getTime(), now.toISOString()]);
    return { counters: r?.counters ?? 0, sessions: r?.sessions ?? 0 };
  });
}
