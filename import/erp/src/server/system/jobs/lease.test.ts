import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { budgetMs, leaseTiming, raceBudget, withLease, type LeaseStore } from "./lease";

/**
 * Engineering audit C5: a job's lease is renewed by a heartbeat while it works, released only once its work has stopped,
 * and its time budget is reported. An in-memory store with the same rules as the JobLock SQL (take when free or lapsed;
 * renew or release only by the holder) and fake timers drive the clock.
 */
function memoryStore() {
  const leases = new Map<string, { token: string; until: number }>();
  const calls: string[] = [];
  const store: LeaseStore = {
    async acquire(key, token, leaseMs) {
      const current = leases.get(key);
      if (current && current.until > Date.now()) return false;
      leases.set(key, { token, until: Date.now() + leaseMs });
      calls.push(`acquire:${token}`);
      return true;
    },
    async extend(key, token, leaseMs) {
      const current = leases.get(key);
      if (!current || current.token !== token) return false;
      current.until = Date.now() + leaseMs;
      calls.push(`extend:${token}`);
      return true;
    },
    async release(key, token) {
      if (leases.get(key)?.token === token) leases.delete(key);
      calls.push(`release:${token}`);
    },
  };
  return { store, leases, calls };
}

const timing = { leaseMs: 4_000, heartbeatMs: 1_000 };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("withLease: heartbeat", () => {
  it("keeps the lease of a job that runs far longer than the lease, so a second run is refused all along", async () => {
    const { store, calls } = memoryStore();
    let peak = 0;
    let running = 0;
    const work = async () => {
      running += 1;
      peak = Math.max(peak, running);
      await sleep(20_000); // five lease lengths
      running -= 1;
      return "done";
    };
    const first = withLease({ store, jobKey: "j", token: "A", timing }, work);
    const seconds: Array<Promise<{ held: boolean }>> = [];
    for (let t = 0; t < 18; t += 3) {
      await vi.advanceTimersByTimeAsync(3_000);
      seconds.push(withLease({ store, jobKey: "j", token: `B${t}`, timing }, work));
    }
    await vi.advanceTimersByTimeAsync(2_000); // 20 s: the work ends
    expect(await first).toEqual({ held: true, value: "done" });
    for (const second of seconds) expect((await second).held).toBe(false);
    expect(peak).toBe(1);
    expect(calls.filter((c) => c === "extend:A").length).toBeGreaterThanOrEqual(15);
    expect(calls.at(-1)).toBe("release:A");
  });

  it("a holder that stops renewing (its process died) loses the lease after one lease length; the next run takes over", async () => {
    const { store, leases } = memoryStore();
    // A dead process: it took the lease and never renews or releases it.
    await store.acquire("j", "dead", timing.leaseMs);
    expect((await withLease({ store, jobKey: "j", token: "B", timing }, async () => 1)).held).toBe(false);
    await vi.advanceTimersByTimeAsync(timing.leaseMs + 1);
    expect(await withLease({ store, jobKey: "j", token: "C", timing }, async () => 2)).toEqual({
      held: true,
      value: 2,
    });
    expect(leases.has("j")).toBe(false);
  });

  it("releases only after the work settles, also when it throws, and never another holder's lease", async () => {
    const { store, calls, leases } = memoryStore();
    const failing = withLease({ store, jobKey: "j", token: "A", timing }, async () => {
      await sleep(2_500);
      throw new Error("boom");
    });
    const caught = failing.catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(calls).not.toContain("release:A");
    await vi.advanceTimersByTimeAsync(1_000);
    expect(await caught).toBeInstanceOf(Error);
    expect(calls.at(-1)).toBe("release:A");
    // A late release by an old holder leaves the new holder's lease alone.
    await store.acquire("j", "N", timing.leaseMs);
    await store.release("j", "A");
    expect(leases.get("j")?.token).toBe("N");
  });

  it("aborts the work's signal when a renewal finds the lease taken by another holder", async () => {
    const { store, leases } = memoryStore();
    const logs: string[] = [];
    let aborted = false;
    const run = withLease({ store, jobKey: "j", token: "A", timing, log: (m) => logs.push(m) }, async (lease) => {
      lease.signal.addEventListener("abort", () => (aborted = true));
      await sleep(5_000);
      return lease.lost;
    });
    await vi.advanceTimersByTimeAsync(10);
    leases.set("j", { token: "intruder", until: Date.now() + 60_000 });
    await vi.advanceTimersByTimeAsync(5_000);
    expect(await run).toEqual({ held: true, value: true });
    expect(aborted).toBe(true);
    expect(logs.join(" ")).toMatch(/lease was lost/);
    expect(leases.get("j")?.token).toBe("intruder");
  });

  it("a renewal that errors is retried at the next beat, and the lease is kept", async () => {
    const { store, leases } = memoryStore();
    const extend = store.extend.bind(store);
    let failures = 2;
    store.extend = async (...args) => (failures-- > 0 ? Promise.reject(new Error("db down")) : extend(...args));
    const run = withLease({ store, jobKey: "j", token: "A", timing, log: () => undefined }, async () => sleep(6_000));
    await vi.advanceTimersByTimeAsync(3_500);
    expect(leases.get("j")?.until).toBeGreaterThan(Date.now());
    await vi.advanceTimersByTimeAsync(3_000);
    expect((await run).held).toBe(true);
  });
});

describe("raceBudget: time budgets", () => {
  it("answers settled when the work ends inside the budget", async () => {
    const race = raceBudget(
      sleep(1_000).then(() => 7),
      5_000,
    );
    await vi.advanceTimersByTimeAsync(1_000);
    expect(await race).toEqual({ kind: "settled", ok: true, value: 7 });
  });

  it("answers settled with the error when the work throws inside the budget", async () => {
    const race = raceBudget(Promise.reject(new Error("x")), 5_000);
    const result = await race;
    expect(result.kind === "settled" && !result.ok).toBe(true);
  });

  it("answers over-budget at the deadline, and `settled` resolves only once the work has really stopped", async () => {
    let stopped = false;
    const race = raceBudget(
      sleep(9_000).then(() => {
        stopped = true;
      }),
      5_000,
    );
    await vi.advanceTimersByTimeAsync(5_000);
    const result = await race;
    expect(result.kind).toBe("over-budget");
    expect(stopped).toBe(false);
    if (result.kind !== "over-budget") return;
    let after = false;
    void result.settled.then(() => (after = true));
    await vi.advanceTimersByTimeAsync(3_999);
    expect(after).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(after).toBe(true);
    expect(stopped).toBe(true);
  });

  it("a lease held through an over-budget run is released only after the work stops", async () => {
    const { store, calls } = memoryStore();
    const outcome = withLease({ store, jobKey: "j", token: "A", timing }, async () => {
      const race = await raceBudget(sleep(12_000), 3_000);
      if (race.kind === "over-budget") {
        calls.push("recorded-failed");
        await race.settled;
      }
      return race.kind;
    });
    await vi.advanceTimersByTimeAsync(3_000);
    expect(calls).toContain("recorded-failed");
    expect(calls).not.toContain("release:A");
    await vi.advanceTimersByTimeAsync(9_000);
    expect(await outcome).toEqual({ held: true, value: "over-budget" });
    expect(calls.at(-1)).toBe("release:A");
    expect(calls.indexOf("recorded-failed")).toBeLessThan(calls.indexOf("release:A"));
  });
});

describe("settings", () => {
  it("lease length comes from JOB_LEASE_SECONDS within 2 to 900 seconds, heartbeat a quarter of it", () => {
    expect(leaseTiming({})).toEqual({ leaseMs: 120_000, heartbeatMs: 30_000 });
    expect(leaseTiming({ JOB_LEASE_SECONDS: "8" })).toEqual({ leaseMs: 8_000, heartbeatMs: 2_000 });
    expect(leaseTiming({ JOB_LEASE_SECONDS: "1" }).leaseMs).toBe(2_000);
    expect(leaseTiming({ JOB_LEASE_SECONDS: "99999" }).leaseMs).toBe(900_000);
    expect(leaseTiming({ JOB_LEASE_SECONDS: "nonsense" }).leaseMs).toBe(120_000);
  });

  it("budget defaults to 10 minutes and never exceeds 60", () => {
    expect(budgetMs(undefined)).toBe(600_000);
    expect(budgetMs(30)).toBe(1_800_000);
    expect(budgetMs(500)).toBe(3_600_000);
  });
});
