import { runChecks, type CheckResult } from "./checks";
import { decide, type Notice, type State } from "./state";
import type { Env, OutgoingEmail } from "./types";

const KEY = "state";

/**
 * One cron run: check the site, work out the new state, and e-mail only if
 * the status changed. The state is saved after the notice is sent, so a
 * notice that failed to go out is tried again on the next run.
 */
export async function monitor(env: Env, fetchFn: typeof fetch, now: number): Promise<Notice> {
  const results = await runChecks(fetchFn);
  const healthy = results.every((r) => r.ok);
  const { next, notice } = decide(await load(env), healthy, now);
  if (notice !== null) {
    const to = env.MONITOR_TO?.trim() ?? "";
    if (to === "") return null;
    try {
      await env.EMAIL.send(compose(notice, to, results, now));
    } catch {
      return null;
    }
  }
  await env.STATE.put(KEY, JSON.stringify(next));
  return notice;
}

async function load(env: Env): Promise<State | null> {
  const raw = await env.STATE.get(KEY);
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as State;
  } catch {
    return null;
  }
}

function compose(notice: "down" | "up", to: string, results: CheckResult[], now: number): OutgoingEmail {
  const lines = results.map((r) => `${r.name}: ${r.ok ? "ok" : "FAILED"} (${r.detail})`);
  return {
    to,
    from: { email: "monitor@mubinflow.com", name: "MubinFlow monitor" },
    subject: notice === "down" ? "mubinflow.ae is DOWN" : "mubinflow.ae is back up",
    text: [`At (UTC): ${new Date(now).toISOString()}`, ...lines, ""].join("\n"),
  };
}
