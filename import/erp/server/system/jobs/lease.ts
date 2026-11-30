/**
 * The lease a scheduled job holds while it runs, and its time budget (engineering audit C5, 24 Nov 2026). Pure logic over
 * a small store interface, so it is unit-tested with fake timers (lease.test.ts); run-job.ts gives it the database store.
 *
 * - The lease is short (2 minutes by default) and is renewed by a heartbeat every quarter of it while the job runs. A run
 *   that is still working therefore never loses its lease, however long it takes, and a second run (another runner
 *   process, a "Run now") cannot take the job over. A process that dies stops renewing, so its lease ends within one
 *   lease length and the next run can start: a killed job is recovered in minutes, not after 30 minutes.
 * - The lease is released only after the job's work has really stopped (its promise has settled), never at the deadline.
 * - Each job has a time budget. Past it the run is reported as over budget (the caller records it as FAILED with the
 *   reason) and its abort signal fires so a job that listens can stop early. The stand-alone runner then ends its own
 *   process, which is the only reliable way to stop JavaScript work; the lease then lapses by itself because nothing renews it.
 */

export type LeaseStore = {
  /** Takes the lease when it is free or has lapsed. True when this holder now has it. */
  acquire(jobKey: string, token: string, leaseMs: number): Promise<boolean>;
  /** Renews the lease if this holder still has it. False when it was lost (another holder took a lapsed lease). */
  extend(jobKey: string, token: string, leaseMs: number): Promise<boolean>;
  /** Gives up the lease, only if this holder still has it. */
  release(jobKey: string, token: string): Promise<void>;
};

export type LeaseTiming = { leaseMs: number; heartbeatMs: number };

const DEFAULT_LEASE_SECONDS = 120;
const MIN_LEASE_SECONDS = 2;
const MAX_LEASE_SECONDS = 900;

/**
 * Lease length from JOB_LEASE_SECONDS (2 to 900, default 120); the heartbeat renews it four times per length, so three
 * missed renewals in a row (a slow database) still do not lose it.
 */
export function leaseTiming(env: Record<string, string | undefined> = process.env): LeaseTiming {
  const raw = Number(env.JOB_LEASE_SECONDS);
  const seconds =
    Number.isFinite(raw) && raw > 0
      ? Math.min(MAX_LEASE_SECONDS, Math.max(MIN_LEASE_SECONDS, raw))
      : DEFAULT_LEASE_SECONDS;
  return { leaseMs: Math.round(seconds * 1000), heartbeatMs: Math.round((seconds * 1000) / 4) };
}

export type HeldLease = {
  /** Fires when the lease was lost or the budget ran out: a job that listens stops at its next safe point. */
  signal: AbortSignal;
  /** True once a renewal found the lease taken by another holder. */
  readonly lost: boolean;
};

/**
 * Runs `body` while holding the job's lease, renewing it on a heartbeat, and releases it only once `body` has settled.
 * Returns `{ held: false }` without running `body` when another holder has the lease.
 */
export type LeaseHolder = {
  store: LeaseStore;
  jobKey: string;
  /** Identifies this holder (the run id). */
  token: string;
  timing: LeaseTiming;
  log?: (message: string) => void;
};

export async function withLease<T>(
  holder: LeaseHolder,
  body: (lease: HeldLease) => Promise<T>,
): Promise<{ held: false } | { held: true; value: T }> {
  const { store, jobKey, token, timing } = holder;
  const log = holder.log ?? ((m: string) => console.error(m));
  if (!(await store.acquire(jobKey, token, timing.leaseMs))) return { held: false };
  const controller = new AbortController();
  const state = { lost: false };
  let renewing = false;
  const beat = setInterval(() => {
    if (renewing || state.lost) return;
    renewing = true;
    store
      .extend(jobKey, token, timing.leaseMs)
      .then((kept) => {
        if (kept) return;
        state.lost = true;
        log(`[job] ${jobKey}: the lease was lost while the run was still working; asking it to stop.`);
        controller.abort(new Error("lease lost"));
      })
      // A failed renewal is tried again at the next beat; the lease is long enough for three misses.
      .catch((error: unknown) => log(`[job] ${jobKey}: the lease could not be renewed: ${String(error)}`))
      .finally(() => {
        renewing = false;
      });
  }, timing.heartbeatMs);
  const lease: HeldLease = {
    signal: controller.signal,
    get lost() {
      return state.lost;
    },
  };
  try {
    return { held: true, value: await body(lease) };
  } finally {
    clearInterval(beat);
    await store
      .release(jobKey, token)
      .catch((error: unknown) => log(`[job] ${jobKey}: release failed: ${String(error)}`));
  }
}

export type BudgetRace<T> =
  | { kind: "settled"; ok: true; value: T }
  | { kind: "settled"; ok: false; error: unknown }
  /** The budget ran out first; `settled` resolves once the work has really stopped (it never rejects). */
  | { kind: "over-budget"; settled: Promise<void> };

/** Races the work against its time budget. The work keeps running past the budget: the caller decides what to do. */
export function raceBudget<T>(work: Promise<T>, budgetMs: number): Promise<BudgetRace<T>> {
  const settled = work.then(
    (value): BudgetRace<T> => ({ kind: "settled", ok: true, value }),
    (error: unknown): BudgetRace<T> => ({ kind: "settled", ok: false, error }),
  );
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<BudgetRace<T>>((resolve) => {
    timer = setTimeout(() => resolve({ kind: "over-budget", settled: settled.then(() => undefined) }), budgetMs);
  });
  return Promise.race([settled, deadline]).finally(() => clearTimeout(timer));
}

/** Default time budget of a job, and the bounds a job may set (minutes). */
export const DEFAULT_BUDGET_MINUTES = 10;
export const MAX_BUDGET_MINUTES = 60;

export function budgetMs(budgetMinutes: number | undefined): number {
  const minutes = budgetMinutes ?? DEFAULT_BUDGET_MINUTES;
  return Math.round(Math.min(MAX_BUDGET_MINUTES, Math.max(0.001, minutes)) * 60_000);
}
