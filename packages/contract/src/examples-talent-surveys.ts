import { ANONYMITY_NOTE, ENPS_NOTE } from "./surveys";

const SURVEY = "00000000-0000-4000-8000-000000000a41";
const AT = "2026-03-01T08:00:00Z";

const survey = { id: SURVEY, title: "March pulse", questions: [
  { id: "q1", text: "How likely are you to recommend us?", kind: "enps" }],
  audience: { allStaff: true, departmentIds: [], employeeIds: [],
    roles: [] }, status: "closed", closesOn: null, openedAt: AT,
  closedAt: AT, invitedCount: 10, responseCount: 8, minGroupSize: 5,
  myStatus: null, note: ANONYMITY_NOTE };

const q = { questionId: "q1", kind: "enps", n: 8,
  counts: Array.from({ length: 11 }, (_, value) => ({ value,
    count: value === 10 ? 5 : value === 7 ? 3 : 0 })),
  mean: null, enps: { promoters: 5, passives: 3, detractors: 0,
    score: 63 } };

/** One valid example per Task 9 response schema. */
export const SURVEY_EXAMPLES: Readonly<Record<string, unknown>> = {
  Survey: survey,
  SurveyList: { items: [survey] },
  SurveyReceipt: { received: true, note: ANONYMITY_NOTE },
  SurveyResults: { surveyId: SURVEY, minGroupSize: 5, invitedCount: 10,
    responseCount: 8, responseRate: 80, overall: [q], groups: [{
      name: "Other teams", responseCount: 8, mergedGroups: ["Ops", "Sales"],
      questions: [q] }], hiddenGroupCount: 0,
    notes: [ANONYMITY_NOTE, ENPS_NOTE] },
};
