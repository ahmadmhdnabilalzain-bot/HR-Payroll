import { log } from "../../../src/lib/log";
import { sweep, type Message, type SendResult, type SweepResult } from "../../../src/lib/outbox";
import { composeEmail } from "./compose";
import { recipientFrom } from "./config";
import { parsePayload } from "./payload";
import { deliver } from "./send";
import type { Env } from "./types";

const NOTHING: SweepResult = { tried: 0, sent: 0, failed: 0 };

/**
 * The 5-minute cron: delivers messages the Function left in the outbox
 * (older than 2 minutes, at most 20, one attempt each). The rate limit is
 * not applied here: each message was counted when the visitor sent it.
 */
export async function runSweep(env: Env, now: number): Promise<SweepResult> {
  if (env.OUTBOX === undefined) return NOTHING;
  const result = await sweep(env.OUTBOX, (message, id) => sendHeld(env, message, id, now), now);
  log("info", "contact.sweep", "cron", { ...result });
  return result;
}

async function sendHeld(env: Env, message: Message, id: string, now: number): Promise<SendResult> {
  const payload = parsePayload(message);
  const to = recipientFrom(env);
  if (!payload.ok || !to.ok) return "failed";
  const mail = composeEmail(payload.value, to.value, new Date(now));
  // The held key is only a time and a random id: safe to use as the request id.
  return (await deliver(env.EMAIL, mail, id)) === "sent" ? "sent" : "failed";
}
