import { describe, expect, it } from "vitest";
import {
  hundredthsOf,
  importSettlements,
  readCsv,
  readTable,
  type LeaverFacts,
} from "../src/bulk";
import { fils } from "../src/money";
import { GRATUITY_PACKS } from "../src/rules/gratuity-pack";
import { calculateSettlement } from "../src/settlement";

const FACTS: Record<string, LeaverFacts> = {
  "emp-1": { joiningDate: "2019-01-01", lastBasicMonthly: fils(1000000n),
    workerClass: "expat-full-time", settled: false },
  "emp-2": { joiningDate: "2024-06-01", lastBasicMonthly: fils(800000n),
    workerClass: "uae-national", settled: false },
  "emp-3": { joiningDate: "2020-01-01", lastBasicMonthly: fils(500000n),
    workerClass: "expat-full-time", settled: true },
  "emp-4": { joiningDate: "2024-01-01", lastBasicMonthly: fils(500000n),
    workerClass: "expat-full-time", settled: false },
};
const facts = (id: string): LeaverFacts | null => FACTS[id] ?? null;
const HEAD = "employee_id,last_day,reason,unpaid_leave_days," +
  "unused_leave_days";
const run = (...rows: string[]) =>
  importSettlements([HEAD, ...rows].join("\n"), facts, GRATUITY_PACKS);

describe("reading a pasted table", () => {
  it("reads quotes, CRLF, a BOM and a tab paste", () => {
    expect(readCsv("﻿a,\"b,c\",\"d\"\"e\"\r\n1,2,3"))
      .toEqual([["a", "b,c", "d\"e"], ["1", "2", "3"]]);
    expect(readCsv("a\tb\n1\t2")).toEqual([["a", "b"], ["1", "2"]]);
  });
  it("refuses a quote left open", () => {
    expect(() => readCsv("a,\"b")).toThrow();
  });
  it("matches header words loosely and skips blank rows", () => {
    const t = readTable("Employee ID,Last-Day\nx,y\n,\n", ["employee_id",
      "last_day", "reason"]);
    expect(t.missing).toEqual(["reason"]);
    expect(t.rows).toEqual([{ line: 2, cells: { employee_id: "x",
      last_day: "y", reason: "" } }]);
  });
  it("reads days to two decimals", () => {
    expect(hundredthsOf("12.5")).toBe(1250);
    expect(hundredthsOf("3")).toBe(300);
    expect(hundredthsOf("1.234")).toBeNull();
    expect(hundredthsOf("-1")).toBeNull();
  });
});

describe("bulk final settlement", () => {
  it("works out a good row with the one-person engine, exactly", () => {
    const r = run("emp-1,2023-12-31,resignation,0,10");
    expect(r.problems).toEqual([]);
    const one = calculateSettlement({ gratuity: { joiningDate: "2019-01-01",
      lastWorkingDate: "2023-12-31", unpaidLeaveDays: 0,
      lastBasicMonthly: fils(1000000n), workerClass: "expat-full-time" },
    unusedLeaveDays: 10 }, GRATUITY_PACKS);
    expect(r.rows[0]?.result).toEqual(one.value);
    expect(r.rows[0]?.result.total).toBe(3833333n);
  });

  it("takes unpaid leave off the service, as the pack says", () => {
    const none = run("emp-1,2023-12-31,notice,0,0").rows[0]!;
    const some = run("emp-1,2023-12-31,notice,40,0").rows[0]!;
    expect(some.result.gratuity).toBeLessThan(none.result.gratuity);
    const days = some.trace.find((l) => l.id === "service.days")!;
    expect(days.inputs["unpaidLeaveDays"]).toBe("40");
    expect(days.rules.map((x) => x.key)).toContain("unpaidDaysExcluded");
  });

  it("reports every problem with its row and column", () => {
    const r = run(",2023-12-31,resignation,0,0",
      "emp-9,2023-12-31,resignation,0,0",
      "emp-1,2023-02-30,quit,1.5,x",
      "emp-3,2023-12-31,resignation,0,0",
      "emp-1,2018-12-31,resignation,0,0");
    expect(r.rows).toEqual([]);
    expect(r.problems.map((p) => [p.line, p.column, p.code])).toEqual([
      [2, "employee_id", "need-employee"],
      [3, "employee_id", "unknown-employee"],
      [4, "last_day", "bad-date"], [4, "reason", "bad-reason"],
      [4, "unpaid_leave_days", "bad-unpaid"],
      [4, "unused_leave_days", "bad-unused"],
      [5, "employee_id", "settled"],
      [6, "employee_id", "duplicate"],
      [6, "last_day", "before-joining"]]);
  });

  it("refuses unpaid days longer than the service", () => {
    const r = run("emp-4,2024-01-10,probation,30,0");
    expect(r.problems).toEqual([{ line: 2, column: "unpaid_leave_days",
      code: "unpaid-over-service", value: "30" }]);
  });

  it("says when no rule pack covers the last day", () => {
    const r = run("emp-1,2019-01-10,probation,0,0");
    expect(r.problems).toEqual([{ line: 2, column: null,
      code: "engine", value: "NO_PACK_FOR_DATE" }]);
  });

  it("keeps a UAE national's outcome, with no Labour Law gratuity", () => {
    const r = run("emp-2,2026-10-31,resignation,0,2.5");
    expect(r.rows[0]?.result.outcome).toBe("not-applicable");
    expect(r.rows[0]?.result.gratuity).toBe(0n);
    expect(r.rows[0]?.result.leavePay).toBeGreaterThan(0n);
  });

  it("says what is wrong with the file as a whole", () => {
    const head = importSettlements("employee_id,last_day\n", facts,
      GRATUITY_PACKS);
    expect(head.problems.map((p) => p.value)).toEqual(["reason",
      "unpaid_leave_days", "unused_leave_days"]);
    expect(run().problems[0]?.code).toBe("no-rows");
    expect(importSettlements("a,\"b", facts, GRATUITY_PACKS).problems[0]
      ?.code).toBe("bad-file");
  });
});
