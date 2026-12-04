import { log } from "../../../src/lib/log";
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
  const loaded = await load(env);
  // A failed read is "no history": decide nothing and send nothing this run.
  if (loaded === "unreadable") return null;
  const { next, notice } = decide(loaded, healthy, now);
  const changed = loaded === null || JSON.stringify(loaded) !== JSON.stringify(next);
  if (changed && !(await save(env, next))) return null;
  if (notice === null) return null;
  // The state is saved BEFORE the notice goes out: if KV cannot be written
  // the notice is not sent, so it can never repeat every 5 minutes; the next
  // run decides it again. If the e-mail then fails, the old state is put
  // back so the next run tries the notice again (a missed notice retries).
  const to = env.MONITOR_TO?.trim() ?? "";
  if (to !== "" && (await sendNotice(env, notice, to, results, now))) return notice;
  if (loaded !== null) await save(env, loaded);
  return null;
}

async function sendNotice(
  env: Env,
  notice: "down" | "up",
  to: string,
  results: CheckResult[],
  now: number,
): Promise<boolean> {
  try {
    await env.EMAIL.send(compose(notice, to, results, now));
    return true;
  } catch {
    return false;
  }
}

/** Writes the state; logs and says false when KV refuses. */
async function save(env: Env, state: State): Promise<boolean> {
  try {
    await env.STATE.put(KEY, JSON.stringify(state));
    return true;
  } catch {
    log("error", "monitor.state-write-failed", "cron");
    return false;
  }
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

/** The saved state; null for no history; "unreadable" when KV could not be read. */
async function load(env: Env): Promise<State | null | "unreadable"> {
  let raw: string | null;
  try {
    raw = await env.STATE.get(KEY);
  } catch {
    log("error", "monitor.state-read-failed", "cron");
    return "unreadable";
  }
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
