import { describe, expect, it } from "vitest";
import { askRows } from "../../src/asks/model";
import { waitingCount } from "../../src/demo/approvals";
import { buildDemoData } from "../../src/demo/data/adapter";
import { seedHistory } from "../../src/demo/history-seed";
import { INITIAL, reduce } from "../../src/demo/state";
import { forItCount, itRows } from "../../src/it/model";

const d = buildDemoData();
const s = seedHistory({ ...INITIAL }, d, reduce);

/**
 * The demo's starting history (LEDGER 24v): finished requests only, so
 * no queue and no count of things waiting moves.
 */
describe("the starting history", () => {
  it("adds finished requests, and two that wait at IT's own step", () => {
    const rows = askRows(s);
    expect(rows.length).toBeGreaterThanOrEqual(12);
    const waiting = rows.filter((r) => r.progress.state === "waiting");
    expect(waiting.map((r) => r.progress.current?.role)).toEqual(["it",
      "it"]);
    // No paper letter for the courier desk (wet ink kinds make a job).
    expect(rows.filter((r) => /salary|no-objection/i.test(r.name)))
      .toEqual([]);
    expect(rows.some((r) => r.progress.state === "declined")).toBe(true);
    expect(rows.some((r) => r.progress.state === "ready")).toBe(true);
  });

  it("fills the IT queue with delivered and declined requests", () => {
    const it = itRows(d, s);
    expect(it.length).toBeGreaterThanOrEqual(5);
    expect(it.map((r) => r.view)).toContain("delivered");
    expect(it.map((r) => r.view)).toContain("declined");
    expect(forItCount(d, s)).toBe(forItCount(d, INITIAL) + 2);
    expect(it.map((r) => r.view)).toContain("ordered");
  });

  it("leaves what waits for a decision as it was", () => {
    for (const role of ["hr", "gm", "manager", "employee", "it"] as const) {
      expect(waitingCount(d, { ...s, role })).toBe(waitingCount(d,
        { ...INITIAL, role }));
    }
  });

  it("leaves the audit trail empty", () => {
    expect(s.auditAdded).toEqual(INITIAL.auditAdded);
  });
});
