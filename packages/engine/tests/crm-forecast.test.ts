import { describe, expect, it } from "vitest";
import {
  activityStats,
  cycleDays,
  forecast,
  forecastRows,
  leadsFunnel,
  percentBp,
  stageGate,
  winRate,
} from "../src/crm";

const stages = [
  { id: "new", probability: 10, kind: "open" as const },
  { id: "prop", probability: 50, kind: "open" as const },
  { id: "won", probability: 100, kind: "won" as const },
  { id: "lost", probability: 0, kind: "lost" as const },
];

describe("forecast", () => {
  const opps = [
    { id: "a", stage: "new", value: 1005 }, // 100.5 -> 101
    { id: "b", stage: "new", value: 1005 }, // 101
    { id: "c", stage: "prop", value: 3001 }, // 1500.5 -> 1501
    { id: "d", stage: "won", value: 9000 },
    { id: "e", stage: "lost", value: 7000 },
    { id: "f", stage: "mystery", value: 500 },
  ];
  it("rounds per opportunity and excludes won and lost", () => {
    const f = forecast(opps, stages);
    expect(f.weighted).toBe(101 + 101 + 1501);
    expect(f.openCount).toBe(4);
    expect(f.openValue).toBe(1005 + 1005 + 3001 + 500);
    expect(f.wonCount).toBe(1);
    expect(f.wonValue).toBe(9000);
    expect(f.lostCount).toBe(1);
    const n = f.byStage.find((s) => s.stage === "new");
    expect(n).toEqual({
      stage: "new",
      count: 2,
      value: 2010,
      probability: 10,
      weighted: 202,
    });
  });
  it("handles an unknown stage as open at 0 percent", () => {
    const f = forecast(opps, stages);
    expect(f.byStage.at(-1)).toEqual({
      stage: "mystery",
      count: 1,
      value: 500,
      probability: 0,
      weighted: 0,
    });
  });
  it("forecastRows sum to the weighted total", () => {
    const rows = forecastRows(opps, stages);
    const open = rows.filter((r) =>
      ["new", "prop", "mystery"].includes(r.stage),
    );
    expect(open.reduce((a, r) => a + r.weighted, 0)).toBe(
      forecast(opps, stages).weighted,
    );
    expect(rows.find((r) => r.id === "d")?.weighted).toBe(0);
    expect(rows.find((r) => r.id === "a")?.probability).toBe(10);
  });
  it("is empty-safe", () => {
    const f = forecast([], stages);
    expect(f.weighted).toBe(0);
    expect(f.byStage).toHaveLength(4);
  });
});

describe("winRate and cycleDays", () => {
  const opps = [
    { stage: "won", closedOn: "2026-10-05" },
    { stage: "won", closedOn: "2026-11-05" },
    { stage: "lost", closedOn: "2026-11-10" },
    { stage: "new", closedOn: null },
  ];
  it("handles empty", () => {
    expect(winRate([], stages)).toEqual({
      won: 0,
      lost: 0,
      open: 0,
      closed: 0,
      rateBp: null,
    });
  });
  it("rounds basis points half up", () => {
    // 2 of 3 = 6666.67 -> 6667
    expect(winRate(opps, stages)).toEqual({
      won: 2,
      lost: 1,
      open: 1,
      closed: 3,
      rateBp: 6667,
    });
  });
  it("filters by closedOn inclusive", () => {
    const w = winRate(opps, stages, "2026-11-05", "2026-11-10");
    expect(w).toMatchObject({ won: 1, lost: 1, closed: 2, rateBp: 5000 });
    expect(winRate(opps, stages, "2026-12-01").rateBp).toBeNull();
  });
  it("cycleDays is the rounded mean over won", () => {
    const o = [
      { on: "2026-10-01", closedOn: "2026-10-05", stage: "won" }, // 4
      { on: "2026-10-01", closedOn: "2026-10-08", stage: "won" }, // 7
      { on: "2026-10-01", closedOn: "2026-10-20", stage: "lost" },
      { on: "2026-10-01", closedOn: null, stage: "new" },
    ];
    expect(cycleDays(o, stages)).toBe(6); // 5.5 -> 6
    expect(cycleDays([], stages)).toBeNull();
  });
});

describe("stageGate", () => {
  const t = {
    stages: [
      { id: "open", requiredAttachments: [], requiredFields: [] },
      {
        id: "won",
        requiredAttachments: ["contract", "id"],
        requiredFields: ["term", "iban"],
      },
    ],
  };
  it("passes when nothing is required", () => {
    expect(
      stageGate(t, "open", { attachmentKinds: [], values: {} }),
    ).toEqual({ ok: true });
  });
  it("lists what is missing", () => {
    expect(
      stageGate(t, "won", {
        attachmentKinds: ["id"],
        values: { term: 12, iban: "" },
      }),
    ).toEqual({
      ok: false,
      missingAttachments: ["contract"],
      missingFields: ["iban"],
      unknownStage: false,
    });
  });
  it("accepts a complete record and flags unknown stages", () => {
    expect(
      stageGate(t, "won", {
        attachmentKinds: ["id", "contract"],
        values: { term: 0, iban: "x" },
      }),
    ).toEqual({ ok: true });
    expect(
      stageGate(t, "zzz", { attachmentKinds: [], values: {} }),
    ).toMatchObject({ ok: false, unknownStage: true });
  });
});

describe("activityStats, leadsFunnel, percentBp", () => {
  it("counts activities", () => {
    const s = activityStats(
      [
        { owner: "a", kind: "call", due: "2026-11-29", doneOn: null },
        { owner: "a", kind: "call", due: "2026-11-30", doneOn: null },
        { owner: "b", kind: "task", due: "2026-12-01", doneOn: null },
        { owner: "b", kind: "task", due: "2026-11-01", doneOn: "2026-11-02" },
        { owner: "b", kind: "note", due: null, doneOn: null },
      ],
      "2026-11-30",
    );
    expect(s).toEqual({
      open: 4,
      done: 1,
      overdue: 1,
      dueToday: 1,
      byKind: { call: 2, task: 2, note: 1 },
    });
  });
  it("builds the leads funnel", () => {
    expect(
      leadsFunnel([
        { state: "new", source: "web" },
        { state: "new", source: "referral" },
        { state: "qualified", source: "web" },
      ]),
    ).toEqual({
      total: 3,
      byState: { new: 2, qualified: 1 },
      bySource: { web: 2, referral: 1 },
    });
  });
  it("percentBp rounds half up", () => {
    expect(percentBp(1, 3)).toBe(3333);
    expect(percentBp(1, 8)).toBe(1250);
    expect(percentBp(1, 16)).toBe(625);
    expect(percentBp(1, 32)).toBe(313); // 312.5
    expect(percentBp(0, 0)).toBeNull();
  });
});
