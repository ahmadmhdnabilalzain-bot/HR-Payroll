import { dispatchDue } from "../channels/dispatch";
import { deliverDueWebhooks } from "../webhooks/deliver";
import type { HandlerDeps } from "../deps";
import type { Enter } from "../http/context";
import { collectRecordings } from "../meetings/collect";
import { runTranscriptions } from "../meetings/transcribe";
import { runExtractions } from "../meetings/summarise";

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
  { name: "meeting-recordings", run: async (enter, deps) =>
    ({ ...await collectRecordings(enter, deps) }) },
  { name: "meeting-transcripts", run: async (enter, deps) =>
    ({ ...await runTranscriptions(enter, deps) }) },
  { name: "meeting-summaries", run: async (enter, deps) =>
    ({ ...await runExtractions(enter, deps) }) },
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
