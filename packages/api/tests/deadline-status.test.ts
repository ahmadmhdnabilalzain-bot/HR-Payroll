import type { Deadline } from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { deadlineStatus } from "../src/deadlines/status";
import { toIcs } from "../src/export/ics";

describe("deadlineStatus", () => {
  const at = (today: string, done: string | null = null) =>
    deadlineStatus(today, "2026-07-01", "2026-07-02", done);
  it("moves from upcoming to overdue by the Dubai date", () => {
    expect(at("2026-06-20")).toBe("upcoming");
    expect(at("2026-06-26")).toBe("due-soon");
    expect(at("2026-07-01")).toBe("due-soon");
    expect(at("2026-07-02")).toBe("overdue");
    expect(at("2026-07-09", "2026-06-30")).toBe("done");
    expect(at("2026-07-09", "2026-07-03")).toBe("done-late");
    expect(deadlineStatus("2026-07-02", "2026-07-01", null, null))
      .toBe("overdue");
    expect(deadlineStatus("2026-07-01", "2026-07-01", null, null))
      .toBe("due-soon");
  });
});

const rule = { id: "deadline.wps.due", label: "WPS salary due date",
  formula: "f", inputs: {}, result: "2026-07-01", rules: [{
    key: "wpsDueDayOfNextMonth", value: "1", status: "secondary" as const,
    packId: "ae-deadlines", packVersion: "2026-06-01",
    overridden: false }] };

function dl(id: string, label: string): Deadline {
  return { id, kind: "wps-salary", period: { year: 2026, month: 6 },
    dueDate: "2026-07-01", alertFrom: "2026-07-02", status: "upcoming",
    statusLabel: "Upcoming", doneOn: null, rule: { ...rule, label },
    productDefaults: [] };
}

describe("toIcs", () => {
  it("writes two folded, escaped events with CRLF", () => {
    const text = toIcs([dl("wps-salary:2026-06", "a, b; c"),
      dl("wps-salary:2026-07", "x".repeat(200))],
    new Date("2026-06-01T08:00:00Z"));
    expect(text.match(/BEGIN:VEVENT/g)!.length).toBe(2);
    expect(text.endsWith("\r\n")).toBe(true);
    const lines = text.split("\r\n").slice(0, -1);
    for (const l of lines) {
      expect(Buffer.byteLength(l)).toBeLessThanOrEqual(75);
      expect(l.includes("\n")).toBe(false);
    }
    expect(text).toContain("DTSTART;VALUE=DATE:20260701");
    expect(text).toContain("UID:wps-salary:2026-06@payroll");
    expect(text).toContain("DTSTAMP:20260601T080000Z");
    expect(text.replace(/\r\n /g, "")).toContain("a\\, b\\; c");
  });
});
