import { CALIBRATION_NOTE } from "./calibration";
import { IDS } from "./examples-people";

/** Example ids for Plan 10's appraisal records. All invented. */
export const REVIEW_IDS = {
  cycle: "00000000-0000-4000-8000-000000000a11",
  appraisal: "00000000-0000-4000-8000-000000000a12",
  scale: "00000000-0000-4000-8000-000000000a01",
  peer: "00000000-0000-4000-8000-0000000000e2",
} as const;

const AT = "2026-03-01T08:00:00Z";
const person = { employeeId: IDS.employee, name: "Example Person" };
const levels = [{ value: 1, label: "Low" }, { value: 2, label: "High" }];

const cycle = {
  id: REVIEW_IDS.cycle, name: "2026 review", periodStart: "2026-01-01",
  periodEnd: "2026-06-30", status: "open", ratingScaleId: REVIEW_IDS.scale,
  scale: levels, selfReview: true,
  peerReview: { enabled: true, maxPeers: 3 },
  questions: [{ id: "q1", text: "Quality of work", kind: "rating",
    appliesTo: ["self", "manager", "peer"] }],
  participants: { allActive: true }, dueDates: {}, participantCount: 1,
  createdBy: IDS.user, createdAt: AT, openedAt: AT, closedAt: null,
};

const review = { kind: "self", author: person, status: "submitted",
  answers: [{ questionId: "q1", rating: 2, comment: null }],
  overallRating: null, submittedAt: AT };

const summary = { id: REVIEW_IDS.appraisal, cycleId: REVIEW_IDS.cycle,
  employee: person, manager: null, selfStatus: "submitted",
  managerStatus: "none", peersSubmitted: 0, peersNominated: 0,
  finalRating: null };

const appraisal = { ...summary, self: review, managerReview: null,
  peers: { nominated: 0, submitted: 0, shown: false, minCount: 3,
    questions: [], overallCounts: [], reviews: null },
  peerNominees: [], myPeerReview: null };

/** One valid example per Task 4 response schema. */
export const REVIEW_EXAMPLES: Readonly<Record<string, unknown>> = {
  AppraisalCycle: cycle,
  AppraisalCycleList: { items: [cycle] },
  AppraisalSummaryList: { items: [summary] },
  Appraisal: appraisal,
  PeerTaskList: { items: [{ appraisalId: REVIEW_IDS.appraisal,
    cycleId: REVIEW_IDS.cycle, cycleName: "2026 review", employee: person,
    status: "none", dueDate: null }] },
  Calibration: { cycleId: REVIEW_IDS.cycle, status: "calibration",
    scale: levels, rows: [{ appraisalId: REVIEW_IDS.appraisal,
      employee: person, departmentId: null, departmentName: null,
      manager: null, selfRating: 2, managerRating: 2, peerMean: null,
      finalRating: 2, finalReason: "Manager rating" }],
    distribution: [{ value: 1, label: "Low", manager: 0, final: 0 },
      { value: 2, label: "High", manager: 1, final: 1 }],
    byDepartment: [{ departmentId: null, name: "No department",
      final: [{ value: 1, count: 0 }, { value: 2, count: 1 }] }],
    missingManagerReviews: [], note: CALIBRATION_NOTE },
};
