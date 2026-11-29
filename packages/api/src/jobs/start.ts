import type { Config } from "../config";
import type { Db } from "../db/db";
import { withTenant } from "../db/tenant";
import type { AppDeps, SystemExtras } from "../deps";
import type { Enter } from "../http/context";
import { JOBS } from "./jobs";
import { startJobScheduler, type Scheduler } from "./scheduler";

/** The operating numbers and key list a start-up passes to systemDeps. */
export const opsExtras = (cfg: Config): SystemExtras => ({
  mfaRecentMinutes: cfg.mfaRecentMinutes,
  previousMasterKeys: cfg.previousMasterKeys,
});

/**
 * Starts the in-process purge jobs when JOBS_INTERVAL_MINUTES is a
 * positive number; null (nothing runs) otherwise. The first round runs
 * one interval after start, not at start.
 */
export function startConfiguredScheduler(cfg: Config, deps: AppDeps,
  db: Db): Scheduler | null {
  if (cfg.jobsIntervalMinutes <= 0) return null;
  const { db: _db, ...handler } = deps;
  const enter: Enter = (t, fn) => withTenant(db, t, fn);
  deps.log({ event: "scheduler.started",
    everyMinutes: cfg.jobsIntervalMinutes,
    jobs: JOBS.filter((j) => j.inProcess === true).map((j) => j.name) });
  return startJobScheduler({ jobs: JOBS, enter, deps: handler,
    everyMs: cfg.jobsIntervalMinutes * 60_000 });
}
