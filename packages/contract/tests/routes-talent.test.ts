import { describe, expect, it } from "vitest";
import {
  API_KEY_SCOPES,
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
  // Task 6: bonus proposals
  "getBonusPlan", "putBonusPlan", "generateBonusProposals",
  "listBonusProposals", "updateBonusProposal", "approveBonusProposal",
  "rejectBonusProposal", "listBonusPayInputs", "markBonusIncluded",
  // Task 7: training, certifications, compliance
  "listCourses", "createCourse", "updateCourse", "listTrainingRequirements",
  "createTrainingRequirement", "updateTrainingRequirement",
  "listTrainingAssignments", "createTrainingAssignments",
  "updateTrainingAssignment", "listCertifications", "createCertification",
  "updateCertification", "listCertificationAlerts",
  "getTrainingCompliance",
  // Task 8: policy acknowledgement tracking and kudos
  "listLibraryVersions", "getPolicyAckOverview",
  "listMyAcknowledgementsDue", "listKudos", "postKudos", "hideKudos",
  // Task 9: pulse surveys and eNPS
  "listSurveys", "createSurvey", "getSurvey", "updateSurvey", "openSurvey",
  "closeSurvey", "respondSurvey", "getSurveyResults",
];

describe("TALENT_ROUTES", () => {
  it("ids are exactly the planned list, in order", () => {
    expect(TALENT_ROUTES.map((r) => r.id)).toEqual(TALENT_ROUTE_IDS);
  });
  it("has 75 routes (5 + 10 + 9 + 10 + 4 + 9 + 14 + 6 + 8)", () => {
    expect(TALENT_ROUTES.length).toBe(75);
    expect(TALENT_ROUTE_IDS.length).toBe(75);
  });
  it("survey results and calibration are owner and hr only", () => {
    for (const id of ["getSurveyResults", "getCalibration",
      "getPolicyAckOverview", "listSuccessionPlans"]) {
      expect(TALENT_ROUTES.find((r) => r.id === id)?.roles, id)
        .toEqual(["owner", "hr"]);
    }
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
  it("ROUTES is ROUTE_GROUPS flattened, talent one of them", () => {
    expect(ROUTES).toEqual(ROUTE_GROUPS.flat());
    expect(ROUTE_GROUPS).toContain(TALENT_ROUTES);
  });
});

describe("talent route guards", () => {
  it("only bonus approval needs MFA, and it is owner-only", () => {
    const mfa = TALENT_ROUTES.filter((r) => r.mfa);
    expect(mfa.map((r) => r.id)).toEqual(["approveBonusProposal"]);
    expect(mfa[0]!.roles).toEqual(["owner"]);
  });
  it("no talent route is reachable with an API key", () => {
    for (const r of TALENT_ROUTES) {
      expect(API_KEY_SCOPES[r.id], r.id).toBeUndefined();
    }
  });
  it("every bonus route is owner and hr only", () => {
    for (const r of TALENT_ROUTES.filter((x) => /bonus/i.test(x.id))) {
      for (const role of r.roles) expect(["owner", "hr"], r.id)
        .toContain(role);
    }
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
