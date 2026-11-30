import { describe, expect, it } from "vitest";
import {
  checkSanction,
  composeLetter,
  deductionCapValid,
  dropJustified,
  imposeLeft,
  inWindow,
  ladderStep,
  suggestFor,
  SUSPENSION_MAX_DAYS,
  type WarnFact,
  type WarnRuleConfig,
} from "../src/warnings";

const f = (date: string, minutes = 0): WarnFact => ({ date, minutes });
const rule: WarnRuleConfig = { id: "late", enabled: true, threshold: 3,
  windowDays: 30 };
const none = new Set<string>();
const ASK = { capDays: null, capPercent: null };

describe("window and justification", () => {
  it("keeps the window's first and last day, drops the day before", () => {
    // Window of 30 days ending 2026-11-30 starts on 2026-11-01.
    const facts = [f("2026-10-31"), f("2026-11-01"), f("2026-11-30"),
      f("2026-12-01")];
    expect(inWindow(facts, "2026-11-30", 30).map((x) => x.date))
      .toEqual(["2026-11-01", "2026-11-30"]);
  });
  it("an accepted justification takes the day out of the count", () => {
    const facts = [f("2026-11-02"), f("2026-11-03"), f("2026-11-04")];
    const left = dropJustified(facts, new Set(["2026-11-03"]));
    expect(left.map((x) => x.date)).toEqual(["2026-11-02", "2026-11-04"]);
    expect(suggestFor(rule, left, none, "2026-11-30", 30)).toBeNull();
    expect(suggestFor(rule, facts, none, "2026-11-30", 30)).not.toBeNull();
  });
});

describe("suggestFor", () => {
  const facts = [f("2026-11-02"), f("2026-11-09"), f("2026-11-16")];
  it("three lates in 30 days: a suggestion with the 30-day clock", () => {
    const s = suggestFor(rule, facts, none, "2026-11-30", 30)!;
    expect(s.facts.length).toBe(3);
    expect(s.lastDate).toBe("2026-11-16");
    // 14 days since the last event: 30 - 14 = 16 left.
    expect(s.discoverLeft).toBe(16);
  });
  it("below the threshold, off, or all dates used: nothing", () => {
    expect(suggestFor(rule, facts.slice(0, 2), none, "2026-11-30", 30))
      .toBeNull();
    expect(suggestFor({ ...rule, enabled: false }, facts, none,
      "2026-11-30", 30)).toBeNull();
    expect(suggestFor(rule, facts, new Set(["2026-11-09"]), "2026-11-30",
      30)).toBeNull();
  });
  it("the clock goes negative once the limit has passed", () => {
    const s = suggestFor(rule, facts, none, "2026-12-30", 30);
    expect(s).toBeNull();
    const w = suggestFor({ ...rule, windowDays: 60 }, facts, none,
      "2026-12-30", 30)!;
    expect(w.discoverLeft).toBe(-14);
  });
});

describe("ladderStep", () => {
  const ladder = ["caution", "warning", "warning"] as const;
  it("no earlier letter: first rung, next is the second", () => {
    expect(ladderStep([], ladder, 365, "2026-11-30")).toEqual({
      rung: "caution", nextRung: "warning", ended: false });
  });
  it("one issued letter moves up; an old one does not count", () => {
    expect(ladderStep(["2026-06-01"], ladder, 365, "2026-11-30").rung)
      .toBe("warning");
    expect(ladderStep(["2025-01-01"], ladder, 365, "2026-11-30").rung)
      .toBe("caution");
  });
  it("all steps used: last rung repeats and the ladder has ended", () => {
    const d = ["2026-01-01", "2026-03-01", "2026-05-01"];
    expect(ladderStep(d, ladder, 365, "2026-11-30")).toEqual({
      rung: "warning", nextRung: null, ended: true });
  });
});

describe("imposeLeft", () => {
  it("null before the statement, then counts down from 60", () => {
    expect(imposeLeft(null, 60, "2026-11-30")).toBeNull();
    expect(imposeLeft("2026-11-20", 60, "2026-11-30")).toBe(50);
    expect(imposeLeft("2026-09-01", 60, "2026-11-30")).toBe(-30);
  });
});

describe("checkSanction", () => {
  it("suspension: 14 days is the quoted maximum, 15 is over", () => {
    expect(SUSPENSION_MAX_DAYS).toBe(14);
    const ok = checkSanction("suspension", 14, ASK);
    expect(ok).toMatchObject({ status: "checked", over: false,
      limitDays: 14, limitSource: "quoted-law" });
    expect(ok.amount.status).toBe("not-computed");
    expect(checkSanction("suspension", 15, ASK)).toMatchObject({
      over: true, reason: "above-quoted-maximum" });
  });
  it("deduction with no cap entered is Not computed, with the reason",
    () => {
      const c = checkSanction("deduction", 3, ASK);
      expect(c).toMatchObject({ status: "not-computed",
        reason: "deduction-cap-asked-for", limitDays: null,
        over: false });
      expect(c.amount).toEqual({ status: "not-computed",
        reason: "deduction-amount-open" });
    });
  it("deduction against a cap HR entered: compared, never an amount",
    () => {
      const cap = { capDays: 5, capPercent: null };
      expect(checkSanction("deduction", 5, cap)).toMatchObject({
        status: "checked", over: false, limitSource: "entered-by-hr" });
      expect(checkSanction("deduction", 6, cap)).toMatchObject({
        over: true, reason: "above-entered-cap" });
    });
  it("a day count is required; dismissal carries no number", () => {
    expect(checkSanction("suspension", null, ASK).reason)
      .toBe("days-required");
    expect(checkSanction("dismissal", null, ASK)).toMatchObject({
      status: "not-applicable", reason: "dismissal-through-exit" });
  });
  it("structural bounds on what HR enters", () => {
    expect(deductionCapValid({ capDays: 5, capPercent: 5 })).toBe(true);
    expect(deductionCapValid({ capDays: null, capPercent: null }))
      .toBe(true);
    expect(deductionCapValid({ capDays: 0, capPercent: null })).toBe(false);
    expect(deductionCapValid({ capDays: 32, capPercent: null })).toBe(false);
    expect(deductionCapValid({ capDays: 2.5, capPercent: null }))
      .toBe(false);
    expect(deductionCapValid({ capDays: null, capPercent: 101 }))
      .toBe(false);
  });
});

describe("composeLetter", () => {
  const input = { name: { en: "Test Person", ar: "شخص تجريبي" },
    number: "E-001", role: { en: "Clerk", ar: "كاتب" },
    company: { en: "Example Co", ar: "شركة المثال" },
    reference: "WRN-2026-0001", on: "2026-11-30",
    rung: "caution" as const, nextRung: "warning" as const,
    ladderEnded: false, ruleId: "late" as const,
    evidence: ["2026-11-02", "2026-11-09", "2026-11-16"], windowDays: 30 };
  it("fills every token in both languages", () => {
    const l = composeLetter(input, null);
    expect(l.en).toContain("WRN-2026-0001");
    expect(l.en).toContain("written caution");
    expect(l.en).toContain("the next step is a written warning");
    expect(l.en).toContain("2026-11-02, 2026-11-09, 2026-11-16");
    expect(l.ar).toContain("لفت نظر كتابي");
    expect(l.en).not.toMatch(/\{\w+\}/);
    expect(l.ar).not.toMatch(/\{\w+\}/);
  });
  it("uses the client's own wording and says when the ladder ended",
    () => {
      const l = composeLetter({ ...input, ladderEnded: true },
        { en: "Hi {name}. {next}", ar: "{name}" });
      expect(l.en).toBe("Hi Test Person. If this happens again, a " +
        "further step may follow under the penalty regulation.");
      expect(l.ar).toBe("شخص تجريبي");
    });
});
