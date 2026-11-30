import { describe, expect, it } from "vitest";
import { DAY, minuteAt } from "../../src/helpdesk/clock";
import { DESK_INITIAL, DESK_SETTINGS, type SlaPolicy, type Ticket,
  type World } from "../../src/helpdesk/model";
import { figures } from "../../src/helpdesk/overview-data";
import { ALL, backlog, firstResponse, median, pct, satisfaction, scope,
  slaMet, tableCsv, tablesCsv, tenths, workload }
  from "../../src/helpdesk/report-data";
import { world } from "../../src/helpdesk/world";

const D = "2026-10-27";
const NOW = minuteAt(D, 9);
const TG = { firstMin: 60, resolveMin: 240 };
const POL = (id: string, calendar: SlaPolicy["calendar"]): SlaPolicy => ({
  id, name: { en: id, ar: id }, calendar,
  targets: { low: TG, normal: TG, high: TG, urgent: TG } });

const base = world(DESK_INITIAL);
const tk = (n: number, o: Partial<Ticket> = {}): Ticket => ({
  ...base.tickets[0]!, id: `t${String(n)}`, ref: `HD-9${String(n)}`,
  queueId: "q1", kind: "customer", priority: "normal", status: "open",
  assignee: null, createdAt: NOW, firstResponseAt: null, resolvedAt: null,
  closedAt: null, pauses: [], survey: null, ...o });

const mini = (tickets: Ticket[]): World => ({ ...base, tickets,
  queues: [{ ...base.queues[0]!, id: "q1", members: ["p1", "p2"],
    policyId: "always" }, { ...base.queues[0]!, id: "q2", members: ["p3"],
    policyId: "biz", kind: "staff" }],
  policies: [POL("always", "always"), POL("biz", "business")] });

describe("scope and small helpers", () => {
  it("filters by queue, kind and the seat's view", () => {
    const w = mini([tk(1), tk(2, { queueId: "q2", kind: "staff" })]);
    expect(scope(w).length).toBe(2);
    expect(scope(w, { queue: "q2", kind: "all" }).map((t) => t.id))
      .toEqual(["t2"]);
    expect(scope(w, { queue: "", kind: "customer" }).map((t) => t.id))
      .toEqual(["t1"]);
    expect(scope(w, { ...ALL, sees: (t) => t.kind === "staff" })
      .map((t) => t.id)).toEqual(["t2"]);
  });
  it("percent is whole and never divides by zero", () => {
    expect(pct(3, 4)).toBe(75);
    expect(pct(1, 3)).toBe(33);
    expect(pct(0, 0)).toBeNull();
    expect(median([])).toBeNull();
    expect(median([5, 1, 3])).toBe(3);
    expect(median([1, 2, 3, 4])).toBe(3);
    expect(tenths(37)).toBe("3.7");
  });
});

describe("backlog", () => {
  const w = mini([
    tk(1, { createdAt: NOW - 60 }), tk(2, { createdAt: NOW - 1.5 * DAY }),
    tk(3, { createdAt: NOW - 2 * DAY }), tk(4, { createdAt: NOW - 5 * DAY }),
    tk(5, { createdAt: NOW - 9 * DAY }),
    tk(6, { status: "resolved", createdAt: NOW - 3 * DAY,
      resolvedAt: NOW - 100 }),
    tk(7, { status: "closed", createdAt: NOW - 20 * DAY,
      resolvedAt: NOW - 20 * DAY + 60 })]);
  const b = backlog(w, ALL, NOW);
  it("puts open tickets in age buckets 0-1, 2-3, 4-7, 8+", () => {
    expect(b.buckets.map((x) => x.length)).toEqual([2, 1, 1, 1]);
    expect(b.ids.length).toBe(5);
    expect(b.rows[0]!.queueId).toBe("q1");
    expect(b.rows[0]!.buckets[3]).toEqual(["t5"]);
  });
  it("counts created and resolved for the last 14 days", () => {
    expect(b.days.length).toBe(14);
    const last = b.days[13]!;
    expect(last.day).toBe(D);
    expect(last.created).toEqual(["t1"]);
    expect(last.resolved).toEqual(["t6"]);
    expect(b.days[0]!.day).toBe("2026-10-14");
    expect(b.days.some((d) => d.created.includes("t7"))).toBe(false);
  });
});

describe("SLA met", () => {
  const w = mini([
    tk(1, { firstResponseAt: NOW + 30, resolvedAt: NOW + 100 }),
    tk(2, { firstResponseAt: NOW + 90, resolvedAt: NOW + 300 }),
    tk(3, { createdAt: NOW - 300 }),
    tk(4, { createdAt: NOW - 10 })]);
  const r = slaMet(w, ALL, DESK_SETTINGS, NOW);
  it("a clock that ended late is not met", () => {
    expect(r.total.first.all).toContain("t2");
    expect(r.total.first.met).not.toContain("t2");
    expect(r.total.resolve.met).not.toContain("t2");
  });
  it("a running ticket past the limit is not met; inside is left out",
    () => {
      expect(r.total.first.all).toContain("t3");
      expect(r.total.first.met).not.toContain("t3");
      expect(r.total.first.all).not.toContain("t4");
      expect(r.total.resolve.all).not.toContain("t4");
      expect(r.total.first.met).toEqual(["t1"]);
      expect(r.total.first.all).toEqual(["t1", "t2", "t3"]);
      expect(pct(r.total.resolve.met.length, r.total.resolve.all.length))
        .toBe(33);
    });
  it("groups by queue and priority", () => {
    expect(r.byQueue.map((x) => x.key)).toEqual(["q1"]);
    expect(r.byPriority.map((x) => x.key)).toEqual(["normal"]);
  });
});

describe("first response", () => {
  it("averages and takes the median in working minutes", () => {
    const w = mini([
      tk(1, { firstResponseAt: NOW + 10 }),
      tk(2, { firstResponseAt: NOW + 20 }),
      tk(3, { firstResponseAt: NOW + 60 }), tk(4)]);
    const r = firstResponse(w, ALL, DESK_SETTINGS);
    expect(r.total.ids).toEqual(["t1", "t2", "t3"]);
    expect(r.total.avg).toBe(30);
    expect(r.total.median).toBe(20);
  });
  it("uses the policy calendar (overnight does not count)", () => {
    const at = minuteAt(D, 16, 30);
    const w = mini([tk(1, { queueId: "q2", kind: "staff", createdAt: at,
      firstResponseAt: minuteAt("2026-10-28", 8, 30) })]);
    const r = firstResponse(w, ALL, DESK_SETTINGS);
    expect(r.total.avg).toBe(60);
    expect(r.byQueue[0]!.key).toBe("q2");
  });
  it("has no figure when nothing was answered", () => {
    const r = firstResponse(mini([tk(1)]), ALL, DESK_SETTINGS);
    expect(r.total.avg).toBeNull();
    expect(r.total.median).toBeNull();
    expect(r.byQueue).toEqual([]);
  });
});

describe("satisfaction", () => {
  const sv = (score: number | null) => ({ askedAt: NOW, score, comment:
    "c", answeredAt: score === null ? null : NOW, by: "x" });
  it("counts answered of asked, the average and the scores", () => {
    const w = mini([tk(1, { survey: sv(5) }), tk(2, { survey: sv(4) }),
      tk(3, { survey: sv(2) }), tk(4, { survey: sv(null) }), tk(5)]);
    const r = satisfaction(w, ALL);
    expect(r.asked.length).toBe(4);
    expect(r.answered).toEqual(["t1", "t2", "t3"]);
    expect(r.avgTenths).toBe(37);
    expect(r.dist.map((x) => x.length)).toEqual([0, 1, 0, 1, 1]);
    expect(r.low).toEqual(["t3"]);
  });
  it("copes with no answers", () => {
    const r = satisfaction(mini([tk(1, { survey: sv(null) }), tk(2)]),
      ALL);
    expect(r.asked.length).toBe(1);
    expect(r.answered).toEqual([]);
    expect(r.avgTenths).toBeNull();
    expect(satisfaction(mini([]), ALL).asked).toEqual([]);
  });
  it("the seed has answers 5, 4 and 2", () => {
    const r = satisfaction(base, ALL);
    expect(r.answered.length).toBe(3);
    expect(r.asked.length).toBe(4);
    expect(r.low.length).toBe(1);
  });
});

describe("workload", () => {
  it("counts open, resolved this week and first response per person",
    () => {
      const w = mini([
        tk(1, { assignee: "p1", firstResponseAt: NOW + 20 }),
        tk(2, { assignee: "p1", status: "resolved",
          createdAt: NOW - 2 * DAY, firstResponseAt: NOW - 2 * DAY + 40,
          resolvedAt: NOW - DAY }),
        tk(3, { assignee: "p2", status: "resolved",
          createdAt: NOW - 20 * DAY, resolvedAt: NOW - 10 * DAY }),
        tk(4)]);
      const r = workload(w, ALL, DESK_SETTINGS, NOW);
      const p1 = r.find((x) => x.person === "p1")!;
      expect(p1.open).toEqual(["t1"]);
      expect(p1.week).toEqual(["t2"]);
      expect(p1.avgFirst).toBe(30);
      expect(r.find((x) => x.person === "p2")!.week).toEqual([]);
      expect(r.find((x) => x.person === "")!.open).toEqual(["t4"]);
    });
});

describe("the overview's figures", () => {
  it("count staff tickets only for a view that sees staff only", () => {
    const all = figures(base, DESK_SETTINGS, NOW, "emp-016", () => true);
    const it = figures(base, DESK_SETTINGS, NOW, "emp-016",
      (t) => t.kind === "staff");
    expect(all.open.length).toBeGreaterThan(it.open.length);
    expect(it.open.every((id) => base.tickets.find((t) => t.id === id)!
      .kind === "staff")).toBe(true);
    expect(it.queues.every((q) => q.queueId === "q-s3" ||
      q.queueId === "q-s4")).toBe(true);
    expect(all.sat.answered.length).toBe(3);
  });
});

describe("CSV text", () => {
  it("has the header line and a line per row", () => {
    const csv = tableCsv(["Queue", "Open"], [["Sales", 3], ["B, C", 0]]);
    expect(csv).toContain("Queue,Open\r\nSales,3\r\n");
    expect(csv).toContain('"B, C",0');
  });
  it("joins tables with a title and a blank line", () => {
    const csv = tablesCsv([{ title: "One", columns: ["a"], rows: [[1]] },
      { title: "Two", columns: ["b"], rows: [["=x"]] }]);
    expect(csv).toContain("One\r\na\r\n1\r\n\r\nTwo\r\nb\r\n'=x");
  });
});
