import { PACKS, resolvePack } from "@payroll/tenant";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mmss, nextAnnounce } from "../../src/session/announce";
import { openBus, parseMessage } from "../../src/session/channel";
import { sessionSettings } from "../../src/session/settings";
import { clearSince, clockTime, ensureSince, readSince }
  from "../../src/session/since";
import { setTenantConfig } from "../../src/tenant/tenant";
import { withSession } from "../helpers/session-tenant";

const MIN = 60_000;
const use = (id: string): void => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config);
};
afterEach(() => {
  setTenantConfig(null);
  clearSince();
  vi.unstubAllGlobals();
});

describe("settings", () => {
  it("defaults to 10 minutes, 60 seconds and 8 hours, on", () => {
    withSession(null);
    expect(sessionSettings("")).toEqual({ enabled: true,
      idleMs: 10 * MIN, countdownMs: 60_000, longSessionMs: 8 * 60 * MIN });
  });

  it("is off for every demo tenant, so a talk is never cut short", () => {
    for (const id of Object.keys(PACKS)) {
      use(id);
      expect(sessionSettings("").enabled).toBe(false);
    }
  });

  it("the test-only query still switches a demo tenant's on", () => {
    use("elnilein");
    expect(sessionSettings("?sessionIdleSeconds=3")).toMatchObject({
      enabled: true, idleMs: 3000, countdownMs: 60_000 });
    use("zarqan");
    expect(sessionSettings("?sessionCountdownSeconds=6")).toMatchObject({
      enabled: true, idleMs: 10 * MIN, countdownMs: 6000 });
  });

  it("a pack can set all three", () => {
    withSession({ enabled: true, settings: { idleMinutes: 5,
      countdownSeconds: 20, longSessionHours: 4 } });
    expect(sessionSettings("")).toEqual({ enabled: true,
      idleMs: 5 * MIN, countdownMs: 20_000, longSessionMs: 4 * 60 * MIN });
  });

  it("a pack can switch it off", () => {
    withSession({ enabled: false, settings: {} });
    expect(sessionSettings("").enabled).toBe(false);
  });

  it("is held to the tenant's own, tighter session limits", () => {
    withSession({ enabled: true, settings: { idleMinutes: 12,
      longSessionHours: 7 } }, { sessionIdleMinutes: 5,
      sessionAbsoluteMinutes: 240 });
    const s = sessionSettings("");
    expect(s.idleMs).toBe(5 * MIN);
    expect(s.longSessionMs).toBe(240 * MIN);
  });

  it("falls back for a number that is zero, negative or not a number", () => {
    withSession({ enabled: true, settings: { idleMinutes: 0,
      countdownSeconds: -5, longSessionHours: "soon" } });
    expect(sessionSettings("")).toMatchObject({ idleMs: 10 * MIN,
      countdownMs: 60_000, longSessionMs: 8 * 60 * MIN });
  });

  it("a query can shorten the waits and never lengthen them", () => {
    withSession(null);
    expect(sessionSettings("?sessionIdleSeconds=3" +
      "&sessionCountdownSeconds=6")).toMatchObject({ idleMs: 3000,
      countdownMs: 6000 });
    expect(sessionSettings("?sessionIdleSeconds=99999" +
      "&sessionCountdownSeconds=61")).toMatchObject({ idleMs: 10 * MIN,
      countdownMs: 60_000 });
    for (const bad of ["0", "-3", "abc", "", "0.2", "Infinity"]) {
      expect(sessionSettings(`?sessionIdleSeconds=${bad}`).idleMs)
        .toBe(10 * MIN);
    }
    expect(sessionSettings("?sessionIdleSeconds=3").enabled).toBe(true);
  });

  it("a query cannot switch it back on", () => {
    withSession({ enabled: false, settings: {} });
    expect(sessionSettings("?sessionIdleSeconds=3").enabled).toBe(false);
  });
});

describe("announcements", () => {
  it("speak at the start, then at 30 and 10, never every second", () => {
    let last: number | null = null;
    const said: number[] = [];
    for (let s = 60; s >= 0; s--) {
      const mark = nextAnnounce(last, s);
      if (mark !== null) {
        last = mark;
        said.push(s);
      }
    }
    expect(said).toEqual([60, 30, 10]);
  });

  it("start at 60, 30 and 10 when the countdown is longer", () => {
    let last: number | null = null;
    const said: number[] = [];
    for (let s = 120; s >= 0; s--) {
      const mark = nextAnnounce(last, s);
      if (mark !== null) {
        last = mark;
        said.push(s);
      }
    }
    expect(said).toEqual([120, 60, 30, 10]);
  });

  it("do not repeat a mark that was already passed", () => {
    // Opened late, with 20 s left: say 20, then 10.
    expect(nextAnnounce(null, 20)).toBe(20);
    expect(nextAnnounce(20, 19)).toBeNull();
    expect(nextAnnounce(20, 10)).toBe(10);
    expect(nextAnnounce(10, 9)).toBeNull();
  });

  it("formats the time left", () => {
    expect(mmss(60)).toBe("1:00");
    expect(mmss(59)).toBe("0:59");
    expect(mmss(5)).toBe("0:05");
    expect(mmss(-3)).toBe("0:00");
  });
});

describe("messages between tabs", () => {
  it("accepts only the three shapes, with a number where one is due", () => {
    expect(parseMessage({ type: "out" })).toEqual({ type: "out" });
    expect(parseMessage({ type: "stay", at: 5 })).toEqual({ type: "stay",
      at: 5 });
    expect(parseMessage({ type: "activity", at: 5, extra: 1 }))
      .toEqual({ type: "activity", at: 5 });
    for (const bad of [null, 3, "out", {}, { type: "activity" },
      { type: "stay", at: "5" }, { type: "stay", at: Number.NaN },
      { type: "nope", at: 1 }]) {
      expect(parseMessage(bad)).toBeNull();
    }
  });

  it("works with no BroadcastChannel and blocked storage", () => {
    vi.stubGlobal("BroadcastChannel", undefined);
    const bus = openBus(() => undefined);
    const set = vi.spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("blocked");
      });
    expect(() => bus.post({ type: "out" })).not.toThrow();
    expect(() => bus.close()).not.toThrow();
    set.mockRestore();
  });

  it("falls back to the storage event", () => {
    vi.stubGlobal("BroadcastChannel", undefined);
    const heard: unknown[] = [];
    const bus = openBus((m) => heard.push(m));
    dispatchEvent(Object.assign(new Event("storage"), {
      key: "session-reminder-ping",
      newValue: JSON.stringify({ type: "stay", at: 7, n: 0 }) }));
    dispatchEvent(Object.assign(new Event("storage"), {
      key: "session-reminder-ping", newValue: "not json" }));
    dispatchEvent(Object.assign(new Event("storage"), {
      key: "other", newValue: JSON.stringify({ type: "out" }) }));
    expect(heard).toEqual([{ type: "stay", at: 7 }]);
    bus.close();
  });

  it("uses a BroadcastChannel that throws as no channel at all", () => {
    vi.stubGlobal("BroadcastChannel", function Bad() {
      throw new Error("no");
    });
    expect(() => openBus(() => undefined).close()).not.toThrow();
  });
});

describe("the sign-in time", () => {
  it("is kept once, cleared at sign-out, and shown as HH:MM in Dubai", () => {
    expect(readSince()).toBeNull();
    expect(ensureSince(1000)).toBe(1000);
    expect(ensureSince(5000)).toBe(1000);
    clearSince();
    expect(readSince()).toBeNull();
    const at = Date.parse("2026-11-29T04:05:00Z");
    expect(clockTime(at, "en")).toBe("08:05");
    expect(clockTime(at, "ar")).toBe("08:05");
  });

  it("drops a mark from an earlier day and starts again", () => {
    const DAY = 24 * 60 * MIN;
    expect(ensureSince(1000)).toBe(1000);
    expect(ensureSince(1000 + DAY)).toBe(1000);
    expect(ensureSince(1001 + DAY)).toBe(1001 + DAY);
    expect(readSince()).toBe(1001 + DAY);
    expect(ensureSince(1001 + DAY + 60 * MIN, 30 * MIN))
      .toBe(1001 + DAY + 60 * MIN);
  });

  it("lives for the page when storage is blocked", () => {
    const get = vi.spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("blocked");
      });
    const set = vi.spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("blocked");
      });
    expect(ensureSince(4000)).toBe(4000);
    expect(readSince()).toBe(4000);
    get.mockRestore();
    set.mockRestore();
  });
});
