import { describe, expect, it } from "vitest";
import {
  addWorked,
  clockOf,
  clocksOf,
  levelOf,
  minuteAt,
  pickAssignee,
  raise,
  routePriority,
  routeQueue,
  type RoutedQueue,
  type SlaPolicy,
  type SlaSettings,
  type SlaTicket,
} from "../src/helpdesk";

const CAL: SlaSettings = { workDays: [1, 2, 3, 4, 5], startMin: 480,
  endMin: 1020, warnPct: 75 };
const STD: SlaPolicy = { calendar: "business", targets: {
  low: { firstMin: 480, resolveMin: 2400 },
  normal: { firstMin: 240, resolveMin: 1440 },
  high: { firstMin: 120, resolveMin: 720 },
  urgent: { firstMin: 60, resolveMin: 240 } } };
const ALWAYS: SlaPolicy = { ...STD, calendar: "always" };
// A Tuesday, 09:00.
const NOW = minuteAt("2026-10-27");

const t0: SlaTicket = { priority: "normal", status: "open",
  createdAt: NOW, firstResponseAt: null, resolvedAt: null, pauses: [] };

describe("service clocks", () => {
  it("run, warn, breach in working time", () => {
    const at = (m: number) => clockOf(t0, "first", STD, CAL, NOW + m);
    expect(at(30).state).toBe("ok");
    expect(at(200).state).toBe("warning");
    expect(at(241).state).toBe("breached");
    expect(at(0).dueAt).toBe(NOW + 240);
  });

  it("stop while waiting for the customer", () => {
    const t: SlaTicket = { ...t0, firstResponseAt: NOW + 10,
      pauses: [{ from: NOW + 60, to: null }] };
    const c = clockOf(t, "resolve", STD, CAL, NOW + 600);
    expect(c.state).toBe("paused");
    expect(c.dueAt).toBeNull();
    expect(c.used).toBe(60);
    const back = { ...t, pauses: [{ from: NOW + 60, to: NOW + 360 }] };
    const d = clockOf(back, "resolve", STD, CAL, NOW + 600);
    expect(d.used).toBe(180);
    expect(d.dueAt).toBe(addWorked(NOW, 1440 + 300, CAL));
  });

  it("an ended clock is met, or met late, never mistaken", () => {
    const ok = { ...t0, firstResponseAt: NOW + 100 };
    const late = { ...t0, firstResponseAt: NOW + 300 };
    expect(clockOf(ok, "first", STD, CAL, NOW + 900).state).toBe("met");
    expect(clockOf(late, "first", STD, CAL, NOW + 900).state)
      .toBe("late");
  });

  it("levels: warning 1, breach 2, long breach 3, none when solved", () => {
    const t: SlaTicket = { ...t0, firstResponseAt: NOW,
      priority: "urgent" };
    // urgent resolution target 240; warn at 75 percent = 180.
    expect(levelOf(t, STD, CAL, NOW + 100)).toBe(0);
    expect(levelOf(t, STD, CAL, NOW + 190)).toBe(1);
    expect(levelOf(t, STD, CAL, NOW + 260)).toBe(2);
    expect(levelOf(t, ALWAYS, CAL, NOW + 240 + 1441)).toBe(3);
    expect(levelOf(t, ALWAYS, CAL, NOW + 240 + 600)).toBe(2);
    expect(levelOf({ ...t, status: "resolved", resolvedAt: NOW + 10 },
      STD, CAL, NOW + 900)).toBe(0);
  });

  it("a resolved ticket's badge is its resolution clock", () => {
    const t: SlaTicket = { ...t0, status: "closed",
      firstResponseAt: NOW + 500, resolvedAt: NOW + 100 };
    const c = clocksOf(t, STD, CAL, NOW + 2000);
    expect(c.first.state).toBe("late");
    expect(c.badge).toBe("met");
  });
});

const Q = (id: string, kind: RoutedQueue["kind"], keywords: string[],
  extra: Partial<RoutedQueue> = {}): RoutedQueue => ({ id, kind,
  members: ["a", "b", "c"], auto: "round-robin", keywords, last: "",
  ...extra });

describe("routing", () => {
  const qs = [Q("q1", "customer", ["card"]), Q("q2", "customer",
    ["login"]), Q("q3", "staff", ["vpn"])];
  it("routes by keyword, else the first queue of the kind", () => {
    expect(routeQueue("My card was declined", "customer", qs)!.queueId)
      .toBe("q1");
    expect(routeQueue("cannot login to the app", "customer", qs)!
      .queueId).toBe("q2");
    expect(routeQueue("nothing special", "customer", qs))
      .toEqual({ queueId: "q1", why: "default" });
    expect(routeQueue("VPN is slow", "staff", qs)!.queueId).toBe("q3");
    expect(routeQueue("anything", "staff", [])).toBeNull();
  });
  it("picks a priority from the words and raises one step", () => {
    expect(routePriority("Urgent outage").priority).toBe("urgent");
    expect(routePriority("It failed again").priority).toBe("high");
    expect(routePriority("A question").priority).toBe("normal");
    expect(raise("low")).toBe("normal");
    expect(raise("urgent")).toBe("urgent");
  });
  it("assigns round robin and least loaded", () => {
    const q = qs[0]!;
    const none = () => 0;
    expect(pickAssignee(q, none)).toBe("a");
    expect(pickAssignee({ ...q, last: "a" }, none)).toBe("b");
    expect(pickAssignee({ ...q, last: "c" }, none)).toBe("a");
    expect(pickAssignee({ ...q, auto: "manual" }, none)).toBeNull();
    const least = { ...q, auto: "least-loaded" as const };
    expect(pickAssignee(least, (m) => m === "a" ? 3 : m === "b" ? 1 : 2))
      .toBe("b");
  });
});
