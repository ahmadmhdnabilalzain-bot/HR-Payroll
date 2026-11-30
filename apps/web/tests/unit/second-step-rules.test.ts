import { describe, expect, it } from "vitest";
import {
  ACTIONS,
  type ChallengeEntry,
  CLOCK_START,
  DEFAULT_CONFIG,
  DEMO_TEST_CODE,
  attemptsLeft,
  clockText,
  inBounds,
  isFresh,
  judge,
  lockedUntil,
  needsChallenge,
  wellFormed,
} from "../../src/second-step/rules";
import {
  reduceSecondStep,
  SECOND_STEP_INITIAL,
} from "../../src/second-step/state";
import { WORDS, say } from "../../src/second-step/words";

const cfg = { ...DEFAULT_CONFIG, enabled: true };
const e = (outcome: ChallengeEntry["outcome"], atMin: number,
  personId = "p1"): ChallengeEntry => ({ id: atMin, personId, who: "A",
  role: "HR", action: "pay-run-sign-off", outcome, atMin, on: "2026-10-27" });

describe("second step rules", () => {
  it("is off by default and asks for nothing", () => {
    expect(DEFAULT_CONFIG.enabled).toBe(false);
    expect(needsChallenge([], DEFAULT_CONFIG, "pay-run-sign-off", "p1",
      CLOCK_START)).toBe(false);
  });
  it("asks when on, for chosen actions only, until a code passes", () => {
    expect(needsChallenge([], cfg, "pay-run-sign-off", "p1", 540)).toBe(true);
    expect(needsChallenge([], { ...cfg, required: [] },
      "pay-run-sign-off", "p1", 540)).toBe(false);
    expect(needsChallenge([e("passed", 540)], cfg, "bank-detail-change",
      "p1", 550)).toBe(false);
  });
  it("a pass stays fresh for the window on the demo clock, per person",
    () => {
      const log = [e("passed", 540)];
      expect(isFresh(log, "p1", 555, 15)).toBe(true);
      expect(isFresh(log, "p1", 556, 15)).toBe(false);
      expect(isFresh(log, "p2", 541, 15)).toBe(false);
    });
  it("judges the test code; locks after the limit; unlocks on the clock",
    () => {
      expect(judge([], cfg, "p1", 540, DEMO_TEST_CODE)).toEqual(["passed"]);
      expect(judge([], cfg, "p1", 540, "111111")).toEqual(["failed"]);
      const two = [e("failed", 540), e("failed", 541)];
      expect(attemptsLeft(two, "p1", cfg)).toBe(1);
      expect(judge(two, cfg, "p1", 542, "000000"))
        .toEqual(["failed", "locked"]);
      const locked = [...two, e("failed", 542), e("locked", 542)];
      expect(lockedUntil(locked, "p1", cfg, 545)).toBe(552);
      expect(judge(locked, cfg, "p1", 545, DEMO_TEST_CODE)).toEqual([]);
      expect(lockedUntil(locked, "p1", cfg, 552)).toBeNull();
      expect(attemptsLeft(locked, "p1", cfg)).toBe(3);
    });
  it("a pass resets the wrong-code count", () => {
    expect(attemptsLeft([e("failed", 1), e("passed", 2)], "p1", cfg))
      .toBe(3);
  });
  it("checks the code shape, bounds and clock text", () => {
    expect(wellFormed("246 810")).toBe(true);
    expect(wellFormed("24681")).toBe(false);
    expect(inBounds("windowMin", 481)).toBe(false);
    expect(inBounds("maxAttempts", 3)).toBe(true);
    expect(clockText(555)).toBe("09:15");
  });
  it("lists the server-protected routes for each action", () => {
    expect(ACTIONS.map((a) => a.id)).toContain("bank-detail-change");
    for (const a of ACTIONS) expect(a.routes.length).toBeGreaterThan(0);
  });
});

describe("second step state", () => {
  const stamp = { who: "A", role: "HR", on: "2026-10-27" };
  it("keeps the log append only, in order, on the demo clock", () => {
    let s = reduceSecondStep(SECOND_STEP_INITIAL, { type:
      "second-step-record", entry: { personId: "p1", who: "A", role: "HR",
        action: "pay-run-sign-off", outcome: "failed", on: stamp.on } });
    s = reduceSecondStep(s, { type: "second-step-tick", minutes: 5, stamp });
    s = reduceSecondStep(s, { type: "second-step-record", entry: {
      personId: "p1", who: "A", role: "HR", action: "pay-run-sign-off",
      outcome: "passed", on: stamp.on } });
    expect(s.secondStepLog.map((x) => [x.outcome, x.atMin]))
      .toEqual([["failed", 540], ["passed", 545]]);
    expect(s.secondStepChanges).toHaveLength(1);
  });
  it("a setting change is kept with who and what", () => {
    const s = reduceSecondStep(SECOND_STEP_INITIAL, { type:
      "second-step-config", config: cfg, stamp,
    what: { en: "on", ar: "تشغيل" } });
    expect(s.secondStepConfig.enabled).toBe(true);
    expect(s.secondStepChanges[0]).toMatchObject({ who: "A", role: "HR" });
  });
});

describe("second step words", () => {
  const holes = (t: string) => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();
  const pairs = Object.entries(WORDS);
  it("has English and Arabic, with the same placeholders", () => {
    for (const [k, [en, ar]] of pairs) {
      expect([k, en.trim() === ""]).toEqual([k, false]);
      expect([k, /[؀-ۿ]/.test(ar) || ar === en]).toEqual([k, true]);
      expect([k, holes(ar)]).toEqual([k, holes(en)]);
    }
  });
  it("never says approved, and claims no real factor", () => {
    const all = pairs.map(([, [en]]) => en).join("\n");
    expect(all).not.toMatch(/approv|certif|complian/i);
    expect(say("en", "dlgTestLabel")).toBe("Demo test code");
    expect(say("en", "dlgTestNote")).toMatch(/not an authenticator/);
  });
});
