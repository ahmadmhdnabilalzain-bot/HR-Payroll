import { describe, expect, it } from "vitest";
import { waitingCount } from "../../src/demo/approvals";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce } from "../../src/demo/state";
import { seedTime } from "../../src/demo/time-seed";

const d = buildDemoData();
const s = seedTime({ ...INITIAL }, d, reduce);

/** The seeded week of device punches and work-from-home agent days. */
describe("the time seed", () => {
  it("fills a week of punches with two exceptions and one missed", () => {
    expect(s.punchDevices).toHaveLength(3);
    const days = new Set(s.devicePunches.map((p) => p.at.slice(0, 10)));
    expect([...days].sort().at(-1)).toBe("2026-10-26");
    expect(days.size).toBe(6);
    const waiting = s.devicePunches.filter((p) => p.state === "awaiting");
    expect(waiting).toHaveLength(2);
    const people = new Set(s.devicePunches.filter((p) =>
      p.state === "matched").map((p) => p.employeeId));
    expect(people.size).toBe(9);
    const day = s.devicePunches.filter((p) => p.state === "matched" &&
      p.at.startsWith("2026-10-22"));
    expect(day.filter((p) => p.direction === "in")).toHaveLength(9);
    expect(day.filter((p) => p.direction === "out")).toHaveLength(8);
  });

  it("gives the agent consent states and days, none after the demo day",
    () => {
      const w = s.wfhAgent;
      const rows = Object.values(w.consents);
      expect(rows.some((c) => c.decision === "granted")).toBe(true);
      expect(Object.keys(w.days).length).toBeGreaterThanOrEqual(3);
      for (const days of Object.values(w.days)) {
        for (const date of Object.keys(days)) {
          expect(date <= "2026-10-27").toBe(true);
        }
      }
    });

  it("leaves what waits for a decision as it was", () => {
    for (const role of ["hr", "gm", "manager", "employee", "it"] as const) {
      expect(waitingCount(d, { ...s, role })).toBe(
        waitingCount(d, { ...INITIAL, role }));
    }
  });
});
