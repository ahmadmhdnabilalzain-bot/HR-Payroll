import {
  jobParams, leaseTiming, withLease, type LeaseStore,
} from "@payroll/engine/joblease";
import type { Job } from "./jobs";

/**
 * An optional lease around a job, so two workers never run the same
 * job at once. Today's jobs do not lease: the in-process ones are
 * safe to repeat, and delivery jobs run from one external scheduler.
 * Nothing here is wired into start.ts. A shared store (a table) is
 * needed before it helps across API instances; `memoryLeaseStore`
 * covers one process and tests.
 */
export function leasedJob(job: Job, store: LeaseStore, token: () => string,
  onDate: string, leaseSeconds?: number): Job {
  const timing = leaseTiming(jobParams(onDate), leaseSeconds);
  return { ...job, run: async (enter, deps) => {
    const out = await withLease({ store, jobKey: job.name,
      token: token(), timing,
      log: (code, detail) => deps.log({ event: "job.lease", code, ...detail }),
    }, () => job.run(enter, deps));
    return out.held ? out.value : { skippedLeaseHeld: 1 };
  } };
}

/** One-process lease store. `now` is passed in (no clock reads). */
export function memoryLeaseStore(now: () => number): LeaseStore {
  const held = new Map<string, { token: string; until: number }>();
  return {
    async acquire(key, token, ms) {
      const cur = held.get(key);
      if (cur && cur.until > now()) return false;
      held.set(key, { token, until: now() + ms });
      return true;
    },
    async extend(key, token, ms) {
      const cur = held.get(key);
      if (!cur || cur.token !== token || cur.until <= now()) return false;
      cur.until = now() + ms;
      return true;
    },
    async release(key, token) {
      if (held.get(key)?.token === token) held.delete(key);
    },
  };
}
