import type { z } from "zod";
import * as appraisals from "./appraisals";
import * as bonus from "./bonus";
import * as calibration from "./calibration";
import * as certs from "./certifications";
import * as kudos from "./kudos";
import * as okr from "./okr";
import * as org from "./org";
import * as policy from "./policy-ack";
import * as skills from "./skills";
import * as surveys from "./surveys";
import * as settings from "./talent-settings";
import * as training from "./training";

function named(mod: Record<string, unknown>, names: readonly string[]) {
  const out: Record<string, z.ZodType> = {};
  for (const n of names) {
    const s = mod[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    out[n] = s as z.ZodType;
  }
  return out;
}

/** Plan 10's named schemas (OpenAPI components and EXAMPLES keys). */
export const TALENT_SCHEMAS: Readonly<Record<string, z.ZodType>> = {
  ...named(settings, ["ScaleLevel", "RatingScaleCreate",
    "RatingScaleUpdate", "RatingScale", "RatingScaleList",
    "TalentSettingsBody", "TalentSettings", "TalentSettingsUpdate"]),
  ...named(org, ["PersonRef", "OrgNode", "BrokenLink", "OrgChart"]),
  ...named(skills, ["Skill", "SkillList", "SkillCreate", "SkillUpdate",
    "EmployeeSkillPut", "EmployeeSkill", "SkillsMatrix", "SkillGap",
    "SuccessionPlanCreate", "SuccessionPlanUpdate", "SuccessionPlan",
    "SuccessionPlanList"]),
  ...named(okr, ["OkrPeriod", "ObjectiveCreate", "ObjectiveUpdate",
    "KpiCreate", "KpiUpdate", "KpiReadingCreate", "KpiReading",
    "KpiSummary", "Kpi", "KpiList", "Objective", "ObjectiveList"]),
  ...named(appraisals, ["AppraisalQuestion", "AppraisalCycleCreate",
    "AppraisalCycleUpdate", "AppraisalCycle", "AppraisalCycleList",
    "ReviewAnswer", "ReviewView", "PeerSummary", "AppraisalSummary",
    "AppraisalSummaryList", "Appraisal", "ReviewSave", "PeerNomination",
    "PeerTask", "PeerTaskList"]),
  ...named(calibration, ["CalibrateRequest", "FinalRatingSet",
    "CalibrationRow", "Calibration"]),
  ...named(bonus, ["BonusPlanPut", "BonusPlan", "BonusProposal",
    "BonusProposalList", "BonusGenerateResult", "BonusEdit", "BonusReject",
    "BonusIncluded", "BonusPayInput", "BonusPayInputList"]),
  ...named(training, ["CourseCreate", "CourseUpdate", "Course",
    "CourseList", "TrainingAudience", "TrainingRequirementCreate",
    "TrainingRequirementUpdate", "TrainingRequirement",
    "TrainingRequirementList", "TrainingAssignment",
    "TrainingAssignmentList", "TrainingAssignmentsCreate",
    "TrainingAssignmentsResult", "TrainingAssignmentUpdate"]),
  ...named(certs, ["CertificationCreate", "CertificationUpdate",
    "Certification", "CertificationList", "CertificationAlert",
    "CertificationAlertList", "ComplianceRow", "TrainingCompliance"]),
  ...named(policy, ["LibraryVersionHistoryItem", "LibraryVersionHistory",
    "PolicyAckDocument", "PolicyAckOverview", "AckDueItem", "AckDueList"]),
  ...named(kudos, ["KudosCreate", "Kudos", "KudosFeed", "KudosHide"]),
  ...named(surveys, ["SurveyQuestion", "SurveyCreate", "SurveyUpdate",
    "Survey", "SurveyList", "SurveyResponseCreate", "SurveyReceipt",
    "EnpsSummary", "QuestionResult", "GroupResult", "SurveyResults"]),
};
