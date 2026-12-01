import { describe, expect, it } from "vitest";
import type { FeedbackEntry } from "../../src/perf/feedback/state";
import {
  valueOptions,
  valueReport,
  type ValuesRead,
} from "../../src/perf/values/selectors";
import { VALUES_INITIAL } from "../../src/perf/values/state";

const entry = (over: Partial<FeedbackEntry>): FeedbackEntry => ({
  id: 1, fromId: "emp-001", toId: "emp-010", kind: "praise",
  text: "Thanks", valueIds: [], goalId: null, visibility: "manager",
  on: "2026-06-10", requestId: null, ...over,
});

const MANAGER: Record<string, string | null> = {
  "emp-010": "mgr-1", "emp-011": "mgr-1", "emp-020": "mgr-2",
  "emp-030": null,
};
const managerOf = (id: string): string | null => MANAGER[id] ?? null;

const state = (perfFeedback: FeedbackEntry[]): ValuesRead => ({
  perfValues: VALUES_INITIAL.perfValues, perfFeedback,
});

describe("valueReport privacy", () => {
  it("never counts a private entry, for HR or a manager", () => {
    const rows = valueReport(state([
      entry({ id: 1, visibility: "private", valueIds: ["val-1"] }),
      entry({ id: 2, visibility: "manager", valueIds: ["val-1"] }),
    ]), "2026-06-01", "2026-06-30", managerOf);
    expect(rows.find((r) => r.valueId === "val-1")?.count).toBe(1);
  });
});

describe("valueOptions", () => {
  it("lists every value with its id and name", () => {
    const opts = valueOptions(state([]));
    expect(opts).toHaveLength(4);
    expect(opts[0]).toEqual({ id: "val-1",
      name: VALUES_INITIAL.perfValues[0]?.name });
  });
});

describe("valueReport", () => {
  it("counts entries in the period, both ends included", () => {
    const rows = valueReport(state([
      entry({ id: "a", on: "2026-01-01", valueIds: ["val-1"] }),
      entry({ id: "b", on: "2026-06-30", valueIds: ["val-1"] }),
      entry({ id: "c", on: "2026-07-01", valueIds: ["val-1"] }),
      entry({ id: "d", on: "2025-12-31", valueIds: ["val-1"] }),
    ]), "2026-01-01", "2026-06-30", managerOf);
    expect(rows.find((r) => r.valueId === "val-1")?.count).toBe(2);
  });

  it("shows every defined value, with zero where nothing names it", () => {
    const rows = valueReport(state([]), "2026-01-01", "2026-12-31",
      managerOf);
    expect(rows.map((r) => r.valueId)).toEqual(["val-1", "val-2", "val-3",
      "val-4"]);
    expect(rows.every((r) => r.count === 0 && r.byTeam.length === 0))
      .toBe(true);
  });

  it("counts an entry once per value it names, even if repeated", () => {
    const rows = valueReport(state([entry({ valueIds: ["val-2", "val-2",
      "val-3"] })]), "2026-01-01", "2026-12-31", managerOf);
    expect(rows.find((r) => r.valueId === "val-2")?.count).toBe(1);
    expect(rows.find((r) => r.valueId === "val-3")?.count).toBe(1);
  });

  it("groups by the recipient's line manager, largest first", () => {
    const rows = valueReport(state([
      entry({ id: "a", toId: "emp-020", valueIds: ["val-1"] }),
      entry({ id: "b", toId: "emp-010", valueIds: ["val-1"] }),
      entry({ id: "c", toId: "emp-011", valueIds: ["val-1"] }),
    ]), "2026-01-01", "2026-12-31", managerOf);
    const r = rows.find((x) => x.valueId === "val-1");
    expect(r?.count).toBe(3);
    expect(r?.byTeam).toEqual([{ managerId: "mgr-1", count: 2 },
      { managerId: "mgr-2", count: 1 }]);
  });

  it("counts an entry with no line manager in the total only", () => {
    const rows = valueReport(state([entry({ toId: "emp-030",
      valueIds: ["val-4"] })]), "2026-01-01", "2026-12-31", managerOf);
    const r = rows.find((x) => x.valueId === "val-4");
    expect(r?.count).toBe(1);
    expect(r?.byTeam).toEqual([]);
  });

  it("shows a removed value as its id with its own counts", () => {
    const rows = valueReport(state([entry({ valueIds: ["val-9"] })]),
      "2026-01-01", "2026-12-31", managerOf);
    expect(rows.map((r) => r.valueId)).toEqual(["val-1", "val-2", "val-3",
      "val-4", "val-9"]);
    expect(rows.find((r) => r.valueId === "val-9")?.count).toBe(1);
  });

  it("limits the entries to a team when asked", () => {
    const rows = valueReport(state([
      entry({ id: "a", toId: "emp-020", valueIds: ["val-1"] }),
      entry({ id: "b", toId: "emp-010", valueIds: ["val-1"] }),
    ]), "2026-01-01", "2026-12-31", managerOf,
    (id) => managerOf(id) === "mgr-1");
    const r = rows.find((x) => x.valueId === "val-1");
    expect(r?.count).toBe(1);
    expect(r?.byTeam).toEqual([{ managerId: "mgr-1", count: 1 }]);
  });

  it("reads no feedback when the feedback slice is absent", () => {
    const rows = valueReport({ perfValues: VALUES_INITIAL.perfValues },
      "2026-01-01", "2026-12-31", managerOf);
    expect(rows.every((r) => r.count === 0)).toBe(true);
  });
});
