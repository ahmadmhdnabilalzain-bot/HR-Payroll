import { CALIBRATION_NOTE } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import {
  meanOneDecimal,
  ratingDistribution,
} from "../src/talent/distribution";
import { seedCompany, type Seeded } from "./helpers/seed";
import {
  FIVE_LEVELS,
  must,
  openCycle,
  talentHit,
} from "./helpers/seed-talent";
import { makeApp } from "./helpers/test-app";

let ctx: Awaited<ReturnType<typeof makeApp>>;
let s: Seeded;
let hit: ReturnType<typeof talentHit>;
let cycle = { cycleId: "", appraisals: new Map<string, string>() };

const id = (emp: string) => cycle.appraisals.get(emp)!;
const mgrReview = (emp: string, rating: number) => hit(s.manager, "PUT",
  `/v1/appraisals/${id(emp)}/reviews/manager`, { submit: true,
    overallRating: rating, answers: [{ questionId: "q1", rating }] });

beforeAll(async () => {
  ctx = await makeApp();
  s = await seedCompany(ctx, "calib");
  hit = talentHit(ctx, s);
  const scale = await must(hit(s.hr, "POST", "/v1/rating-scales",
    { name: "Five", levels: FIVE_LEVELS }), 201);
  cycle = await openCycle(ctx, s, scale.id);
  expect((await mgrReview(s.emp.report, 4)).status).toBe(200);
  expect((await mgrReview(s.emp.report2, 2)).status).toBe(200);
});

describe("calibration", () => {
  it("calibration_distribution_pure", () => {
    expect(ratingDistribution(FIVE_LEVELS, [3, 3, 5, null])
      .map((d) => d.count)).toEqual([0, 0, 2, 0, 1]);
    expect(meanOneDecimal([3, 4, 4])).toBe("3.7");
    expect(meanOneDecimal([2, 3])).toBe("2.5");
    expect(meanOneDecimal([])).toBeNull();
  });

  it("calibration_manager_forbidden", async () => {
    const r = await hit(s.manager, "GET",
      `/v1/appraisal-cycles/${cycle.cycleId}/calibration`);
    expect(r.status).toBe(403);
  });

  it("calibration_copy_manager_ratings", async () => {
    const r = await hit(s.hr, "POST",
      `/v1/appraisal-cycles/${cycle.cycleId}/calibrate`,
      { copyManagerRatings: true });
    expect(r.status, r.text).toBe(200);
    expect(r.body.status).toBe("calibration");
    const c = await hit(s.hr, "GET",
      `/v1/appraisal-cycles/${cycle.cycleId}/calibration`);
    const row = (emp: string) => c.body.rows.find((x: { appraisalId:
      string }) => x.appraisalId === id(emp));
    expect(row(s.emp.report)).toMatchObject({ finalRating: 4,
      finalReason: "Manager rating", managerRating: 4 });
    expect(row(s.emp.report2).finalRating).toBe(2);
    expect(row(s.emp.outsider).finalRating).toBeNull();
    expect(c.body.missingManagerReviews).toContain(id(s.emp.outsider));
    expect(c.body.distribution.map((d: { final: number }) => d.final))
      .toEqual([0, 1, 0, 1, 0]);
    expect(c.body.note).toBe(CALIBRATION_NOTE);
  });

  it("calibration_reviews_locked", async () => {
    const r = await hit(s.employee, "PUT",
      `/v1/appraisals/${id(s.emp.report)}/reviews/self`,
      { submit: false, answers: [] });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("CYCLE_NOT_OPEN");
  });

  it("calibration_release_after_close (before)", async () => {
    const r = await hit(s.employee, "GET",
      `/v1/appraisals/${id(s.emp.report)}`);
    expect(r.body.finalRating).toBeNull();
    expect(r.body.managerReview).toBeNull();
  });

  it("calibration_close_owner_only", async () => {
    const r = await hit(s.hr, "POST",
      `/v1/appraisal-cycles/${cycle.cycleId}/close`);
    expect(r.status).toBe(403);
    expect(r.body.error.code).toBe("FORBIDDEN");
  });

  it("calibration_close_needs_all_finals", async () => {
    for (const [emp, a] of cycle.appraisals) {
      if (emp === s.emp.report || emp === s.emp.report2 ||
        emp === s.emp.outsider) continue;
      await must(hit(s.hr, "PUT", `/v1/appraisals/${a}/final-rating`,
        { rating: 3, reason: "Agreed" }), 200);
    }
    const r = await hit(s.owner, "POST",
      `/v1/appraisal-cycles/${cycle.cycleId}/close`);
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("FINAL_RATINGS_MISSING");
    expect(r.body.error.detail.appraisalIds).toEqual([id(s.emp.outsider)]);
    const bad = await hit(s.hr, "PUT",
      `/v1/appraisals/${id(s.emp.outsider)}/final-rating`,
      { rating: 9, reason: "Typo" });
    expect(bad.body.error.code).toBe("RATING_NOT_IN_SCALE");
    await must(hit(s.hr, "PUT",
      `/v1/appraisals/${id(s.emp.report)}/final-rating`,
      { rating: 5, reason: "CALIB-SENTINEL" }), 200);
    await must(hit(s.hr, "PUT",
      `/v1/appraisals/${id(s.emp.outsider)}/final-rating`,
      { rating: 3, reason: "Agreed" }), 200);
    const ok = await hit(s.owner, "POST",
      `/v1/appraisal-cycles/${cycle.cycleId}/close`);
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body.status).toBe("closed");
    expect(ok.body.closedAt).not.toBeNull();
  });

  it("calibration_release_after_close", async () => {
    const r = await hit(s.employee, "GET",
      `/v1/appraisals/${id(s.emp.report)}`);
    expect(r.body.finalRating).toBe(5);
    expect(r.body.managerReview.overallRating).toBe(4);
    expect(r.text).not.toContain("CALIB-SENTINEL");
    const late = await hit(s.hr, "PUT",
      `/v1/appraisals/${id(s.emp.report)}/final-rating`,
      { rating: 1, reason: "Too late" });
    expect(late.body.error.code).toBe("CYCLE_NOT_CALIBRATING");
  });

  it("calibration_reason_not_in_audit", async () => {
    const audit = await ctx.deps.db.query("SELECT data FROM audit_events");
    expect(JSON.stringify(audit)).not.toContain("CALIB-SENTINEL");
    const rows = await ctx.deps.db.query("SELECT * FROM appraisals");
    expect(JSON.stringify(rows)).not.toContain("CALIB-SENTINEL");
    const c = await hit(s.owner, "GET",
      `/v1/appraisal-cycles/${cycle.cycleId}/calibration`);
    expect(c.text).toContain("CALIB-SENTINEL");
  });
});
