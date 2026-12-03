import { STALE_MS, createdAt } from "../../../src/lib/outbox";
import { runChecks, type CheckResult } from "./checks";
import { decide, type Notice, type State } from "./state";
import type { Env, OutgoingEmail } from "./types";

const KEY = "state";
const DRAIN_DETAIL = "held messages not draining";

/**
 * One cron run: check the site and the held messages, work out the new
 * state, and e-mail only if the status changed. The state is saved after
 * the notice is sent, so a notice that failed to go out is tried again on
 * the next run. It is saved only when it changed: a quiet day is no write.
 */
export async function monitor(env: Env, fetchFn: typeof fetch, now: number): Promise<Notice> {
  const results = [...(await runChecks(fetchFn)), ...(await drainCheck(env, now))];
  const healthy = results.every((r) => r.ok);
  const prev = await load(env);
  const { next, notice } = decide(prev, healthy, now);
  if (notice !== null) {
    const to = env.MONITOR_TO?.trim() ?? "";
    if (to === "") return null;
    try {
      await env.EMAIL.send(compose(notice, to, results, now));
    } catch {
      return null;
    }
  }
  if (prev === null || JSON.stringify(prev) !== JSON.stringify(next)) {
    await env.STATE.put(KEY, JSON.stringify(next));
  }
  return notice;
}

/**
 * The mail path: the oldest held message must be younger than 15 minutes.
 * One list call, no read, so no visitor data is touched. Without the
 * binding there is nothing to check.
 */
async function drainCheck(env: Env, now: number): Promise<CheckResult[]> {
  if (env.OUTBOX === undefined) return [];
  try {
    const { keys } = await env.OUTBOX.list({ prefix: "msg:", limit: 1 });
    const oldest = keys[0]?.name;
    const stuck = oldest !== undefined && now - createdAt(oldest) > STALE_MS;
    return [{ name: "outbox", ok: !stuck, detail: stuck ? DRAIN_DETAIL : "ok" }];
  } catch {
    return [{ name: "outbox", ok: false, detail: "unreadable" }];
  }
}

async function load(env: Env): Promise<State | null> {
  const raw = await env.STATE.get(KEY);
  if (raw === null) return null;
  try {
    const v = JSON.parse(raw) as State;
    return { status: v.status, since: v.since, failures: v.failures, successes: v.successes ?? 0 };
  } catch {
    return null;
  }
}

function compose(notice: "down" | "up", to: string, results: CheckResult[], now: number): OutgoingEmail {
  const lines = results.map((r) => `${r.name}: ${r.ok ? "ok" : "FAILED"} (${r.detail})`);
  return {
    to,
    from: { email: "monitor@mubinflow.com", name: "MubinFlow monitor" },
    subject: subjectFor(notice, results),
    text: [`At (UTC): ${new Date(now).toISOString()}`, ...lines, ""].join("\n"),
  };
}

function subjectFor(notice: "down" | "up", results: CheckResult[]): string {
  if (notice === "up") return "mubinflow.ae is back up";
  const failed = results.filter((r) => !r.ok);
  const onlyDrain = failed.length > 0 && failed.every((r) => r.detail === DRAIN_DETAIL);
  return onlyDrain ? "mubinflow.ae: held messages not draining" : "mubinflow.ae is DOWN";
}
