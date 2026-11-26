import { IDS } from "./examples-people";
import { ACK_STATEMENT } from "./library";
import { POLICY_ACK_NOTE } from "./policy-ack";

const P = {
  doc: "00000000-0000-4000-8000-000000000a31",
  version: "00000000-0000-4000-8000-000000000a32",
  file: "00000000-0000-4000-8000-000000000a33",
  kudos: "00000000-0000-4000-8000-000000000a34",
} as const;

const AT = "2026-03-01T08:00:00Z";

const history = { id: P.version, version: 1, file: { id: P.file,
  name: "policy.pdf", mime: "application/pdf", size: 100, sha256:
    "0".repeat(64), uploadedAt: AT }, note: null, requiresAck: true,
  publishedBy: IDS.user, publishedAt: AT, current: true,
  myReceipt: { versionId: P.version,
    viewedAt: AT, acknowledgedAt: null, statement: ACK_STATEMENT },
  counts: { acknowledged: 0, viewed: 1 } };

const kudos = { id: P.kudos, author: { userId: IDS.user, name: "Owner",
  employeeId: null }, recipients: [{ employeeId: IDS.employee,
  name: "Example Person" }], message: "Thanks for the month-end help.",
  value: "Ownership", createdAt: AT, status: "visible", hiddenReason: null };

/** One valid example per Task 8 response schema. */
export const POLICY_EXAMPLES: Readonly<Record<string, unknown>> = {
  LibraryVersionHistory: { items: [history] },
  PolicyAckOverview: { asOf: "2026-03-01", dueDays: 14, documents: [{
    documentId: P.doc, title: "Leave policy", category: "policy",
    versionId: P.version, version: 1, publishedAt: AT,
    dueDate: "2026-03-15", counts: { acknowledged: 0, viewed: 1,
      pending: 2 }, overdue: 0, byDepartment: [{ departmentId: null,
      name: "No department", acknowledged: 0, outstanding: 3 }] }],
  note: POLICY_ACK_NOTE },
  AckDueList: { items: [{ documentId: P.doc, title: "Leave policy",
    versionId: P.version, version: 1, publishedAt: AT,
    dueDate: "2026-03-15", overdue: false }] },
  Kudos: kudos,
  KudosFeed: { items: [kudos], nextCursor: null },
};
