import { describe, expect, it } from "vitest";
import {
  buildDemoCompany,
  jobCatalogue,
  movesDataOf,
  recCandidates,
  recCompetencies,
  recEmiratisation,
  recInterviews,
  recNoticeCheck,
  recProbation,
  recScorecards,
  REC_DECLINE_REASONS,
  REC_SCALE,
} from "../src";

const c = buildDemoCompany();

describe("recruiting seed (WPR)", () => {
  it("every competency set adds up to 100 and names its source", () => {
    for (const j of jobCatalogue(c)) {
      const k = recCompetencies(c, j.jobKey);
      expect(k.reduce((n, x) => n + x.weight, 0)).toBe(100);
      expect(new Set(k.map((x) => x.id)).size).toBe(k.length);
      expect(k.some((x) => x.fromProfile)).toBe(true);
    }
  });

  it("candidates: unique ids, real requisitions, a flag only for AE", () => {
    const cands = recCandidates(c);
    const reqs = new Set(movesDataOf(c).requisitions.map((r) => r.id));
    expect(new Set(cands.map((x) => x.id)).size).toBe(cands.length);
    for (const x of cands) {
      expect(reqs.has(x.requisitionId)).toBe(true);
      expect(x.uaeNational).toBe(x.nationality === "AE");
      expect(x.email).toMatch(/@mail\.example$/);
      expect(x.cvFile).toMatch(/\.pdf$/);
      expect(x.keepUntilIso > x.appliedIso).toBe(true);
    }
    expect(cands.filter((x) => x.pool).every((x) =>
      x.consentNote.includes("consent"))).toBe(true);
  });

  it("interviews and scorecards point at real people and rounds", () => {
    const ids = new Set(c.employees.map((e) => e.id));
    const ivs = recInterviews(c);
    expect(new Set(ivs.map((i) => i.id)).size).toBe(ivs.length);
    for (const i of ivs) {
      expect(i.panelIds.length).toBeGreaterThan(0);
      expect(i.panelIds.every((p) => ids.has(p))).toBe(true);
    }
    const cards = recScorecards(c);
    for (const s of cards) {
      expect(ivs.some((i) => i.id === s.interviewId)).toBe(true);
      for (const n of Object.values(s.ratings)) {
        expect(n).toBeGreaterThanOrEqual(1);
        expect(n).toBeLessThanOrEqual(5);
      }
    }
    // The round waiting for feedback has a card missing.
    const wait = ivs.find((i) => i.status === "awaiting")!;
    expect(cards.filter((s) => s.interviewId === wait.id).length)
      .toBe(wait.panelIds.length - 1);
  });

  it("holds no protected-trait field and no free reason about one", () => {
    const keys = Object.keys(recCandidates(c)[0]!);
    for (const banned of ["age", "dob", "birthDate", "gender", "sex",
      "religion", "maritalStatus", "photo", "health", "disability"]) {
      expect(keys).not.toContain(banned);
    }
    expect(REC_DECLINE_REASONS.join(" ")).not.toMatch(
      /nationality|age\b|gender|sex|religion|marital|disab/i);
    expect(REC_SCALE.map((x) => x.n)).toEqual([1, 2, 3, 4, 5]);
  });

  it("Emiratisation counts come from the staff list", () => {
    const e = recEmiratisation(c);
    expect(e.uaeNationals).toBe(c.employees.filter((x) =>
      x.nationality === "AE" && x.leavingDate === null).length);
  });

  it("probation and notice come from the engine's rule pack", () => {
    expect(recProbation("2026-12-01", 6).endIso).toBe("2027-05-31");
    expect(recProbation("2026-12-01", 0).endIso).toBeNull();
    expect(() => recProbation("2026-12-01", 7)).toThrow();
    expect(recNoticeCheck(29, "2026-12-01")).not.toBeNull();
    expect(recNoticeCheck(91, "2026-12-01")).not.toBeNull();
    expect(recNoticeCheck(90, "2026-12-01")).toBeNull();
  });
});
