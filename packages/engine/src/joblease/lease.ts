import type { JobParams } from "./params";

/**
 * The lease a scheduled job holds while it runs, and its time budget.
 * Pure logic over a small store interface; timers are passed in so
 * tests drive them by hand.
 *
 * - The lease is short and renewed by a heartbeat while the job runs,
 *   so a second runner cannot take a job that is still working.
 * - A process that dies stops renewing, so its lease lapses on its own.
 * - The lease is released only after the work has really stopped.
 * - Past its budget a run is reported over budget and its abort
 *   signal fires; the caller decides what to do next.
 */
export type LeaseStore = {
  /** Takes the lease when free or lapsed. True when now held. */
  acquire(jobKey: string, token: string, leaseMs: number): Promise<boolean>;
  /** Renews the lease if this holder still has it. */
  extend(jobKey: string, token: string, leaseMs: number): Promise<boolean>;
  /** Gives the lease up, only if this holder still has it. */
  release(jobKey: string, token: string): Promise<void>;
};

export type LeaseTiming = { leaseMs: number; heartbeatMs: number };

/** Lease length from a requested number of seconds, clamped. */
export function leaseTiming(
  p: JobParams,
  requestedSeconds?: number,
): LeaseTiming {
  const raw = requestedSeconds;
  const seconds = raw !== undefined && Number.isFinite(raw) && raw > 0
    ? Math.min(p.leaseMaxSeconds, Math.max(p.leaseMinSeconds, raw))
    : p.leaseDefaultSeconds;
  const leaseMs = Math.round(seconds * 1000);
  return { leaseMs, heartbeatMs: Math.round(leaseMs / p.heartbeatsPerLease) };
}

export type HeldLease = {
  /** Fires when the lease was lost: a job that listens stops. */
  signal: AbortSignal;
  readonly lost: boolean;
};

export type Timers = {
  every(fn: () => void, ms: number): unknown;
  clear(handle: unknown): void;
};

export const REAL_TIMERS: Timers = {
  every: (fn, ms) => setInterval(fn, ms),
  clear: (h) => clearInterval(h as ReturnType<typeof setInterval>),
};

export type LeaseHolder = {
  store: LeaseStore;
  jobKey: string;
  /** Identifies this holder (the run id). */
  token: string;
  timing: LeaseTiming;
  timers?: Timers;
  /** Called with a stable code and string params, never wording. */
  log?: (code: string, detail: Record<string, string>) => void;
};

export type LeaseOutcome<T> =
  | { held: false }
  | { held: true; value: T };

function startBeat(h: LeaseHolder, state: { lost: boolean },
  abort: AbortController): unknown {
  const { store, jobKey, token, timing } = h;
  const log = h.log ?? (() => undefined);
  let renewing = false;
  const beat = (): void => {
    if (renewing || state.lost) return;
    renewing = true;
    store.extend(jobKey, token, timing.leaseMs)
      .then((kept) => {
        if (kept) return;
        state.lost = true;
        log("JOB_LEASE_LOST", { jobKey });
        abort.abort(new Error("lease lost"));
      })
      .catch((e: unknown) =>
        log("JOB_LEASE_RENEW_FAILED", { jobKey, error: String(e) }))
      .finally(() => { renewing = false; });
  };
  return (h.timers ?? REAL_TIMERS).every(beat, timing.heartbeatMs);
}

/**
 * Runs `body` while holding the lease. Returns `{ held: false }`
 * without running it when another holder has the lease.
 */
export async function withLease<T>(
  holder: LeaseHolder,
  body: (lease: HeldLease) => Promise<T>,
): Promise<LeaseOutcome<T>> {
  const { store, jobKey, token, timing } = holder;
  if (!(await store.acquire(jobKey, token, timing.leaseMs))) {
    return { held: false };
  }
  const abort = new AbortController();
  const state = { lost: false };
  const handle = startBeat(holder, state, abort);
  const lease: HeldLease = {
    signal: abort.signal,
    get lost() { return state.lost; },
  };
  try {
    return { held: true, value: await body(lease) };
  } finally {
    (holder.timers ?? REAL_TIMERS).clear(handle);
    await store.release(jobKey, token).catch((e: unknown) =>
      (holder.log ?? (() => undefined))("JOB_LEASE_RELEASE_FAILED",
        { jobKey, error: String(e) }));
  }
}

export type BudgetRace<T> =
  | { kind: "settled"; ok: true; value: T }
  | { kind: "settled"; ok: false; error: unknown }
  /** Budget ran out first; `settled` resolves once the work stops. */
  | { kind: "over-budget"; settled: Promise<void> };

/** Races the work against its budget; the work is not cancelled. */
export function raceBudget<T>(
  work: Promise<T>,
  budgetMs: number,
  timers: Pick<Timers, "clear"> & {
    once(fn: () => void, ms: number): unknown;
  } = {
    once: (fn, ms) => setTimeout(fn, ms),
    clear: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
  },
): Promise<BudgetRace<T>> {
  const settled = work.then(
    (value): BudgetRace<T> => ({ kind: "settled", ok: true, value }),
    (error: unknown): BudgetRace<T> =>
      ({ kind: "settled", ok: false, error }),
  );
  let handle: unknown;
  const deadline = new Promise<BudgetRace<T>>((resolve) => {
    handle = timers.once(() => resolve({
      kind: "over-budget",
      settled: settled.then(() => undefined),
    }), budgetMs);
  });
  return Promise.race([settled, deadline])
    .finally(() => timers.clear(handle));
}

/** Time budget in ms: the default, bounded by the pack's maximum. */
export function budgetMs(
  p: JobParams,
  budgetMinutes: number | undefined,
): number {
  const minutes = budgetMinutes ?? p.budgetDefaultMinutes;
  return Math.round(Math.min(p.budgetMaxMinutes,
    Math.max(0.001, minutes)) * 60_000);
}
