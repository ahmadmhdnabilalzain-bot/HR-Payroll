import { describe, expect, it } from "vitest";
import {
  LABOUR_NOT_COMPUTED,
  LABOUR_RULES_PACKS,
  LABOUR_SOURCES,
  cancellationDue,
  checkProbationOnce,
  emiratisationConfirmed,
  emiratisationContribution,
  employeeFileKeepUntil,
  gccGratuityNote,
  hireReminders,
  iloeNotes,
  iloePremium,
  iloeSubscribeBy,
  noticeStartWithLeave,
  partTimeAnnualLeave,
  partTimeGratuity,
  recruitmentFeeChargeFlag,
  retentionDue,
  wpsAnnexSteps,
  wpsPaidTest,
} from "../src/labour-rules";
import { calculateNotice } from "../src/employment/notice";
import { EMPLOYMENT_PACKS } from "../src/rules/employment-pack";
import { fils } from "../src/money";

const PACK = LABOUR_RULES_PACKS[0]!;
const STATUSES = ["official", "secondary", "convention", "hypothetical",
  "unsourced"];

function codeOf(fn: () => unknown): string {
  try {
    fn();
  } catch (e) {
    return (e as { code: string }).code;
  }
  return "NONE";
}

describe("ae-labour-rules pack values", () => {
  it("has id ae-labour-rules and is frozen", () => {
    expect(PACK.id).toBe("ae-labour-rules");
    expect(Object.isFrozen(LABOUR_RULES_PACKS)).toBe(true);
    expect(Object.isFrozen(PACK.params.hirePermitApplyWithinDays)).toBe(
      true);
  });
  it("every value has an allowed status and a source or a reason", () => {
    for (const [key, p] of Object.entries(PACK.params)) {
      expect(STATUSES, key).toContain(p.status);
      if (p.status === "unsourced") {
        expect(p.value, key).toBeNull();
        expect(p.source, key).toBeNull();
        expect(LABOUR_NOT_COMPUTED[key], key).toBeTruthy();
      } else {
        expect(p.source?.note, key).toBeTruthy();
      }
      if (p.status === "official") {
        expect(p.source?.url, key).toMatch(/^https:\/\//);
      }
    }
  });
  it("every reason names an unsourced key", () => {
    for (const key of Object.keys(LABOUR_NOT_COMPUTED)) {
      expect(PACK.params[key]?.status, key).toBe("unsourced");
    }
  });
  it("every source has a url and a note naming the research", () => {
    for (const [id, s] of Object.entries(LABOUR_SOURCES)) {
      expect(s.url, id).toMatch(/^https:\/\//);
      expect(s.note, id).toContain("2026-11-30-labour-rules-sources.md");
    }
  });
});

describe("hire reminders (item 1)", () => {
  const r = hireReminders({ entryOrStatusChangeDate: "2026-03-10",
    permitExpiryDate: "2027-02-15", cancellationDate: "2026-09-01" });
  it("sets dates from the three confirmed day counts, in order", () => {
    expect(r.value.reminders.map((x) => [x.kind, x.date])).toEqual([
      ["work-permit-application", "2026-05-09"],
      ["transfer-permit-application", "2026-11-30"],
      ["work-permit-renewal", "2026-12-17"],
    ]);
  });
  it("carries the source, wording and label on every item", () => {
    for (const x of r.value.reminders) {
      expect(x.label).toBe("a reminder set by the company, not a filing");
      expect(x.wording).toBe("as we read it");
      expect(x.text.startsWith("As we read it, ")).toBe(true);
      expect(x.sourceUrl).toMatch(/mohre\.gov\.ae/);
      expect(x.condition).toMatch(/condition|renewal/);
    }
    expect(r.value.reminders[0]!.condition).toBe(
      "MOHRE service condition 4");
    expect(r.value.reminders[1]!.condition).toBe(
      "MOHRE transfer service condition 7");
  });
  it("returns unconfirmed steps as not computed with a reason", () => {
    expect(Object.keys(r.value.notComputed).sort()).toEqual([
      "hireEmiratesIdDays", "hireMedicalTestDays",
      "hirePermitAfterOfferDays", "hireWpsSetupDays"]);
    for (const n of Object.values(r.value.notComputed)) {
      expect(n.computed).toBe(false);
      expect(n.reason).toMatch(/no official day count/);
    }
  });
  it("traces the rules and needs one date", () => {
    expect(r.trace.map((l) => l.id)).toEqual(["labour.hire.permit",
      "labour.hire.renewal", "labour.hire.transfer"]);
    expect(codeOf(() => hireReminders({ entryOrStatusChangeDate: null })))
      .toBe("HIRE_DATE_REQUIRED");
  });
});

describe("cancellation due (item 2)", () => {
  it("dues in 14 days; ICP grace as information; no cancel days", () => {
    const r = cancellationDue("2026-11-30", { category: "other",
      residenceCancelledOn: "2026-12-01" });
    expect(r.value.duesDueDate).toBe("2026-12-14");
    expect(r.value.icpGrace).toEqual({ category: "other", days: 30,
      graceEndsOn: "2026-12-31", overstayFinePerDayFils: 5000 });
    expect(r.value.cancelWithin.computed).toBe(false);
    expect(r.value.cancelWithin.reason).toMatch(/no official text/);
  });
  it("grace days by category are 180, 90, 60 and 30", () => {
    const days = (c: "long-term-residence" | "skilled-or-property-owner" |
      "guarantor-or-host" | "other") => cancellationDue("2026-11-30",
      { category: c, residenceCancelledOn: null }).value.icpGrace!.days;
    expect([days("long-term-residence"), days("skilled-or-property-owner"),
      days("guarantor-or-host"), days("other")]).toEqual([180, 90, 60, 30]);
  });
  it("without a category there is no grace line", () => {
    expect(cancellationDue("2026-11-30").value.icpGrace).toBeNull();
  });
});

describe("notice during leave (item 3)", () => {
  it("starts the day after the scheduled return", () => {
    const r = noticeStartWithLeave({ noticeGivenDate: "2026-12-01",
      noticeDays: 30, scheduledReturnDate: "2026-12-20",
      agreedStartDate: null });
    expect(r.value.startBasis).toBe("day-after-scheduled-return");
    expect(r.value.noticeStartDate).toBe("2026-12-21");
    expect(r.value.lastWorkingDate).toBe("2027-01-19");
    expect(r.value.settlementDueDate).toBe("2027-02-02");
  });
  it("an agreed start replaces it", () => {
    const r = noticeStartWithLeave({ noticeGivenDate: "2026-12-01",
      noticeDays: 30, scheduledReturnDate: "2026-12-20",
      agreedStartDate: "2026-12-05" });
    expect(r.value.startBasis).toBe("agreed-by-both-parties");
    expect(r.value.noticeStartDate).toBe("2026-12-05");
    expect(r.value.lastWorkingDate).toBe("2027-01-03");
  });
  it("with no leave it matches calculateNotice", () => {
    const mine = noticeStartWithLeave({ noticeGivenDate: "2026-12-01",
      noticeDays: 30, scheduledReturnDate: null, agreedStartDate: null });
    const base = calculateNotice({ kind: "resignation",
      joiningDate: "2024-01-01", noticeGivenDate: "2026-12-01",
      probationEndDate: null, contractNoticeDays: 30,
      agreedNoticeDays: null }, EMPLOYMENT_PACKS);
    expect(mine.value.startBasis).toBe("day-after-notice");
    expect(mine.value.lastWorkingDate).toBe(base.value.lastWorkingDate);
    expect(mine.value.settlementDueDate).toBe(
      base.value.settlementDueDate);
  });
  it("does not change calculateNotice's output", () => {
    const base = calculateNotice({ kind: "resignation",
      joiningDate: "2024-01-01", noticeGivenDate: "2026-12-01",
      probationEndDate: null, contractNoticeDays: 30,
      agreedNoticeDays: null }, EMPLOYMENT_PACKS);
    expect(base.value.lastWorkingDate).toBe("2026-12-31");
    expect(base.value.settlementDueDate).toBe("2027-01-14");
  });
  it("rejects a return before the notice and a bad agreed start", () => {
    expect(codeOf(() => noticeStartWithLeave({
      noticeGivenDate: "2026-12-10", noticeDays: 30,
      scheduledReturnDate: "2026-12-05", agreedStartDate: null })))
      .toBe("RETURN_BEFORE_NOTICE");
    expect(codeOf(() => noticeStartWithLeave({
      noticeGivenDate: "2026-12-10", noticeDays: 30,
      scheduledReturnDate: null, agreedStartDate: "2026-12-10" })))
      .toBe("AGREED_START_NOT_AFTER_NOTICE");
  });
});

describe("probation once (item 4)", () => {
  const prior = [{ startDate: "2025-01-01", months: 6, passed: true }];
  it("flags a second probation with the same employer", () => {
    const r = checkProbationOnce({ priorProbations: prior,
      proposedStartDate: "2026-02-01", proposedMonths: 3 });
    expect(r.value.flags).toEqual(["second-probation-same-employer"]);
    expect(r.value.priorCountsTowardService).toBe(1);
  });
  it("flags more than six months", () => {
    const r = checkProbationOnce({ priorProbations: [],
      proposedStartDate: "2026-02-01", proposedMonths: 7 });
    expect(r.value.flags).toEqual(["over-maximum-months"]);
  });
  it("no flag for a first probation of six months", () => {
    const r = checkProbationOnce({ priorProbations: [],
      proposedStartDate: "2026-02-01", proposedMonths: 6 });
    expect(r.value.flags).toEqual([]);
    expect(r.value.priorCountsTowardService).toBe(0);
    expect(r.trace[0]!.rules.map((x) => x.key)).toEqual([
      "probationOncePerEmployer", "probationCountsTowardService",
      "empProbationMaxMonths"]);
  });
});

describe("part-time workers (item 5)", () => {
  const leave = (c: number, f: number) =>
    partTimeAnnualLeave({ contractHoursPerWeek: c,
      fullTimeHoursPerWeek: f }, "2026-11-30");
  it("half the hours gives half of 30 days", () => {
    const r = leave(20, 40);
    expect(r.value.percentage).toBe("50.00");
    expect(r.value.days).toBe(15);
    expect(r.value.equivalentDaysPerWeek).toBe("2.50");
    expect(r.value.minimumApplied).toBe(false);
  });
  it("a part of a day counts as a full day", () => {
    const r = leave(15, 40);
    expect(r.value.percentage).toBe("37.50");
    expect(r.value.days).toBe(12);
  });
  it("never under five working days", () => {
    const r = leave(4, 40);
    expect(r.value.days).toBe(5);
    expect(r.value.minimumApplied).toBe(true);
  });
  it("rejects more than full-time and bad hours", () => {
    expect(codeOf(() => leave(41, 40))).toBe("NOT_PART_TIME");
    expect(codeOf(() => leave(0, 40))).toBe("INVALID_HOURS");
  });
  const service = { joiningDate: "2019-01-01",
    lastWorkingDate: "2023-12-31", unpaidLeaveDays: 0,
    lastBasicMonthly: fils(1000000n),
    workerClass: "expat-full-time" as const };
  const hours = { contractHoursPerWeek: 20, fullTimeHoursPerWeek: 40 };
  it("part-time gratuity is the full-time amount times the ratio", () => {
    const r = partTimeGratuity({ service, hours,
      temporaryEmployment: false });
    expect(r.value.fullTimeAmount).toBe(3500000n);
    expect(r.value.amount).toBe(1750000n);
    expect(r.value.outcome).toBe("paid");
    expect(r.trace.some((l) => l.id === "labour.parttime.gratuity"))
      .toBe(true);
  });
  it("37.5 percent of the same service", () => {
    const r = partTimeGratuity({ service, temporaryEmployment: false,
      hours: { contractHoursPerWeek: 15, fullTimeHoursPerWeek: 40 } });
    expect(r.value.amount).toBe(1312500n);
  });
  it("none for temporary employment or under one year", () => {
    const t = partTimeGratuity({ service, hours,
      temporaryEmployment: true });
    expect(t.value.amount).toBe(0n);
    expect(t.value.outcome).toBe("not-applicable");
    const s = partTimeGratuity({ hours, temporaryEmployment: false,
      service: { ...service, joiningDate: "2023-06-01" } });
    expect(s.value.amount).toBe(0n);
    expect(s.value.outcome).toBe("not-eligible");
  });
});

describe("Emiratisation confirmed values (item 6)", () => {
  it("states the confirmed facts and leaves the rest not computed", () => {
    const r = emiratisationConfirmed("2026-11-30").value;
    expect(r.annualGrowthPercent).toBe(2);
    expect(r.growthPercentPerHalfYear).toBe(1);
    expect(r.firstHalfDeadline2026).toBe("2026-06-30");
    expect(r.targetBpsEnd2026).toBe(1000);
    expect(r.midRequired2026).toBe(2);
    expect(r.gccNotCounted).toBe(true);
    expect(r.secondHalfCheck.computed).toBe(false);
    expect(r.midContribution2026.computed).toBe(false);
  });
  it("AED 10,000 a month per unfilled post from 1 July 2026", () => {
    const r = emiratisationContribution(3, "2026-07-01", 6);
    expect(r.value).toEqual({ perPostPerMonth: 1000000n, months: 6,
      unfilledPosts: 3, total: 18000000n });
  });
  it("is not computed before 1 July 2026", () => {
    const r = emiratisationContribution(3, "2026-06-01", 1);
    expect(r.value).toMatchObject({ computed: false });
  });
  it("the older pack still holds its unresolved fine", () => {
    // The default story is unchanged: new values live under new keys.
    expect(PACK.params.emiContributionPerPostPerYearFils!.value).toBe(
      12000000);
    expect(PACK.params.emiLargeSecondHalfCheckDate!.status).toBe(
      "unsourced");
  });
});

describe("ILOE (item 7)", () => {
  it("Category A at AED 16,000 and below", () => {
    const r = iloePremium(fils(1600000n), "2026-11-30").value;
    expect(r.category).toBe("A");
    expect(r.monthlyFils).toBe(500n);
    expect(r.yearlyFils).toBe(6000n);
    expect(r.maxMonthlyBenefitFils).toBe(1000000n);
    expect(r.asOf).toBe("the 2023 MOHRE notice");
    expect(r.wording).toMatch(/subscription amounts in the notice/);
    expect(r.wording).not.toMatch(/employer must|employer pays/);
  });
  it("Category B above AED 16,000", () => {
    const r = iloePremium(fils(1600001n), "2026-11-30").value;
    expect(r.category).toBe("B");
    expect(r.monthlyFils).toBe(1000n);
    expect(r.yearlyFils).toBe(12000n);
    expect(r.maxMonthlyBenefitFils).toBe(2000000n);
  });
  it("the fine, the window and the unconfirmed duty", () => {
    const n = iloeNotes("2026-11-30").value;
    expect(n.nonSubscriptionFineFils).toBe(40000n);
    expect(n.windowMonths).toBe(4);
    expect(n.employerDuty.computed).toBe(false);
    expect(iloeSubscribeBy("2024-01-31").value).toEqual({
      computed: true, date: "2024-05-31" });
    expect(iloeSubscribeBy("2023-10-02").value).toEqual({
      computed: true, date: "2024-02-02" });
    expect(iloeSubscribeBy("2023-10-01").value).toMatchObject({
      computed: false });
  });
});

describe("WPS 85 percent test (item 8)", () => {
  const due = fils(100000000n);
  it("85 percent exactly meets the threshold", () => {
    const r = wpsPaidTest(due, fils(85000000n), "2026-12-01").value;
    expect(r.meetsThreshold).toBe(true);
    expect(r.paidPercent).toBe("85.00");
    expect(r.minimumPaid).toBe(85000000n);
    expect(r.shortfallToThreshold).toBe(0n);
  });
  it("one fils under does not", () => {
    const r = wpsPaidTest(due, fils(84999999n), "2026-12-01").value;
    expect(r.meetsThreshold).toBe(false);
    expect(r.shortfallToThreshold).toBe(1n);
  });
  it("rounds the minimum up to the fils", () => {
    const r = wpsPaidTest(fils(10000001n), fils(8500000n)).value;
    expect(r.minimumPaid).toBe(8500001n);
    expect(r.meetsThreshold).toBe(false);
  });
  it("is not in force before 1 June 2026", () => {
    const r = wpsPaidTest(due, due, "2026-05-01").value;
    expect(r.meetsThreshold).toBeNull();
  });
  it("lists Annex 1 days after a due date of 1 December 2026", () => {
    const s = wpsAnnexSteps("2026-12-01").value;
    expect(s.map((x) => [x.dayAfterDue, x.date])).toEqual([
      [1, "2026-12-02"], [2, "2026-12-03"], [5, "2026-12-06"],
      [11, "2026-12-12"], [16, "2026-12-17"], [21, "2026-12-22"]]);
    expect(s[3]!.step).toMatch(/amount not in the resolution/);
    expect(s[4]!.step).toMatch(/25 or more/);
  });
  it("rejects a zero total", () => {
    expect(codeOf(() => wpsPaidTest(fils(0n), fils(0n))))
      .toBe("INVALID_AMOUNT");
  });
});

describe("GCC end-of-service (item 9)", () => {
  it("says what the text says and computes nothing", () => {
    const r = gccGratuityNote("2026-11-30").value;
    expect(r.amount.computed).toBe(false);
    expect(r.homeCountrySchemeViaGpssa).toBe(true);
    expect(r.wording).toMatch(/home-country scheme via GPSSA/);
    expect(r.wording).toMatch(/only to service before registration/);
  });
});

describe("candidate data retention (item 10)", () => {
  it("is not computed when the client sets no period", () => {
    const r = retentionDue("2026-11-30", null).value;
    expect(r.computed).toBe(false);
    expect((r as { reason: string }).reason).toMatch(
      /no retention period for applicant data/);
  });
  it("adds the client's months to the last activity", () => {
    expect(retentionDue("2026-11-30", 6).value).toEqual({
      computed: true, dueDate: "2027-05-30" });
    expect(retentionDue("2026-08-31", 6).value).toEqual({
      computed: true, dueDate: "2027-02-28" });
  });
  it("rejects a zero period", () => {
    expect(codeOf(() => retentionDue("2026-11-30", 0)))
      .toBe("INVALID_MONTHS");
  });
  it("employee files: at least two years after service ends", () => {
    const r = employeeFileKeepUntil("2026-11-30").value;
    if (r.computed === false) throw new Error("expected a date");
    expect(r.keepUntilAtLeast).toBe("2028-11-30");
    expect(r.minYears).toBe(2);
  });
});

describe("notice with zero days", () => {
  it("the last working date never precedes the start", () => {
    const r = noticeStartWithLeave({ noticeGivenDate: "2026-12-01",
      noticeDays: 0, scheduledReturnDate: "2026-12-10",
      agreedStartDate: null }).value;
    expect(r.noticeStartDate).toBe("2026-12-11");
    expect(r.lastWorkingDate).toBe("2026-12-11");
    const n = noticeStartWithLeave({ noticeGivenDate: "2026-12-01",
      noticeDays: 30, scheduledReturnDate: null,
      agreedStartDate: null }).value;
    expect(n.lastWorkingDate).toBe("2026-12-31");
  });
});

describe("dates before the first pack are not computed", () => {
  const REASON = "no rule pack for dates before 2022-02-02";
  it("probation once: no flag, a reason, no throw", () => {
    const r = checkProbationOnce({ priorProbations: [],
      proposedStartDate: "2021-06-01", proposedMonths: 7 }).value;
    expect(r.computed).toBe(false);
    expect(r.reason).toBe(REASON);
    expect(r.flags).toEqual([]);
    expect(checkProbationOnce({ priorProbations: [],
      proposedStartDate: "2022-02-02", proposedMonths: 3 }).value.computed)
      .toBe(true);
  });
  it("ILOE window, retention and the employee file", () => {
    expect(iloeSubscribeBy("2021-06-01").value)
      .toEqual({ computed: false, reason: REASON });
    expect(retentionDue("2021-06-01", 6).value)
      .toEqual({ computed: false, reason: REASON });
    expect(retentionDue("2021-06-01", null).value)
      .toEqual({ computed: false, reason: REASON });
    expect(employeeFileKeepUntil("2021-06-01").value)
      .toEqual({ computed: false, reason: REASON });
  });
  it("a bad date still throws its own error", () => {
    expect(codeOf(() => retentionDue("2021-13-01", 6))).toBe("INVALID_DATE");
  });
});

describe("recruitment fee flag (item 11)", () => {
  it("flags a charge to the worker, with the source", () => {
    const r = recruitmentFeeChargeFlag(true).value;
    expect(r.flagged).toBe(true);
    expect(r.sourceId).toBe("LR_DL33_ART6_4");
    expect(r.sourceUrl).toMatch(/uaelegislation/);
    expect(r.message).toMatch(/Art 6\(4\)/);
  });
  it("no flag when nothing is charged to the worker", () => {
    expect(recruitmentFeeChargeFlag(false).value.flagged).toBe(false);
  });
});
