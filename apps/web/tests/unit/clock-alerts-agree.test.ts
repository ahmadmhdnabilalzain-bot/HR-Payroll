import { describe, expect, it } from "vitest";
import { alertsToday } from "../../src/clock/alerts";
import {
  directReportIds,
  teamStatuses,
  type TeamStatus,
} from "../../src/clock/team-status";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState } from "../../src/demo/state";

/**
 * A clock alert can never contradict the summaries. For the demo day
 * (27 October 2026), every late and missing alert must match the status
 * clock/team-status.ts gives the same person, at several clock times.
 * Late means the status is late; missing means it is absent; no other
 * status carries either alert. Checked for the manager's team and for
 * the whole company (HR), which includes the people who are late.
 */
const d = buildDemoData();
const MANAGER = "emp-016";
const TIMES = ["07:55", "08:10", "08:20", "12:00", "17:00"] as const;

const withRole = (role: DemoState["role"], clockNow: string): DemoState =>
  ({ ...INITIAL, role, clockNow });

/** The alert kind each team status must carry, and no other. */
const ALERT_FOR: Partial<Record<TeamStatus, "late" | "missing">> = {
  late: "late", absent: "missing",
};

const populations = {
  "manager's team": (): readonly string[] => directReportIds(d, MANAGER),
  "whole company": (): readonly string[] => d.people.people().map((p) =>
    p.id),
};

describe("clock alerts agree with team-status.ts", () => {
  for (const [name, ids] of Object.entries(populations)) {
    const role: DemoState["role"] = name === "manager's team"
      ? "manager" : "hr";
    for (const clockNow of TIMES) {
      it(`agrees with the status of ${name} at ${clockNow}`, () => {
        const s = withRole(role, clockNow);
        const people = ids();
        const statuses = new Map(teamStatuses(d, s, people).map((m) =>
          [m.id, m.status]));
        const alerts = alertsToday(d, s, people);
        for (const id of people) {
          const status = statuses.get(id);
          const kinds = alerts.filter((a) => a.employeeId === id)
            .map((a) => a.kind);
          const expected = status === undefined ? undefined
            : ALERT_FOR[status];
          for (const kind of ["late", "missing"] as const) {
            expect(kinds.includes(kind),
              `${id} is ${status} at ${clockNow}; ${kind} alert`)
              .toBe(expected === kind);
          }
        }
      });
    }
  }

  it("is not vacuous: late and absent people occur in the company", () => {
    const seen = new Set<TeamStatus>();
    for (const clockNow of TIMES) {
      for (const m of teamStatuses(d, withRole("hr", clockNow),
        populations["whole company"]())) {
        seen.add(m.status);
      }
    }
    expect(seen).toContain("late");
    expect(seen).toContain("absent");
  });
});
