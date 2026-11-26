import { IDS } from "./examples-people";
import { TRAINING_NOTE } from "./training";

const T = {
  course: "00000000-0000-4000-8000-000000000a21",
  requirement: "00000000-0000-4000-8000-000000000a22",
  assignment: "00000000-0000-4000-8000-000000000a23",
  cert: "00000000-0000-4000-8000-000000000a24",
} as const;

const AT = "2026-03-01T08:00:00Z";
const person = { employeeId: IDS.employee, name: "Example Person" };
const zero = { compliant: 0, "due-soon": 0, expired: 0, pending: 1,
  overdue: 0, waived: 0 };

const course = { id: T.course, title: "Fire safety", titleAr: null,
  provider: null, deliveryMode: "in-person", durationHours: 2,
  certificateValidityMonths: 12, status: "active", createdAt: AT };

const requirement = { id: T.requirement, courseId: T.course,
  audience: { allStaff: true, departmentIds: [], jobTitles: [],
    employeeIds: [] }, dueWithinDays: 30, renewEveryMonths: 12,
  status: "active", createdOn: "2026-03-01",
  label: "company rule, not law" };

const assignment = { id: T.assignment, courseId: T.course,
  courseTitle: "Fire safety", employee: person, status: "assigned",
  dueDate: "2026-03-31", overdue: false, completedOn: null,
  selfReported: false, verifiedBy: null, verifiedAt: null,
  assignedBy: IDS.user, assignedAt: AT, waivedReason: null };

const cert = { id: T.cert, employee: person, name: "First aid",
  issuer: null, courseId: null, certificateNumber: null,
  issuedOn: "2026-01-31", expiresOn: "2026-02-28", expiryDerived: true,
  status: "active", verifiedBy: null, verifiedAt: null, expiry: "expired" };

/** One valid example per Task 7 response schema. */
export const TRAINING_EXAMPLES: Readonly<Record<string, unknown>> = {
  Course: course,
  CourseList: { items: [course] },
  TrainingRequirement: requirement,
  TrainingRequirementList: { items: [requirement] },
  TrainingAssignment: assignment,
  TrainingAssignmentList: { items: [assignment] },
  TrainingAssignmentsResult: { created: [assignment], skipped: [] },
  Certification: cert,
  CertificationList: { items: [cert] },
  CertificationAlertList: { items: [{ certificationId: T.cert,
    employee: person, name: "First aid", expiresOn: "2026-02-28",
    daysLeft: -1, state: "expired" }] },
  TrainingCompliance: { asOf: "2026-03-01", rows: [{ employee: person,
    departmentId: null, jobTitle: "Clerk", courseId: T.course,
    courseTitle: "Fire safety", requirementId: T.requirement,
    status: "pending", requiredBy: "2026-03-31", completedOn: null,
    validUntil: null }], byCourse: [{ courseId: T.course,
    title: "Fire safety", counts: zero }], byJobTitle: [{
    jobTitle: "Clerk", counts: zero }], note: TRAINING_NOTE },
};
