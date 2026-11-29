import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createMachine,
  type EndReason,
  type Machine,
  type Message,
  type Phase,
} from "../../src/session/machine";
import { CLOCK } from "../helpers/session-clock";

/** The idle state machine, on fake timers (the clock is Date.now). */
const MIN = 60_000;
const IDLE = 15 * MIN;
const COUNT = 60_000;

interface Rig {
  m: Machine;
  phases: Phase[];
  ends: EndReason[];
  sent: Message[];
}

function rig(o: { idleMs?: number; countdownMs?: number;
  visible?: boolean } = {}): Rig {
  const r: Rig = { phases: [], ends: [], sent: [],
    m: undefined as unknown as Machine };
  r.m = createMachine({ clock: CLOCK, idleMs: o.idleMs ?? IDLE,
    countdownMs: o.countdownMs ?? COUNT,
    ...(o.visible === undefined ? {} : { visible: o.visible }),
    post: (x) => r.sent.push(x), onPhase: (p) => r.phases.push(p),
    onEnd: (e) => r.ends.push(e) });
  return r;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-29T08:00:00Z"));
});
afterEach(() => vi.useRealTimers());

describe("idle, warn, countdown, sign out", () => {
  it("stays active before the idle time", () => {
    const r = rig();
    vi.advanceTimersByTime(IDLE - 1);
    expect(r.m.phase()).toBe("active");
    expect(r.phases).toEqual([]);
  });

  it("warns at the idle time, with the whole countdown left", () => {
    const r = rig();
    vi.advanceTimersByTime(IDLE);
    expect(r.m.phase()).toBe("warning");
    expect(r.phases).toEqual(["warning"]);
    expect(r.m.remainingMs()).toBe(COUNT);
    vi.advanceTimersByTime(20_000);
    expect(r.m.remainingMs()).toBe(COUNT - 20_000);
  });

  it("signs out when the countdown runs out, once", () => {
    const r = rig();
    vi.advanceTimersByTime(IDLE + COUNT - 1);
    expect(r.ends).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(r.m.phase()).toBe("ended");
    expect(r.ends).toEqual(["timeout"]);
    vi.advanceTimersByTime(10 * MIN);
    expect(r.ends).toEqual(["timeout"]);
    expect(r.sent).toEqual([{ type: "out" }]);
  });
});

describe("activity", () => {
  it("moves the idle time on", () => {
    const r = rig();
    vi.advanceTimersByTime(IDLE - 5000);
    r.m.activity();
    vi.advanceTimersByTime(IDLE - 1);
    expect(r.m.phase()).toBe("active");
    vi.advanceTimersByTime(1);
    expect(r.m.phase()).toBe("warning");
  });

  it("does not close the dialog in its own tab", () => {
    const r = rig();
    vi.advanceTimersByTime(IDLE + 10_000);
    r.m.activity();
    expect(r.m.phase()).toBe("warning");
    expect(r.m.remainingMs()).toBe(COUNT - 10_000);
  });

  it("is counted once a second, and told to other tabs every 5 s", () => {
    const r = rig();
    for (let i = 0; i < 12; i++) {
      vi.advanceTimersByTime(400);
      r.m.activity();
    }
    const posts = r.sent.filter((x) => x.type === "activity");
    // 4.8 s of activity: the first post only.
    expect(posts).toHaveLength(1);
    vi.advanceTimersByTime(5000);
    r.m.activity();
    expect(r.sent.filter((x) => x.type === "activity")).toHaveLength(2);
  });

  it("after a sleep is not activity: the tab warns instead", () => {
    const r = rig();
    // Timers frozen (asleep), the clock moved on 15.5 minutes.
    vi.setSystemTime(Date.now() + 15.5 * MIN);
    r.m.activity();
    expect(r.m.phase()).toBe("warning");
    expect(r.m.remainingMs()).toBe(COUNT - 30_000);
  });
});

describe("stay and sign out now", () => {
  it("Stay signed in goes back to active and starts the idle time", () => {
    const r = rig();
    vi.advanceTimersByTime(IDLE + 30_000);
    r.m.stay();
    expect(r.m.phase()).toBe("active");
    expect(r.phases).toEqual(["warning", "active"]);
    expect(r.sent).toEqual([{ type: "stay", at: Date.now() }]);
    vi.advanceTimersByTime(IDLE - 1);
    expect(r.m.phase()).toBe("active");
    vi.advanceTimersByTime(1);
    expect(r.m.phase()).toBe("warning");
    expect(r.ends).toEqual([]);
  });

  it("Stay does nothing when no dialog is up", () => {
    const r = rig();
    r.m.stay();
    expect(r.sent).toEqual([]);
    expect(r.phases).toEqual([]);
  });

  it("Stay after the deadline (a late timer) is still a sign-out", () => {
    const r = rig();
    vi.advanceTimersByTime(IDLE + 1);
    vi.setSystemTime(Date.now() + 2 * MIN);
    r.m.stay();
    expect(r.ends).toEqual(["timeout"]);
  });

  it("Sign out now ends it at once and tells the other tabs", () => {
    const r = rig();
    vi.advanceTimersByTime(IDLE + 1000);
    r.m.signOutNow();
    expect(r.ends).toEqual(["manual"]);
    expect(r.m.phase()).toBe("ended");
    expect(r.sent).toEqual([{ type: "out" }]);
    vi.advanceTimersByTime(IDLE);
    expect(r.ends).toEqual(["manual"]);
  });
});

describe("another tab", () => {
  it("activity there postpones the reminder here", () => {
    const r = rig();
    vi.advanceTimersByTime(IDLE - 1000);
    r.m.remote({ type: "activity", at: Date.now() });
    vi.advanceTimersByTime(IDLE - 1);
    expect(r.m.phase()).toBe("active");
    vi.advanceTimersByTime(1);
    expect(r.m.phase()).toBe("warning");
  });

  it("activity or Stay there closes the dialog here", () => {
    for (const type of ["activity", "stay"] as const) {
      const r = rig();
      vi.advanceTimersByTime(IDLE + 20_000);
      r.m.remote({ type, at: Date.now() });
      expect(r.m.phase()).toBe("active");
      expect(r.phases).toEqual(["warning", "active"]);
      r.m.dispose();
    }
  });

  it("does not echo what it hears", () => {
    const r = rig();
    r.m.remote({ type: "activity", at: Date.now() });
    r.m.remote({ type: "stay", at: Date.now() });
    expect(r.sent).toEqual([]);
  });

  it("a sign-out there ends the session here, with no second post", () => {
    const r = rig();
    r.m.remote({ type: "out" });
    expect(r.ends).toEqual(["remote"]);
    expect(r.sent).toEqual([]);
    r.m.remote({ type: "activity", at: Date.now() });
    expect(r.m.phase()).toBe("ended");
  });

  it("an old or future stamp cannot move the clock past now", () => {
    const r = rig();
    vi.advanceTimersByTime(IDLE - 1000);
    r.m.remote({ type: "activity", at: Date.now() + 99 * MIN });
    vi.advanceTimersByTime(IDLE - 1);
    expect(r.m.phase()).toBe("active");
    vi.advanceTimersByTime(1);
    expect(r.m.phase()).toBe("warning");
  });
});

describe("a tab that is hidden", () => {
  it("sets no reminder while hidden and checks when shown", () => {
    const r = rig();
    r.m.setVisible(false);
    vi.advanceTimersByTime(IDLE + 10_000);
    expect(r.m.phase()).toBe("active");
    expect(r.phases).toEqual([]);
    r.m.setVisible(true);
    expect(r.m.phase()).toBe("warning");
    expect(r.m.remainingMs()).toBe(COUNT - 10_000);
  });

  it("is signed out when shown past the countdown too", () => {
    const r = rig();
    r.m.setVisible(false);
    vi.advanceTimersByTime(IDLE + COUNT + MIN);
    expect(r.ends).toEqual([]);
    r.m.setVisible(true);
    expect(r.ends).toEqual(["timeout"]);
  });

  it("shown early just goes on waiting", () => {
    const r = rig();
    r.m.setVisible(false);
    vi.advanceTimersByTime(5 * MIN);
    r.m.setVisible(true);
    expect(r.m.phase()).toBe("active");
    vi.advanceTimersByTime(IDLE - 5 * MIN);
    expect(r.m.phase()).toBe("warning");
  });

  it("keeps counting down when hidden after the dialog came up", () => {
    const r = rig();
    vi.advanceTimersByTime(IDLE + 10_000);
    r.m.setVisible(false);
    vi.advanceTimersByTime(COUNT);
    expect(r.ends).toEqual(["timeout"]);
  });

  it("starts hidden with nothing running", () => {
    const r = rig({ visible: false });
    vi.advanceTimersByTime(3 * IDLE);
    expect(r.phases).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("settings", () => {
  it("honours a short idle time and countdown", () => {
    const r = rig({ idleMs: 3000, countdownMs: 4000 });
    vi.advanceTimersByTime(3000);
    expect(r.m.phase()).toBe("warning");
    vi.advanceTimersByTime(4000);
    expect(r.ends).toEqual(["timeout"]);
  });

  it("leaves no timer behind after dispose", () => {
    const r = rig();
    r.m.dispose();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(3 * IDLE);
    expect(r.ends).toEqual([]);
  });
});
