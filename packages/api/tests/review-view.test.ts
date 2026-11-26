import type { CycleStatus, Role } from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { summarisePeers } from "../src/talent/peer-summary";
import {
  appraisalViewFor,
  type AppraisalRecord,
  type ReviewRecord,
} from "../src/talent/review-view";

const ref = (n: string) => ({ employeeId: n, name: `P ${n}` });
const rev = (kind: "self" | "manager" | "peer", author: string,
  rating: number, comment: string | null = null): ReviewRecord => ({
  kind, author: ref(author), authorEmployeeId: author, status: "submitted",
  answers: [{ questionId: "q1", rating, comment }], overallRating: rating,
  submittedAt: "2026-03-01T08:00:00.000Z" });

function record(status: CycleStatus): AppraisalRecord {
  return { id: "a", cycleId: "c", cycleStatus: status,
    scaleValues: [1, 2, 3, 4, 5], questionIds: ["q1"],
    employee: ref("subj"), manager: ref("mgr"),
    reviews: [rev("self", "subj", 3), rev("manager", "mgr", 4),
      rev("peer", "p1", 3, "b"), rev("peer", "p2", 4, "a"),
      rev("peer", "p3", 5, "c")],
    nominees: [ref("p1"), ref("p2"), ref("p3")], peerMinCount: 3,
    finalRating: 4 };
}

type Who = [string, Role, string | null];
const VIEWERS: Who[] = [["owner", "owner", null], ["hr", "hr", null],
  ["manager", "manager", "mgr"], ["subject", "employee", "subj"],
  ["peer", "employee", "p1"], ["other", "employee", "zz"]];

/**
 * Non-null fields per viewer and status: S self, M managerReview,
 * P peers, N peerNominees, F finalRating, Y myPeerReview. The manager
 * sees peers only after `open` (stricter than the plan).
 */
const WANT: Record<string, Record<string, string>> = {
  open: { owner: "SMPNF-", hr: "SMPNF-", manager: "SM-N--",
    subject: "S-----", peer: "-----Y", other: "------" },
  closed: { owner: "SMPNF-", hr: "SMPNF-", manager: "SMPNF-",
    subject: "SMP-F-", peer: "-----Y", other: "------" },
};

describe("appraisalViewFor (pure)", () => {
  for (const status of ["open", "closed"] as const) {
    for (const [who, role, emp] of VIEWERS) {
      it(`visibility ${who} ${status}`, () => {
        const v = appraisalViewFor({ role, employeeId: emp },
          record(status));
        const got = [v.self && "S", v.managerReview && "M",
          v.peers && "P", v.peerNominees && "N",
          v.finalRating !== null && "F", v.myPeerReview && "Y"]
          .map((x) => x || "-").join("");
        expect(got, `${who} ${status}`).toBe(WANT[status]![who]);
      });
    }
  }

  it("peer authors reach owner and hr only", () => {
    const sub = appraisalViewFor({ role: "employee", employeeId: "subj" },
      record("closed"));
    expect(sub.peers?.reviews).toBeNull();
    expect(JSON.stringify(sub.peers)).not.toContain("p1");
    const hr = appraisalViewFor({ role: "hr", employeeId: null },
      record("open"));
    expect(hr.peers?.reviews?.map((r) => r.author?.employeeId))
      .toEqual(["p1", "p2", "p3"]);
  });
});

describe("summarisePeers (pure)", () => {
  it("below the minimum shows nothing", () => {
    const s = summarisePeers([rev("peer", "p1", 3, "x"),
      rev("peer", "p2", 4, "y")], 3, false, [1, 2, 3, 4, 5]);
    expect(s.shown).toBe(false);
    expect(s.questions).toEqual([]);
    expect(s.overallCounts).toEqual([]);
    expect(s.submitted).toBe(2);
  });
  it("at the minimum counts per value and sorts comments", () => {
    const s = summarisePeers(record("closed").reviews.filter((r) =>
      r.kind === "peer"), 3, false, [1, 2, 3, 4, 5]);
    expect(s.shown).toBe(true);
    expect(s.questions[0]!.ratingCounts.map((c) => c.count))
      .toEqual([0, 0, 1, 1, 1]);
    expect(s.questions[0]!.comments).toEqual(["a", "b", "c"]);
    expect(s.reviews).toBeNull();
  });
});
