import {
  BONUS_SENTINEL,
  CALIB_SENTINEL,
  READINESS_SENTINEL,
  type TalentSeeded,
} from "./seed-talent";

type Role = "owner" | "hr" | "manager" | "employee";

/** `{id}` kinds of Plan 10's GET routes (null: no id in the path). */
export const TALENT_ID_KIND: Record<string, string | null> = {
  getTalentSettings: null,
  listRatingScales: null,
  getOrgChart: null,
  listSkills: null,
  getSkillsMatrix: null,
  listSuccessionPlans: null,
  getSuccessionPlan: "succession",
  listObjectives: null,
  getObjective: "objective",
  listKpis: null,
  getKpi: "kpi",
  listAppraisalCycles: null,
  getAppraisalCycle: "cycle",
  listAppraisals: null,
  getAppraisal: "appraisal",
  listMyPeerReviews: null,
  getCalibration: "cycle",
  getBonusPlan: "cycle",
  listBonusProposals: null,
  listBonusPayInputs: null,
  listCourses: null,
  listTrainingRequirements: null,
  listTrainingAssignments: null,
  listCertifications: null,
  listCertificationAlerts: null,
  getTrainingCompliance: null,
  listLibraryVersions: "library",
  getPolicyAckOverview: null,
  listMyAcknowledgementsDue: null,
  listKudos: null,
  listSurveys: null,
  getSurvey: "survey",
  getSurveyResults: "survey",
};

/** Query strings Plan 10's GET routes need. */
export const TALENT_QUERY: Record<string, string> = {
  listBonusPayInputs: "?year=2026&month=4",
};

/** Talent kind to the `TalentSeeded` field holding its fixture id. */
const FIXTURE: Record<string, keyof TalentSeeded> = {
  succession: "successionId",
  objective: "objectiveId",
  kpi: "kpiId",
  cycle: "cycleId",
  appraisal: "appraisalId",
  library: "libraryId",
  survey: "surveyId",
};

export const TALENT_KINDS = Object.keys(FIXTURE);

export function talentIdFor(kind: string, t: TalentSeeded): string {
  const key = FIXTURE[kind];
  if (key === undefined) throw new Error(`no talent fixture for ${kind}`);
  return t[key] as string;
}

/** Who may open each talent fixture (others get 404). */
export function talentVisible(role: Role, kind: string): boolean {
  if (role === "owner" || role === "hr") return true;
  // The company objective is public; the KPI is report's (the employee
  // user, the manager's direct report).
  // The seeded appraisal is report's, managed by the manager user.
  // The seeded policy is for all staff.
  // The seeded survey invited every member with a login.
  return ["objective", "kpi", "cycle", "appraisal", "library", "survey"]
    .includes(kind);
}

/** Values only owner and hr may receive. */
export function talentSentinels(_t: TalentSeeded): string[] {
  return [READINESS_SENTINEL, CALIB_SENTINEL, BONUS_SENTINEL, "666601"];
}

/** GET paths whose owner body must carry the given sentinel. */
export function talentOwnerPaths(t: TalentSeeded): [string, string][] {
  return [[`/v1/succession-plans/${t.successionId}`, READINESS_SENTINEL],
    ["/v1/succession-plans", READINESS_SENTINEL],
    [`/v1/appraisal-cycles/${t.cycleId}/calibration`, CALIB_SENTINEL],
    ["/v1/bonus-proposals", BONUS_SENTINEL]];
}
