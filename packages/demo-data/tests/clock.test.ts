import { describe, expect, it } from "vitest";
import {
  buildDemoCompany,
  CLOCK_POLICY,
  clockDaySheet,
  clockNotice,
  clockOvertime,
  clockPlaces,
  clockShift,
  NOTICE_QUESTIONS,
  runFor,
  startsNotIn,
} from "../src/index";

const c = buildDemoCompany();
const jose = c.employees.find(startsNotIn)!;

describe("clock sites and shift", () => {
  it("has three sites with a 150 metre radius", () => {
    const p = clockPlaces();
    expect(p).toHaveLength(3);
    for (const x of p) expect(x.radiusM).toBe(150);
  });
  it("gives the person's shift on a working day and none on a rest day", () => {
    expect(clockShift(c, jose.id, "2026-10-27")?.hours)
      .toBe("08:00 to 17:00");
    expect(clockShift(c, jose.id, "2026-10-31")?.working).toBe(false);
  });
  it("starts one person not clocked in", () => {
    expect(jose.cases).toContain("overtime");
  });
});

describe("day sheet from clock times", () => {
  const spans = (a: number, b: number) => [{ start: a, end: 720 },
    { start: 780, end: b }];
  it("finds late and early from the roster shift", () => {
    const s = clockDaySheet(c, jose.id, "2026-10-27", spans(530, 1020),
      false)!;
    expect(s.lateMinutes).toBe(50);
    const e = clockDaySheet(c, jose.id, "2026-10-27", spans(480, 960),
      false)!;
    expect(e.earlyLeaveMinutes).toBe(60);
  });
  it("finds overtime that waits for the next run", () => {
    const s = clockDaySheet(c, jose.id, "2026-10-27", spans(480, 1230),
      false)!;
    const ot = clockOvertime(s);
    expect(ot?.entry.minutes).toBeGreaterThan(0);
    expect(ot?.run).toBe("2026-11");
  });
});

describe("the open run", () => {
  it("sends today's extra time to November, as October's cut-off passed",
    () => {
      expect(runFor("2026-10-27")).toBe("2026-11");
      expect(runFor("2026-10-20", "2026-10-20")).toBe("2026-10");
      expect(runFor("2026-12-30", "2026-12-30")).toBe("2026-12");
    });
});

describe("notice", () => {
  it("mentions the photo and place only when set, and says what it is not",
    () => {
      const off = clockNotice("The company", 90, "off").join(" ");
      const full = clockNotice("The company", 90, "photo+location")
        .join(" ");
      expect(off).not.toMatch(/camera/);
      expect(full).toMatch(/one photo/);
      expect(full).toMatch(/does not prove who you are/);
      expect(full).toMatch(/read once/);
      expect(full).toMatch(/90 days/);
    });
  it("carries the counsel questions and a default retention", () => {
    expect(NOTICE_QUESTIONS.length).toBeGreaterThanOrEqual(2);
    expect(CLOCK_POLICY.retentionChoices).toContain(
      CLOCK_POLICY.defaultRetentionDays);
  });
});

describe("pay is unchanged by the clock", () => {
  it("keeps the headline October figures", () => {
    const t = c.payRun.totals;
    expect(t.net).toBe(93373094n);
    expect(t.gross).toBe(93868094n);
    expect(t.heldNet).toBe(2530000n);
    expect(t.net - t.heldNet).toBe(90843094n);
  });
});
