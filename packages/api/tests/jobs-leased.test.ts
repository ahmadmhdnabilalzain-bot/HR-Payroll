import { describe, expect, it } from "vitest";
import type { Job } from "../src/jobs/jobs";
import { leasedJob, memoryLeaseStore } from "../src/jobs/leased";
import { tierUnpaidHundredths } from "../src/leave/tier-pay";
import { DEFAULT_PHONE_CHECK_POLICY, phoneChecks } from
  "../src/time/phone-checks";

const DAY = "2026-11-30";
const deps = { log: () => undefined } as never;
const enter = (() => undefined) as never;

describe("leased job", () => {
  it("skips a run while another holder has the lease", async () => {
    let t = 0;
    const store = memoryLeaseStore(() => t);
    let release!: () => void;
    const job: Job = { name: "slow", run: () => new Promise((res) => {
      release = () => res({ done: 1 }); }) };
    let n = 0;
    const leased = leasedJob(job, store, () => `r${n++}`, DAY);
    const first = leased.run(enter, deps);
    await Promise.resolve();
    expect(await leased.run(enter, deps)).toEqual({ skippedLeaseHeld: 1 });
    release();
    expect(await first).toEqual({ done: 1 });
    const third = leased.run(enter, deps);
    await Promise.resolve();
    release();
    expect(await third).toEqual({ done: 1 });
  });

  it("takes a lapsed lease", async () => {
    let t = 0;
    const store = memoryLeaseStore(() => t);
    expect(await store.acquire("k", "a", 1000)).toBe(true);
    expect(await store.acquire("k", "b", 1000)).toBe(false);
    t = 1001;
    expect(await store.acquire("k", "b", 1000)).toBe(true);
    expect(await store.extend("k", "a", 1000)).toBe(false);
    await store.release("k", "a");
    expect(await store.acquire("k", "c", 1000)).toBe(false);
    await store.release("k", "b");
    expect(await store.acquire("k", "c", 1000)).toBe(true);
  });
});

describe("phone checks policy", () => {
  const reading = { lat: 25.2, lng: 55.27, accuracyM: 20 };
  const prev = { point: { lat: 25.9, lng: 55.27 },
    atMs: Date.parse("2026-11-30T08:00:00Z") };
  const now = Date.parse("2026-11-30T08:10:00Z");
  it("is off by default and applies nothing", () => {
    expect(DEFAULT_PHONE_CHECK_POLICY).toBe("off");
    expect(phoneChecks("off", DAY, reading, prev, now))
      .toEqual({ applied: false, exception: null });
  });
  it("records an impossible jump when on", () => {
    expect(phoneChecks("record", DAY, reading, prev, now).exception)
      .toBe("impossible-travel");
  });
  it("records a weak fix when on", () => {
    expect(phoneChecks("record", DAY, { ...reading, accuracyM: 500 }, null,
      now).exception).toBe("weak-fix");
  });
  it("records nothing for a clean punch", () => {
    expect(phoneChecks("record", DAY, reading, null, now))
      .toEqual({ applied: true, exception: null });
  });
});

describe("leave tier adapter", () => {
  it("gives unpaid hundredths of a day for a spell", () => {
    expect(tierUnpaidHundredths(DAY, 40, 10)).toBe(5 * 50 + 5 * 100);
  });
});
