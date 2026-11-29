import { describe, expect, it } from "vitest";
import { fils, formatAed } from "@payroll/engine";
import {
  allocate,
  autoSchedule,
  branchPay,
  BRANCHES,
  buildDemoCompany,
  buildShiftRoster,
  budgetOf,
  checkPerson,
  checkPlacement,
  COVERAGE_RULES,
  coverageGrid,
  datesOf,
  DEFAULT_SETTINGS,
  employeeMap,
  extraPay,
  fileRows,
  gapsOf,
  holidayName,
  isWorkingDay,
  monthChange,
  patternDef,
  ROSTER_FROM,
  ROSTER_WEEKS,
  SEED_ASSIGNMENTS,
  SEED_AWAY,
  SEED_CLAIMS,
  SEED_LOANS,
  SEED_OPEN,
  SEED_SWAPS,
  shiftDef,
  shiftPeople,
  shiftSlot,
  suggest,
  tieOut,
  timeParamsOn,
  type BuildInput,
  type Ctx,
  type ShiftCell,
} from "../src/index";

const c = buildDemoCompany();
const people = shiftPeople(c);
const emps = employeeMap(c);
const away = new Set(SEED_AWAY.map((a) => `${a.employeeId}|${a.date}`));
const leave = c.leaveRequests.filter((r) => r.status !== "rejected")
  .map((r) => ({ employeeId: r.employeeId, from: r.startDate,
    to: r.endDate, pending: r.status === "pending" }));

const input = (over: Partial<BuildInput> = {}): BuildInput => ({ people,
  assignments: SEED_ASSIGNMENTS, from: ROSTER_FROM, weeks: ROSTER_WEEKS,
  ramadan: null, leave, holidayOn: holidayName, isWorkDay: isWorkingDay,
  edits: {}, unavailable: away, ...over });

const rows = buildShiftRoster(input());
const dates = datesOf(ROSTER_FROM, ROSTER_WEEKS);
const ctx: Ctx = { people, employees: emps, rows,
  rules: COVERAGE_RULES, settings: DEFAULT_SETTINGS(ROSTER_FROM),
  unavailable: away, holidayOn: holidayName, isWorkDay: isWorkingDay };

const cellsOf = (id: string): ShiftCell[] =>
  rows.find((r) => r.employeeId === id)!.cells;
const at = (id: string, date: string): ShiftCell =>
  cellsOf(id).find((x) => x.date === date)!;

describe("pattern generation", () => {
  it("fixed-day-is-monday-to-friday", () => {
    const wk = patternDef("P-FIXED").weeks[0]!;
    expect(wk.slice(0, 5)).toEqual(Array(5).fill("S-DAY"));
    expect(wk.slice(5)).toEqual([null, null]);
    expect(at("emp-003", "2026-11-02").shiftId).toBe("S-DAY");
    expect(at("emp-003", "2026-11-07").kind).toBe("rest");
  });

  it("a-group-staggers-so-people-cover-each-other", () => {
    // Khalidiya tellers: Ayesha (emp-007) first, Saeed (emp-008) a week on.
    expect(at("emp-007", "2026-11-02").shiftId).toBe("S-EARLY");
    expect(at("emp-008", "2026-11-02").shiftId).toBe("S-DAY");
    expect(at("emp-007", "2026-11-09").shiftId).toBe("S-DAY");
    expect(at("emp-007", "2026-11-16").shiftId).toBe("S-LATE");
    expect(at("emp-007", "2026-11-23").shiftId).toBe("S-EARLY");
  });

  it("a-person-own-pattern-beats-the-group", () => {
    expect(at("emp-030", "2026-11-06").shiftId).toBe("S-NIGHT");
    expect(at("emp-031", "2026-11-06").shiftId).toBe("S-DAY");
    expect(at("emp-031", "2026-11-13").shiftId).toBe("S-NIGHT");
  });

  it("leave-holiday-and-availability-block-the-pattern", () => {
    expect(at("emp-006", "2026-12-22").kind).toBe("leave");
    expect(at("emp-006", "2026-12-22").pending).toBe(true);
    expect(at("emp-003", "2026-12-02").kind).toBe("holiday");
    expect(at("emp-003", "2026-11-16").kind).toBe("away");
  });

  it("a-hand-edit-wins-and-keeps-the-leave-flag", () => {
    const e = buildShiftRoster(input({ edits: { "emp-006|2026-12-22": {
      shiftId: "S-DAY", src: "edit" } } }));
    const cell = e.find((r) => r.employeeId === "emp-006")!.cells
      .find((x) => x.date === "2026-12-22")!;
    expect(cell.kind).toBe("shift");
    expect(cell.onLeave).toBe(true);
  });

  it("ramadan-ends-the-shift-by-the-pack-reduction", () => {
    const cut = timeParamsOn("2026-11-02").ramadanReductionMinutes.v;
    expect(cut).toBe(120);
    const day = shiftDef("S-DAY");
    expect(shiftSlot(day, true, "2026-11-02").end).toBe(day.slot.end - cut);
    const r = buildShiftRoster(input({ ramadan: { from: "2026-11-09",
      to: "2026-11-13" } }));
    const cell = r.find((x) => x.employeeId === "emp-003")!.cells
      .find((x) => x.date === "2026-11-10")!;
    expect(cell.ramadan).toBe(true);
    expect(checkPerson(people.find((p) => p.id === "emp-003")!,
      r.find((x) => x.employeeId === "emp-003")!.cells, away,
      DEFAULT_SETTINGS(ROSTER_FROM)).some((w) =>
      w.code === "SHIFT_OVER_NORMAL_HOURS")).toBe(false);
  });
});

describe("coverage and gaps", () => {
  const grid = coverageGrid(COVERAGE_RULES, rows, dates, holidayName);

  it("counts-heads-per-role-per-hour", () => {
    const peak = grid.filter((x) => x.ruleId === "kha-teller-660" &&
      x.date === "2026-11-03");
    expect(peak.length).toBe(4);
    expect(peak.every((x) => x.have === 2 && x.status === "ok")).toBe(true);
  });

  it("finds-a-gap-where-a-person-said-they-cannot-work", () => {
    const gaps = gapsOf(grid, COVERAGE_RULES);
    const g = gaps.find((x) => x.id === "gap:kha-teller-660:2026-11-12:660");
    expect(g).toBeDefined();
    expect(g!.have).toBe(1);
    expect(g!.min).toBe(2);
    expect(g!.hours).toBe(4);
  });

  it("finds-over-cover-when-more-than-the-most-are-on", () => {
    const over = gapsOf(grid, COVERAGE_RULES, "over");
    expect(over.some((x) => x.ruleId === "kha-teller-480" &&
      x.date === "2026-11-02")).toBe(true);
  });

  it("no-rule-applies-on-a-holiday-or-a-weekend", () => {
    expect(grid.some((x) => x.date === "2026-12-02")).toBe(false);
    expect(grid.some((x) => x.date === "2026-11-07")).toBe(false);
  });

  it("pending-leave-shows-a-gap-the-roster-can-fix", () => {
    const gaps = gapsOf(grid, COVERAGE_RULES);
    expect(gaps.filter((x) => x.ruleId === "aln-service-480").length)
      .toBe(5);
  });
});

describe("rule checks in plain words with their source", () => {
  const p = people.find((x) => x.id === "emp-009")!;
  const mk = (kinds: (string | null)[]): ShiftCell[] =>
    kinds.map((id, i) => ({ date: `2026-11-0${i + 2}`, kind: id === null
      ? "off" : "shift", shiftId: id, branchId: "aln", asRole: "teller",
    ramadan: false, pending: false, onLeave: false, holiday: null,
    src: "pattern" }));
  const s = DEFAULT_SETTINGS(ROSTER_FROM);

  it("rest-between-shifts-is-a-company-setting-not-law", () => {
    const w = checkPerson(p, mk(["S-LATE", "S-EARLY"]), new Set(), s);
    const r = w.find((x) => x.code === "REST_BETWEEN_SHIFTS")!;
    expect(r.basis).toBe("company setting");
    expect(r.rule).toBeNull();
    expect(r.hard).toBe(true);
    expect(r.text).toContain("not a legal figure");
  });

  it("the-weekly-cap-below-the-pack-is-flagged-as-company-cap", () => {
    const week = ["S-DAY", "S-DAY", "S-DAY", "S-DAY", "S-DAY", null, null];
    const w = checkPerson(p, mk(week), new Set(),
      { ...s, weeklyCapMinutes: 2000 });
    expect(w.some((x) => x.code === "WEEK_OVER_COMPANY_CAP")).toBe(true);
  });

  it("a-law-flag-names-the-rule-and-where-it-was-read", () => {
    const w = checkPerson(p, mk(["S-DAY-X2"]), new Set(), s);
    const f = w.find((x) => x.code === "SHIFT_OVER_NORMAL_HOURS")!;
    expect(f.basis).toBe("rule pack");
    expect(f.rule!.id).toBe("ae-time.timeMaxNormalMinutesPerDay");
    expect(f.rule!.note).toContain("Article 17");
    expect(f.rule!.status).toBe("official");
  });

  it("no-text-claims-compliance-or-approval", () => {
    const edited = buildShiftRoster(input({ edits: {
      "emp-008|2026-11-03": { shiftId: "S-DAY-X2", src: "edit" },
      "emp-007|2026-11-14": { shiftId: "S-SAT", src: "edit" } } }));
    const all = edited.flatMap((r) => checkPerson(people.find((x) =>
      x.id === r.employeeId)!, r.cells, away, s));
    expect(all.length).toBeGreaterThan(0);
    for (const w of all) {
      expect(w.text).not.toMatch(/compliant|approved|legal\b.*ok/i);
    }
  });

  it("availability-conflicts-are-noted-as-the-persons-own-entry", () => {
    const cells = mk(["S-DAY"]);
    const w = checkPerson(p, cells, new Set(["emp-009|2026-11-02"]), s);
    expect(w.find((x) => x.code === "AVAILABILITY")!.basis)
      .toBe("person's own entry");
  });
});

describe("overtime and premiums come from the engine", () => {
  const e = emps.get("emp-008")!;
  const day = (date: string, shiftId: string): ShiftCell => ({ date,
    kind: "shift", shiftId, branchId: "kha", asRole: "teller",
    ramadan: false, pending: false, onLeave: false, holiday: null,
    src: "pattern" });

  it("a-normal-day-costs-nothing-extra", () => {
    const x = extraPay(e, [day("2026-11-03", "S-DAY")]);
    expect(x.amount).toBe(0n);
    expect(x.overtimeMinutes).toBe(0);
  });

  it("two-extra-hours-are-overtime-priced-by-the-payslip", () => {
    const x = extraPay(e, [day("2026-11-03", "S-DAY-X2")]);
    expect(x.overtimeMinutes).toBe(120);
    expect(x.amount > 0n).toBe(true);
    expect(x.money.some((l) => l.id.startsWith("earn.overtime"))).toBe(true);
    expect(x.days[0]!.trace.length).toBeGreaterThan(0);
  });

  it("a-saturday-shift-is-rest-day-pay", () => {
    const x = extraPay(e, [day("2026-11-14", "S-SAT")]);
    expect(x.restDays).toBe(1);
    expect(x.amount > 0n).toBe(true);
    expect(x.money.some((l) => l.id.startsWith("earn.rest-day"))).toBe(true);
  });

  it("a-change-that-causes-overtime-shows-its-cost-before-it-is-put-on",
    () => {
      const pl = checkPlacement(ctx, "emp-008", "2026-11-03", {
        shiftId: "S-DAY-X2", src: "edit" });
      expect(pl.cost > 0n).toBe(true);
      expect(pl.extra.overtimeMinutes).toBe(120);
      // Nothing was saved: the roster is as it was.
      expect(at("emp-008", "2026-11-03").shiftId).toBe("S-DAY");
    });
});

describe("suggestions and the automatic schedule", () => {
  const gap = gapsOf(coverageGrid(COVERAGE_RULES, rows, dates, holidayName),
    COVERAGE_RULES).find((x) => x.id ===
    "gap:kha-teller-660:2026-11-12:660")!;

  it("suggestions-close-the-gap-and-skip-people-who-cannot-work", () => {
    const r = suggest(ctx, gap, 8);
    expect(r.options.length).toBeGreaterThan(0);
    expect(r.options[0]!.remaining).toBe(0);
    expect(r.options.every((o) => o.employeeId !== "emp-008")).toBe(true);
    expect(r.ruledOut.some((x) => x.employeeId === "emp-008"))
      .toBe(true);
  });

  it("the-best-suggestion-leaves-no-new-gap-first", () => {
    const r = suggest(ctx, gap, 8);
    const top = r.options[0]!;
    expect(top.netChange).toBeLessThanOrEqual(0);
  });

  it("the-automatic-plan-takes-no-overtime-and-no-rest-day-pay", () => {
    for (const b of BRANCHES) {
      const plan = autoSchedule(ctx, dates, b.id);
      expect(plan.cost).toBe(0n);
      for (const st of plan.steps) {
        expect(st.pick.cost).toBe(0n);
        expect(st.pick.mode).not.toBe("stay-longer");
        expect(st.pick.mode).not.toBe("rest-day");
      }
    }
    expect(autoSchedule(ctx, dates, "hq").steps.length).toBeGreaterThan(0);
  });

  it("it-never-uses-someone-who-said-they-cannot-work", () => {
    const plan = autoSchedule(ctx, dates, "hq");
    for (const k of Object.keys(plan.edits)) expect(away.has(k)).toBe(false);
  });
});

describe("seeds", () => {
  it("every-claim-points-at-an-open-shift-and-ids-are-unique", () => {
    const opens = new Set(SEED_OPEN.map((o) => o.id));
    expect(SEED_CLAIMS.every((x) => opens.has(x.openId))).toBe(true);
    const ids = [...SEED_OPEN, ...SEED_CLAIMS, ...SEED_SWAPS,
      ...SEED_LOANS, ...SEED_ASSIGNMENTS].map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every-branch-manager-is-a-real-person", () => {
    for (const b of BRANCHES) {
      expect(c.employees.some((e) => e.id === b.managerId)).toBe(true);
    }
  });
});

describe("branch views tie to the company pay run", () => {
  const t = c.payRun.totals;

  it("the-company-headline-numbers-are-unchanged", () => {
    expect(formatAed(t.net)).toBe("AED 933,730.94");
    expect(formatAed(t.gross)).toBe("AED 938,680.94");
    expect(formatAed(c.sif.total)).toBe("AED 908,430.94");
    expect(formatAed(t.heldNet)).toBe("AED 25,300.00");
  });

  it("branch-rows-add-up-to-gross-net-file-and-held", () => {
    const rowsB = branchPay(c);
    const sum = (f: (r: (typeof rowsB)[number]) => bigint): bigint =>
      rowsB.reduce((n, r) => n + f(r), 0n);
    expect(sum((r) => r.gross)).toBe(t.gross);
    expect(sum((r) => r.net)).toBe(t.net);
    expect(sum((r) => r.file)).toBe(c.sif.total);
    expect(sum((r) => r.held)).toBe(t.heldNet);
    expect(sum((r) => BigInt(r.headcount))).toBe(BigInt(t.payslips));
    expect(sum((r) => r.deductions)).toBe(t.deductions);
  });

  it("every-tie-out-line-adds-up", () => {
    const lines = tieOut(c);
    expect(lines.length).toBeGreaterThanOrEqual(6);
    expect(lines.every((l) => l.ok)).toBe(true);
  });

  it("the-file-rows-add-up-to-the-one-file", () => {
    const f = fileRows(c);
    const inFile = f.filter((r) => r.inFile).reduce((n, r) => n + r.net, 0n);
    expect(inFile).toBe(c.sif.total);
    expect(f.filter((r) => !r.inFile).every((r) => r.reason !== null))
      .toBe(true);
  });

  it("october-against-september-by-branch-adds-up-to-the-company", () => {
    const m = monthChange(c);
    const change = m.reduce((n, x) => n + x.change, 0n);
    expect(formatAed(fils(change))).toBe("−AED 19,669.06".replace(
      "−", "-"));
  });

  it("loans-move-cost-between-branches-by-days-and-keep-the-total", () => {
    const a = allocate(c, SEED_LOANS);
    expect(a.reduce((n, x) => n + x.cost, 0n)).toBe(t.gross);
    const aln = a.find((x) => x.branchId === "aln")!;
    expect(aln.loanedIn > 0n).toBe(true);
    expect(a.find((x) => x.branchId === "hq")!.loanedOut).toBe(aln.loanedIn);
    expect(allocate(c, []).every((x) => x.loanedIn === 0n)).toBe(true);
  });

  it("a-sample-budget-is-a-round-figure-above-the-run", () => {
    const g = branchPay(c)[1]!.gross;
    const b = budgetOf(g);
    expect(b >= g).toBe(true);
    expect(b % 500000n).toBe(0n);
  });
});
