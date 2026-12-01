import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { punchKey } from "../src/devices/index";
import {
  DEMO_FAIL_FIRST_TRY,
  DEMO_READER_DEVICE,
  DEMO_READER_NAME,
  DEMO_STRAY_PERSON,
  demoDay,
  demoReader,
  demoSyncUntil,
  MAX_SYNC_ATTEMPTS,
  outsideEmployment,
  peopleMap,
  retryPlan,
  retrySync,
  syncRun,
  type ReaderConnector,
  type SyncInput,
} from "../src/reader/index";

const DAY = "2026-10-27";
const CODES = ["0001", "0002", "0003"];
const people = peopleMap([{ employeeId: "a", badges: ["0001"] },
  { employeeId: "b", badges: ["2"] }, { employeeId: "c", badges: ["3"] },
  { employeeId: "d", badges: ["003"] }]);
const devices = [{ code: DEMO_READER_DEVICE, status: "active" as const }];
/** Everyone on file was employed from long before the demo day. */
const since = (joiningDate: string, lastWorkingDate: string | null = null) =>
  ({ joiningDate, lastWorkingDate });
const employed = new Map([["a", since("2020-01-01")],
  ["b", since("2020-01-01")], ["c", since("2020-01-01")],
  ["d", since("2020-01-01")]]);

const input = (over: Partial<SyncInput> = {}): SyncInput => ({
  connector: demoReader({ personCodes: CODES,
    failFirstTry: DEMO_FAIL_FIRST_TRY(DAY) }),
  deviceCode: DEMO_READER_DEVICE, cursor: null,
  until: demoSyncUntil(DAY, 1), kept: new Set(), people, devices,
  employment: employed, ...over });

describe("the Demo reader", () => {
  it("is labelled and deterministic from the day", () => {
    const r = demoReader({ personCodes: CODES });
    expect(r.name).toBe(DEMO_READER_NAME);
    expect(r.name).toBe("Demo reader");
    expect(r.demo).toBe(true);
    expect(demoDay(DAY, "D-1", CODES)).toEqual(demoDay(DAY, "D-1", CODES));
    expect(demoDay(DAY, "D-1", CODES).length).toBe(CODES.length * 2 + 2);
    expect(() => demoDay("27/10/2026", "D-1", CODES)).toThrow(/day/);
  });
  it("pulls only the schedule up to `until`, from the cursor", () => {
    const r = demoReader({ personCodes: CODES });
    const first = r.pull({ deviceCode: "D-1", since: null,
      until: `${DAY}T08:30:00`, attempt: 1 });
    expect(first.ok && first.punches.every((p) => p.at <=
      `${DAY}T08:30:00`)).toBe(true);
    const later = r.pull({ deviceCode: "D-1", since: `${DAY}T08:30:00`,
      until: `${DAY}T17:30:00`, attempt: 1 });
    expect(later.ok && later.punches.some((p) => p.direction === "out"))
      .toBe(true);
  });
  it("fails the listed window once, then answers", () => {
    const r = demoReader({ personCodes: CODES,
      failFirstTry: [`${DAY}T12:30:00`] });
    const req = { deviceCode: "D-1", since: null,
      until: `${DAY}T12:30:00` };
    expect(r.pull({ ...req, attempt: 1 }))
      .toEqual({ ok: false, failure: "offline" });
    expect(r.pull({ ...req, attempt: 2 }).ok).toBe(true);
  });
  it("sync slots clamp to the day's last", () => {
    expect(demoSyncUntil(DAY, 1)).toBe(`${DAY}T08:30:00`);
    expect(demoSyncUntil(DAY, 9)).toBe(`${DAY}T17:30:00`);
  });
});

describe("one sync run", () => {
  it("maps person codes, converts Dubai time to UTC", () => {
    const r = syncRun(input());
    expect(r.status).toBe("ok");
    expect(r.cursor).toBe(`${DAY}T08:30:00`);
    expect(r.punches.map((p) => p.employeeId)).toEqual(["a", "b"]);
    const first = r.punches[0]!;
    expect(first).toMatchObject({ source: "reader", badge: "0001",
      at: `${DAY}T07:40:00`, atUtc: `${DAY}T03:40:00.000Z` });
    expect(first.key).toBe(punchKey(first));
  });
  it("a code two people hold, or no one, is unmatched", () => {
    const r = syncRun(input());
    const reasons = r.unmatched.map((p) => [p.badge, p.reason]);
    expect(reasons).toEqual([["0003", "unknown-person"],
      [DEMO_STRAY_PERSON, "unknown-person"]]);
    expect(people.has("3")).toBe(false);
  });
  it("an unknown or disabled device never matches", () => {
    const none = syncRun(input({ devices: [] }));
    expect(none.punches).toEqual([]);
    expect(new Set(none.unmatched.map((p) => p.reason)))
      .toEqual(new Set(["unknown-device"]));
    const off = syncRun(input({ devices: [{ code: DEMO_READER_DEVICE,
      status: "disabled" }] }));
    expect(off.unmatched[0]?.reason).toBe("disabled-device");
  });
  it("leaves out what is kept and the resent minutes", () => {
    const one = syncRun(input({ until: `${DAY}T08:15:00` }));
    const kept = new Set([...one.punches, ...one.unmatched]
      .map((p) => p.key));
    // The resent ten minutes before 08:15 hold the stray 08:12 punch.
    const two = syncRun(input({ cursor: one.cursor, kept,
      until: `${DAY}T12:00:00` }));
    expect(two.status).toBe("ok");
    expect(two.duplicates).toBe(1);
    expect(two.punches).toEqual([]);
    const again = syncRun(input({ kept, until: `${DAY}T08:15:00` }));
    expect(again.duplicates).toBe(one.punches.length +
      one.unmatched.length);
  });
  it("names a malformed punch in the errors", () => {
    const r = syncRun(input({ until: `${DAY}T17:30:00` }));
    expect(r.errors).toEqual([{ index: expect.any(Number),
      problem: "person" }]);
    // The line itself is never kept: no raw text, no person code.
    expect(JSON.stringify(r.errors)).not.toContain(DEMO_READER_DEVICE);
    expect(JSON.stringify(r.errors)).not.toContain(DAY);
    const bad: ReaderConnector = { id: "x", name: "x", demo: true,
      pull: () => ({ ok: true, punches: [
        { deviceCode: "bad code", personCode: "1", at: `${DAY}T08:00:00`,
          direction: "in" },
        { deviceCode: "D-1", personCode: "1", at: `${DAY}T25:00:00`,
          direction: "in" },
        { deviceCode: "D-1", personCode: "1", at: "2026-02-30T08:00:00",
          direction: "in" },
        { deviceCode: "D-1", personCode: "1", at: `${DAY}T08:00:00`,
          direction: "both" as never }] }) };
    expect(syncRun(input({ connector: bad })).errors.map((e) => e.problem))
      .toEqual(["device", "time", "time", "direction"]);
  });
  it("a failed pull keeps the cursor and keeps nothing", () => {
    const r = syncRun(input({ cursor: `${DAY}T08:30:00`,
      until: demoSyncUntil(DAY, 2) }));
    expect(r).toMatchObject({ status: "failed", failure: "offline",
      attempt: 1, cursor: `${DAY}T08:30:00`, punches: [], pulled: 0 });
  });
  it("each punch and each error names its line's place in the feed",
    () => {
      const feed: ReaderConnector = { id: "f", name: "f", demo: true,
        pull: () => ({ ok: true, punches: [
          { deviceCode: DEMO_READER_DEVICE, personCode: "1",
            at: `${DAY}T08:00:00`, direction: "in" },
          { deviceCode: DEMO_READER_DEVICE, personCode: "",
            at: `${DAY}T08:05:00`, direction: "in" },
          { deviceCode: DEMO_READER_DEVICE, personCode: "2",
            at: `${DAY}T08:10:00`, direction: "in" }] }) };
      const r = syncRun(input({ connector: feed }));
      expect(r.punches.map((p) => [p.employeeId, p.index]))
        .toEqual([["a", 0], ["b", 2]]);
      expect(r.errors).toEqual([{ index: 1, problem: "person" }]);
    });
  it("a punch after the last working date is unmatched, not matched",
    () => {
      // Person 0002 left on the day before the demo day.
      const left = new Map(employed);
      left.set("b", since("2020-01-01", "2026-10-26"));
      const r = syncRun(input({ employment: left,
        until: `${DAY}T17:30:00` }));
      expect(r.punches.map((p) => p.employeeId)).not.toContain("b");
      const gone = r.unmatched.filter((p) => p.badge === "0002");
      expect(gone.map((p) => p.reason)).toEqual(
        ["after-last-working-date", "after-last-working-date"]);
      expect(r.errors.filter((e) => e.problem ===
        "after-last-working-date")).toHaveLength(2);
    });
  it("a punch on the last working date still matches", () => {
    const left = new Map(employed);
    left.set("b", since("2020-01-01", DAY));
    const r = syncRun(input({ employment: left, until: `${DAY}T17:30:00` }));
    expect(r.punches.map((p) => p.employeeId)).toContain("b");
    expect(r.errors.map((e) => e.problem)).not.toContain(
      "after-last-working-date");
  });
  it("a punch before the joining date is unmatched", () => {
    const early = new Map(employed);
    early.set("b", since("2026-10-28"));
    const r = syncRun(input({ employment: early,
      until: `${DAY}T17:30:00` }));
    expect(r.punches.map((p) => p.employeeId)).not.toContain("b");
    expect(r.unmatched.filter((p) => p.badge === "0002")
      .map((p) => p.reason)).toEqual(["before-start-date",
      "before-start-date"]);
  });
  it("the employment window decides by Dubai day, both ends included",
    () => {
      const w = since("2026-10-27", "2026-10-28");
      expect(outsideEmployment("2026-10-26", w)).toBe("before-start-date");
      expect(outsideEmployment("2026-10-27", w)).toBeNull();
      expect(outsideEmployment("2026-10-28", w)).toBeNull();
      expect(outsideEmployment("2026-10-29", w))
        .toBe("after-last-working-date");
      expect(outsideEmployment("2026-10-29", since("2026-01-01")))
        .toBeNull();
    });
  it("UTC across midnight", () => {
    const night: ReaderConnector = { id: "n", name: "n", demo: true,
      pull: () => ({ ok: true, punches: [{ deviceCode: DEMO_READER_DEVICE,
        personCode: "1", at: "2026-10-27T02:00:00", direction: "in" }] }) };
    const r = syncRun(input({ connector: night }));
    expect(r.punches[0]?.atUtc).toBe("2026-10-26T22:00:00.000Z");
  });
});

describe("retry", () => {
  it("plans at most four attempts with growing waits", () => {
    expect(retryPlan(1)).toEqual({ canRetry: true, nextAttempt: 2,
      waitMinutes: 1 });
    expect(retryPlan(3).waitMinutes).toBe(15);
    expect(retryPlan(MAX_SYNC_ATTEMPTS).canRetry).toBe(false);
    expect(retryPlan(0).canRetry).toBe(false);
  });
  it("tries the failed window again and succeeds", () => {
    const i = input({ cursor: `${DAY}T08:30:00`,
      until: demoSyncUntil(DAY, 2) });
    const failed = syncRun(i);
    const ok = retrySync(i, failed);
    expect(ok).toMatchObject({ status: "ok", attempt: 2,
      cursor: `${DAY}T12:30:00` });
    expect(() => retrySync(i, ok)).toThrow(/only a failed/);
    expect(() => retrySync(i, { ...failed, attempt: 4 }))
      .toThrow(/no attempts/);
  });
});

describe("purity", () => {
  it("no clock, browser global, timer, network or randomness", () => {
    const dir = join(import.meta.dirname, "..", "src", "reader");
    const banned = [/Date\.now/, /new Date\(\)/, /\bwindow\b/,
      /\bdocument\b/, /setTimeout/, /setInterval/, /fetch\(/,
      /localStorage/, /Math\.random/, /from\s+["']node:/];
    for (const f of readdirSync(dir)) {
      const t = readFileSync(join(dir, f), "utf8");
      for (const re of banned) expect(re.test(t), `${f} ${re}`).toBe(false);
      for (const line of t.split("\n")) {
        expect(line.length, `${f}: ${line}`).toBeLessThanOrEqual(80);
      }
    }
  });
});
