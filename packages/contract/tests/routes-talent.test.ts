import { describe, expect, it } from "vitest";
import {
  RatingScaleCreate,
  ROUTE_GROUPS,
  ROUTES,
  TALENT_DEFAULTS,
  TALENT_ROUTES,
  TalentSettingsBody,
} from "../src/index";

/** Plan 10's route ids, in order; each task appends its own. */
const TALENT_ROUTE_IDS = [
  // Task 1: settings and rating scales
  "getTalentSettings", "putTalentSettings", "listRatingScales",
  "createRatingScale", "updateRatingScale",
  // Task 2: org chart, skills, succession
  "getOrgChart", "listSkills", "createSkill", "updateSkill",
  "putEmployeeSkill", "getSkillsMatrix", "listSuccessionPlans",
  "createSuccessionPlan", "getSuccessionPlan", "updateSuccessionPlan",
  // Task 3: objectives and KPIs
  "listObjectives", "createObjective", "getObjective", "updateObjective",
  "listKpis", "createKpi", "getKpi", "updateKpi", "addKpiReading",
  // Task 4: appraisal cycles and reviews
  "listAppraisalCycles", "createAppraisalCycle", "getAppraisalCycle",
  "updateAppraisalCycle", "openAppraisalCycle", "listAppraisals",
  "getAppraisal", "nominatePeers", "saveReview", "listMyPeerReviews",
  // Task 5: calibration and close
  "startCalibration", "getCalibration", "setFinalRating",
  "closeAppraisalCycle",
];

describe("TALENT_ROUTES", () => {
  it("ids are exactly the planned list, in order", () => {
    expect(TALENT_ROUTES.map((r) => r.id)).toEqual(TALENT_ROUTE_IDS);
  });
  it("every talent route is a tenant route and none deletes", () => {
    for (const r of TALENT_ROUTES) {
      expect(r.auth, r.id).toBe("tenant");
      expect(r.method as string, r.id).not.toBe("DELETE");
    }
  });
  it("every talent route is in ROUTES", () => {
    for (const r of TALENT_ROUTES) expect(ROUTES, r.id).toContain(r);
  });
  it("no (method, path) pair repeats in ROUTES", () => {
    const keys = ROUTES.map((r) => `${r.method} ${r.path}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("ROUTES is ROUTE_GROUPS flattened, talent last", () => {
    expect(ROUTES).toEqual(ROUTE_GROUPS.flat());
    expect(ROUTE_GROUPS.at(-1)).toBe(TALENT_ROUTES);
  });
});

describe("talent settings schemas", () => {
  it("the product defaults parse", () => {
    expect(TalentSettingsBody.safeParse(TALENT_DEFAULTS).success)
      .toBe(true);
  });
  it("scale values must ascend", () => {
    const r = RatingScaleCreate.safeParse({ name: "S", levels: [
      { value: 1, label: "a" }, { value: 3, label: "b" },
      { value: 2, label: "c" }] });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["levels"]);
  });
  it("a survey minimum group below 3 fails", () => {
    expect(TalentSettingsBody.safeParse({ ...TALENT_DEFAULTS,
      surveyMinGroupSize: 2 }).success).toBe(false);
  });
});
