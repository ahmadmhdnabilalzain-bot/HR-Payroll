import { describe, expect, it } from "vitest";
import {
  budgetMs, JOB_MESSAGES_AR, JOB_MESSAGES_EN, jobParams, leaseTiming,
  raceBudget, withLease, type LeaseStore, type Timers,
} from "../src/joblease";

const P = jobParams("2026-11-30");

function fakeStore(extendResults: boolean[] = []) {
  const calls: string[] = [];
  let held = false;
  const store: LeaseStore = {
    async acquire() { calls.push("acquire"); if (held) return false;
      held = true; return true; },
    async extend() {
      calls.push("extend");
      return extendResults.shift() ?? true;
    },
    async release() { calls.push("release"); held = false; },
  };
  return { store, calls };
}

function fakeTimers() {
  const beats: Array<() => void> = [];
  let cleared = 0;
  const timers: Timers = {
    every: (fn) => { beats.push(fn); return beats.length; },
    clear: () => { cleared += 1; },
  };
  return { timers, beats, cleared: () => cleared };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe("lease timing", () => {
  it("defaults to 120 seconds with four beats per lease", () => {
    expect(leaseTiming(P)).toEqual({ leaseMs: 120_000, heartbeatMs: 30_000 });
  });
  it("clamps a requested length to the pack bounds", () => {
    expect(leaseTiming(P, 1).leaseMs).toBe(2000);
    expect(leaseTiming(P, 5000).leaseMs).toBe(900_000);
    expect(leaseTiming(P, Number.NaN).leaseMs).toBe(120_000);
  });
  it("reads an override from the company", () => {
    const p = jobParams("2026-11-30", { jobLeaseDefaultSeconds: 60 });
    expect(leaseTiming(p).leaseMs).toBe(60_000);
  });
});

describe("withLease", () => {
  it("does not run the body when another holder has the lease", async () => {
    const { store } = fakeStore();
    await store.acquire("a", "x", 1);
    let ran = false;
    const out = await withLease({ store, jobKey: "a", token: "y",
      timing: leaseTiming(P) }, async () => { ran = true; });
    expect(out).toEqual({ held: false });
    expect(ran).toBe(false);
  });

  it("releases only after the body settles and stops the beat", async () => {
    const { store, calls } = fakeStore();
    const t = fakeTimers();
    const out = await withLease({ store, jobKey: "a", token: "y",
      timing: leaseTiming(P), timers: t.timers }, async () => 7);
    expect(out).toEqual({ held: true, value: 7 });
    expect(calls).toEqual(["acquire", "release"]);
    expect(t.cleared()).toBe(1);
  });

  it("releases when the body throws", async () => {
    const { store, calls } = fakeStore();
    await expect(withLease({ store, jobKey: "a", token: "y",
      timing: leaseTiming(P), timers: fakeTimers().timers },
    async () => { throw new Error("boom"); })).rejects.toThrow("boom");
    expect(calls).toContain("release");
  });

  it("renews on each beat while the body works", async () => {
    const { store, calls } = fakeStore();
    const t = fakeTimers();
    await withLease({ store, jobKey: "a", token: "y",
      timing: leaseTiming(P), timers: t.timers }, async () => {
      t.beats[0]!(); await flush();
      t.beats[0]!(); await flush();
    });
    expect(calls.filter((c) => c === "extend")).toHaveLength(2);
  });

  it("signals the body when a renewal finds the lease taken", async () => {
    const { store } = fakeStore([false]);
    const t = fakeTimers();
    const logs: string[] = [];
    await withLease({ store, jobKey: "a", token: "y",
      timing: leaseTiming(P), timers: t.timers,
      log: (code) => logs.push(code) }, async (lease) => {
      t.beats[0]!(); await flush();
      expect(lease.lost).toBe(true);
      expect(lease.signal.aborted).toBe(true);
    });
    expect(logs).toContain("JOB_LEASE_LOST");
  });

  it("keeps trying after a failed renewal", async () => {
    const calls: string[] = [];
    const logs: string[] = [];
    let n = 0;
    const store: LeaseStore = {
      acquire: async () => true,
      extend: async () => { n += 1; calls.push("x");
        if (n === 1) throw new Error("db"); return true; },
      release: async () => undefined,
    };
    const t = fakeTimers();
    await withLease({ store, jobKey: "a", token: "y", timing: leaseTiming(P),
      timers: t.timers, log: (c) => logs.push(c) }, async (lease) => {
      t.beats[0]!(); await flush();
      t.beats[0]!(); await flush();
      expect(lease.lost).toBe(false);
    });
    expect(logs).toContain("JOB_LEASE_RENEW_FAILED");
    expect(calls).toHaveLength(2);
  });
});

describe("raceBudget", () => {
  it("settles with the value when the work is quick", async () => {
    const r = await raceBudget(Promise.resolve(3), 1000);
    expect(r).toEqual({ kind: "settled", ok: true, value: 3 });
  });
  it("reports a failure of the work", async () => {
    const r = await raceBudget(Promise.reject(new Error("x")), 1000);
    expect(r.kind === "settled" && !r.ok).toBe(true);
  });
  it("reports over budget and resolves settled later", async () => {
    let done!: () => void;
    const work = new Promise<void>((res) => { done = res; });
    const r = await raceBudget(work, 5);
    expect(r.kind).toBe("over-budget");
    done();
    if (r.kind === "over-budget") {
      await expect(r.settled).resolves.toBeUndefined();
    }
  });
});

describe("budget", () => {
  it("defaults to 10 minutes and caps at 60", () => {
    expect(budgetMs(P, undefined)).toBe(600_000);
    expect(budgetMs(P, 500)).toBe(3_600_000);
    expect(budgetMs(P, 0)).toBe(60);
  });
});

describe("job messages", () => {
  const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
  it("have the same keys and placeholders in both languages", () => {
    expect(Object.keys(JOB_MESSAGES_AR).sort())
      .toEqual(Object.keys(JOB_MESSAGES_EN).sort());
    for (const k of Object.keys(JOB_MESSAGES_EN)) {
      expect(holes(JOB_MESSAGES_AR[k]!)).toBe(holes(JOB_MESSAGES_EN[k]!));
    }
  });
});
