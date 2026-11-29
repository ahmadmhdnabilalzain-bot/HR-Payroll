import type { HandlerDeps } from "../deps";
import type { Enter } from "../http/context";
import type { Job } from "./jobs";

/**
 * The smallest in-process scheduler: every `everyMs`, run each job
 * flagged `inProcess`, one after another, never two rounds at once.
 * Off unless the caller passes an interval (JOBS_INTERVAL_MINUTES, see
 * config-ops.ts). A job that throws is logged and the next one still
 * runs; the timer never dies of it. Only jobs that are safe to run on
 * several API instances at once carry the flag (the purges are plain
 * deletes of rows that are already spent), so a second instance only
 * repeats work.
 */
export interface SchedulerOptions {
  jobs: readonly Job[];
  enter: Enter;
  deps: HandlerDeps;
  everyMs: number;
  /** Test seams; the defaults are the real timers. */
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (t: unknown) => void;
}

export interface Scheduler {
  /** One round now (what the timer calls). */
  runOnce(): Promise<void>;
  stop(): void;
}

export function startJobScheduler(o: SchedulerOptions): Scheduler {
  const safe = o.jobs.filter((j) => j.inProcess === true);
  let running = false;
  const runOnce = async (): Promise<void> => {
    if (running) return;
    running = true;
    try {
      for (const job of safe) {
        try {
          const result = await job.run(o.enter, o.deps);
          o.deps.log({ event: "job", name: job.name, ...result });
        } catch (e) {
          o.deps.log({ event: "job.failed", name: job.name,
            error: e instanceof Error ? e.name : "unknown" });
        }
      }
    } finally {
      running = false;
    }
  };
  const set = o.setTimer ?? ((fn, ms) => {
    const t = setInterval(fn, ms);
    t.unref();
    return t;
  });
  const clear = o.clearTimer ?? ((t) => clearInterval(t as NodeJS.Timeout));
  const timer = set(() => { void runOnce(); }, o.everyMs);
  return { runOnce, stop: () => clear(timer) };
}
