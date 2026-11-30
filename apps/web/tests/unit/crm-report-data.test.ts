import { crmTemplateById, type CrmOpportunity } from "@payroll/contract";
import { describe, expect, it } from "vitest";
import type { CrmLead } from "@payroll/contract";
import type { World } from "../../src/crm/model";
import {
  activityReport,
  buildReport,
  forecastReport,
  nextMonths,
  pipelineReport,
  rateExplanation,
  renewalBucket,
  renewalsReport,
  REPORT_IDS,
  staleOpps,
  weightedExplanation,
  weightedRows,
  winRateReport,
  type Lx,
} from "../../src/crm/reportData";
import { sayIn } from "../../src/crm/words";
import { contractProblems } from "../../src/components/explain/types";

const tpl = crmTemplateById("generic")!;
const TODAY = "2026-11-30";
const lx: Lx = {
  say: sayIn("en"), label: (x) => x.en, who: (id) => `P-${id}`,
  day: (d) => d ?? "", month: (m) => m,
  pct: (bp) => `${(bp / 100).toFixed(1)}%`,
};

const opp = (id: string, p: Partial<CrmOpportunity>): CrmOpportunity => ({
  id, name: `Deal ${id}`, companyId: null, contactId: null, leadId: null,
  offerType: "product", stage: "lead", value: 0, closeBy: "2026-12-15",
  owner: "u1", on: "2026-11-01", values: {}, note: "", lostReason: "",
  closedOn: null, termMonths: null, renewsOppId: null, ...p });

const EMPTY: World = { companies: [], contacts: [], leads: [], opps: [],
  activities: [], quotes: [], renewals: [], attachments: [], events: [] };

const act = (id: string, owner: string, kind: "call" | "meeting" | "task" |
  "note", due: string | null, doneOn: string | null, recordId = "none") =>
  ({ id, type: kind, kind, subject: id, note: "", recordKind:
    "opportunity" as const, recordId, owner, due, doneOn,
  doneBy: doneOn === null ? null : owner, by: owner, on: "2026-11-02",
  origin: "hand" as const });

const lead = (id: string, state: CrmLead["state"], source: string):
  CrmLead => ({ id,
  name: id, contactName: "", email: "", phone: "", source,
  offerType: "product", state, owner: "u1", on: "2026-11-01", values: {},
  note: "", reason: "", companyId: null, contactId: null, oppId: null });

const W = {
  ...EMPTY,
  opps: [
    opp("o1", { stage: "lead", value: 10_000_000, on: "2026-09-01" }),
    opp("o2", { stage: "proposal", value: 25_000_000, closeBy: "2027-01-20",
      on: "2026-11-01" }),
    opp("o3", { stage: "negotiation", value: 3_333_333, owner: "u2",
      closeBy: "2027-06-30", on: "2026-10-01" }),
    opp("o4", { stage: "won", value: 50_000_000, on: "2026-10-10",
      closedOn: "2026-11-10" }),
    opp("o5", { stage: "won", value: 10_000_000, owner: "u2",
      on: "2026-09-30", closedOn: "2026-10-05" }),
    opp("o6", { stage: "lost", value: 1_000_000, lostReason: "price",
      closedOn: "2026-11-20" }),
    opp("o7", { stage: "lost", value: 1_000_000, owner: "u2",
      lostReason: "competitor", closedOn: "2026-08-01" }),
  ],
  events: [{ id: "e1", recordKind: "opportunity" as const,
    recordId: "o2", on: "2026-11-20", by: "u1", kind: "note", text: "x" }],
  activities: [
    act("a1", "u1", "call", "2026-11-25", null),
    act("a2", "u1", "meeting", null, "2026-11-20"),
    act("a3", "u2", "task", "2026-12-05", null),
    act("a4", "u2", "note", null, "2026-11-21"),
  ],
  leads: [lead("l1", "new", "web"), lead("l2", "qualified", "web"),
    lead("l3", "new", "referral")],
  renewals: [
    { id: "r1", oppId: "o4", dueOn: "2026-11-20", remindOn: "2026-10-21",
      state: "open" as const, owner: "u1", on: "2026-11-10",
      renewalOppId: null },
    { id: "r2", oppId: "o5", dueOn: "2026-12-15", remindOn: "2026-11-15",
      state: "open" as const, owner: "u2", on: "2026-11-10",
      renewalOppId: null },
    { id: "r3", oppId: "o4", dueOn: "2027-02-10", remindOn: "2027-01-11",
      state: "open" as const, owner: "u1", on: "2026-11-10",
      renewalOppId: null },
    { id: "r4", oppId: "o5", dueOn: "2026-12-01", remindOn: "2026-11-01",
      state: "renewed" as const, owner: "u2", on: "2026-11-10",
      renewalOppId: null },
    { id: "r5", oppId: "o5", dueOn: "2027-03-15", remindOn: "2027-02-13",
      state: "open" as const, owner: "u2", on: "2026-11-10",
      renewalOppId: null },
  ],
} satisfies World;

const fil = (c: unknown): bigint => (c as { fils: bigint }).fils;

describe("pipeline report", () => {
  const d = pipelineReport(W, tpl, TODAY, lx);
  it("has one row per open stage, with a hand-checked total", () => {
    expect(d.rows.map((r) => r[0])).toEqual(["Lead", "Qualified",
      "Proposal", "Negotiation"]);
    expect(d.rows.map((r) => r[1])).toEqual([1, 0, 1, 1]);
    expect(d.rows[2]?.[3]).toBe("50%");
    expect(fil(d.rows[2]?.[4])).toBe(12_500_000n);
    expect(d.total?.[1]).toBe(3);
    expect(fil(d.total?.[2])).toBe(38_333_333n);
    expect(fil(d.total?.[4])).toBe(15_833_333n);
    expect(fil(d.figure?.value)).toBe(38_333_333n);
  });
  it("lists stale open opportunities, quietest first", () => {
    const stale = staleOpps(W, tpl, TODAY);
    expect(stale.map((x) => [x.opp.id, x.quiet])).toEqual([["o1", 90],
      ["o3", 60]]);
    expect(d.sections[0]?.rows.map((r) => r[0])).toEqual(["Deal o1",
      "Deal o3"]);
    expect(d.sections[0]?.hrefs?.[0]).toBe("#/crm/opportunities/o1");
  });
  it("counts an event or an activity as activity", () => {
    const w2: World = { ...W, activities: [...W.activities,
      act("a9", "u1", "call", null, "2026-11-28", "o1")] };
    expect(staleOpps(w2, tpl, TODAY).map((x) => x.opp.id)).toEqual(["o3"]);
  });
});

describe("forecast report", () => {
  const d = forecastReport(W, tpl, TODAY, lx);
  it("weighted total equals the sum of forecastRows", () => {
    const rows = weightedRows(W, tpl);
    const sum = rows.reduce((n, r) => n + r.weighted, 0);
    expect(sum).toBe(15_833_333);
    expect(fil(d.figure?.value)).toBe(BigInt(sum));
    // 70% of 3,333,333 rounds half up per opportunity.
    expect(rows.find((r) => r.id === "o3")?.weighted).toBe(2_333_333);
  });
  it("the explain drawer adds up to the figure", () => {
    const e = weightedExplanation(W, tpl, lx);
    expect(contractProblems(e)).toEqual([]);
    expect(e.steps.filter((s) => s.op === "add")).toHaveLength(3);
    expect(e.result.value).toEqual({ kind: "money", fils: 15_833_333n });
    expect(e.rules[0]?.status).toBe("convention");
  });
  it("buckets close-by months for the next six, then beyond", () => {
    expect(nextMonths(TODAY)).toEqual(["2026-11", "2026-12", "2027-01",
      "2027-02", "2027-03", "2027-04"]);
    const m = d.sections[0]!;
    expect(m.rows.map((r) => r[0])).toEqual(["2026-11", "2026-12",
      "2027-01", "2027-02", "2027-03", "2027-04", "Beyond 6 months"]);
    expect(m.rows.map((r) => r[1])).toEqual([0, 1, 1, 0, 0, 0, 1]);
    expect(m.total?.[1]).toBe(3);
    expect(fil(m.total?.[3])).toBe(15_833_333n);
  });
  it("shows an already-past close date on its own row", () => {
    const w2: World = { ...W, opps: [...W.opps, opp("o8", { stage: "lead",
      value: 100, closeBy: "2026-10-01" })] };
    const m = forecastReport(w2, tpl, TODAY, lx).sections[0]!;
    expect(m.rows[0]?.[0]).toBe("Already past");
  });
});

describe("win rate report", () => {
  it("is 50.0% over two won and two lost", () => {
    const d = winRateReport(W, tpl, TODAY, lx);
    expect(d.figure?.value).toBe("50.0%");
    expect(d.total).toEqual(["Total", 2, 2, 3, "50.0%"]);
    expect(d.rows).toEqual([["P-u1", 1, 1, 2, "50.0%"],
      ["P-u2", 1, 1, 1, "50.0%"]]);
    expect(d.facts[0]?.[1]).toBe(18);
    expect(d.period).toBe("All closed opportunities");
  });
  it("filters by closed date, ends included", () => {
    const d = winRateReport(W, tpl, TODAY, lx, { from: "2026-11-10" });
    expect(d.total).toEqual(["Total", 1, 1, 3, "50.0%"]);
    const e = winRateReport(W, tpl, TODAY, lx, { from: "2026-11-11",
      to: "2026-11-20" });
    expect(e.total?.slice(1, 3)).toEqual([0, 1]);
    expect(e.figure?.value).toBe("0.0%");
    const none = winRateReport(W, tpl, TODAY, lx, { from: "2027-01-01" });
    expect(none.figure?.value).toBe("No closed opportunities yet");
    expect(none.total?.[4]).toBe("");
  });
  it("breaks lost reasons down from the template", () => {
    const d = winRateReport(W, tpl, TODAY, lx);
    expect(d.sections[0]?.rows).toEqual([["Price too high", 1, "50.0%"],
      ["Chose a competitor", 1, "50.0%"]]);
    const r = winRateReport(W, tpl, TODAY, lx, { from: "2026-11-01" });
    expect(r.sections[0]?.rows).toEqual([["Price too high", 1, "100.0%"]]);
  });
  it("explains the rate as won plus lost", () => {
    const e = rateExplanation(W, tpl, lx)!;
    expect(contractProblems(e)).toEqual([]);
    expect(e.steps.map((s) => s.op)).toEqual(["add", "add", "total"]);
    expect(rateExplanation(EMPTY, tpl, lx)).toBeUndefined();
  });
});

describe("activity report", () => {
  const d = activityReport(W, tpl, TODAY, lx);
  it("counts kinds and done, open, overdue by owner", () => {
    expect(d.rows).toEqual([["P-u1", 1, 1, 0, 0, 1, 1, 1],
      ["P-u2", 0, 0, 1, 1, 1, 1, 0]]);
    expect(d.total).toEqual(["Total", 1, 1, 1, 1, 2, 2, 1]);
    expect(d.figure?.value).toBe(4);
  });
  it("shows the leads funnel by state and by source", () => {
    const [byState, bySource] = d.sections;
    expect(byState?.rows.map((r) => r[1])).toEqual([2, 0, 1, 0, 0]);
    expect(byState?.total?.[1]).toBe(3);
    const sum = (bySource?.rows ?? []).reduce((n, r) =>
      n + (r[1] as number), 0);
    expect(sum).toBe(3);
  });
});

describe("renewals report", () => {
  const d = renewalsReport(W, tpl, TODAY, lx);
  it("buckets open renewals by due date", () => {
    expect(renewalBucket("2026-11-29", TODAY)).toBe("overdue");
    expect(renewalBucket("2026-11-30", TODAY)).toBe("d30");
    expect(renewalBucket("2026-12-30", TODAY)).toBe("d30");
    expect(renewalBucket("2026-12-31", TODAY)).toBe("d60");
    expect(renewalBucket("2027-02-28", TODAY)).toBe("d90");
    expect(renewalBucket("2027-03-01", TODAY)).toBe("later");
    expect(d.rows.map((r) => r[1])).toEqual([1, 1, 0, 1, 1]);
    expect(fil(d.rows[0]?.[2])).toBe(50_000_000n);
    expect(d.total?.[1]).toBe(4);
    expect(fil(d.total?.[2])).toBe(120_000_000n);
  });
  it("lists them by due date with a status word", () => {
    const l = d.sections[0]!;
    expect(l.rows.map((r) => r[2])).toEqual(["2026-11-20", "2026-12-15",
      "2027-02-10", "2027-03-15"]);
    expect(l.rows.map((r) => r[4])).toEqual(["Overdue", "Reminder window",
      "Not due yet", "Not due yet"]);
  });
});

describe("all reports", () => {
  it("give empty rows and a null rate on an empty world", () => {
    const e = EMPTY;
    expect(winRateReport(e, tpl, TODAY, lx).rows).toEqual([]);
    expect(winRateReport(e, tpl, TODAY, lx).figure?.value)
      .toBe("No closed opportunities yet");
    expect(activityReport(e, tpl, TODAY, lx).rows).toEqual([]);
    expect(staleOpps(e, tpl, TODAY)).toEqual([]);
    expect(pipelineReport(e, tpl, TODAY, lx).total?.[1]).toBe(0);
    expect(forecastReport(e, tpl, TODAY, lx).figure?.value)
      .toEqual({ fils: 0n });
    expect(renewalsReport(e, tpl, TODAY, lx).sections[0]?.rows)
      .toEqual([]);
  });
  it("keep a stable order whatever order the records arrive in", () => {
    const flip: World = { ...W, opps: [...W.opps].reverse(),
      activities: [...W.activities].reverse(),
      renewals: [...W.renewals].reverse() };
    for (const id of REPORT_IDS) {
      const a = buildReport(id, W, tpl, TODAY, lx);
      const b = buildReport(id, flip, tpl, TODAY, lx);
      expect(b.rows).toEqual(a.rows);
      expect(b.sections).toEqual(a.sections);
    }
  });
  it("carry Arabic labels with the same shape", () => {
    const ar: Lx = { ...lx, say: sayIn("ar"), label: (x) => x.ar };
    for (const id of REPORT_IDS) {
      const a = buildReport(id, W, tpl, TODAY, lx);
      const b = buildReport(id, W, tpl, TODAY, ar);
      expect(b.rows.length).toBe(a.rows.length);
      expect(b.columns.length).toBe(a.columns.length);
      expect(b.columns.every((c) => !c.label.startsWith("rep."))).toBe(true);
    }
  });
});
