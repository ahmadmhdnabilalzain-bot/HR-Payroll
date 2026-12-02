import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { auditFor } from "../../src/demo/audit-actions";
import { DECLINE_REASON_MAX, isDeclineReason }
  from "../../src/demo/decline-reason";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { requestRows } from "../../src/demo/time-off";

const d = buildDemoData();
const ID = "ap-002";
const as = (role: DemoState["role"]): DemoState => ({ ...INITIAL, role });
const row = (s: DemoState) => requestRows(d, s).find((x) =>
  x.approvalId === ID);
const GOOD = "Team cover is needed that week.";

describe("leave decline reason", () => {
  it("refuses a decline without a valid reason", () => {
    const s = as("manager");
    for (const reason of ["", "   ", "ab", "  a  ", "x".repeat(
      DECLINE_REASON_MAX + 1)]) {
      const next = reduce(s, { type: "decide", id: ID, verdict: "decline",
        reason });
      expect(next).toBe(s);
      expect(next.decided[ID]).toBeUndefined();
    }
    expect(isDeclineReason("abc")).toBe(true);
    expect(isDeclineReason("x".repeat(DECLINE_REASON_MAX))).toBe(true);
  });

  it("stores a valid reason, trimmed, and shows it on the request", () => {
    const s = reduce(as("manager"), { type: "decide", id: ID,
      verdict: "decline", reason: `  ${GOOD}  ` });
    expect(s.decided[ID]).toBe("decline");
    expect(s.declineReasons[ID]).toBe(GOOD);
    expect(row(s)?.state).toBe("declined");
    expect(row(s)?.declineReason).toBe(GOOD);
  });

  it("refuses a second decision on a request already decided", () => {
    const booked = reduce(as("manager"), { type: "decide", id: ID,
      verdict: "approve" });
    expect(reduce(booked, { type: "decide", id: ID, verdict: "decline",
      reason: GOOD })).toBe(booked);
  });

  it("undo takes the decline and its reason back", () => {
    const declined = reduce(as("manager"), { type: "decide", id: ID,
      verdict: "decline", reason: GOOD });
    const undone = reduce(declined, { type: "undecide", id: ID });
    expect(undone.decided[ID]).toBeUndefined();
    expect(undone.declineReasons[ID]).toBeUndefined();
    expect(row(undone)?.state).toBe("waiting");
    expect(row(undone)?.declineReason).toBeNull();
  });

  it("the audit line says a reason was given, not what it said", () => {
    const entry = auditFor({ type: "decide", id: ID, verdict: "decline",
      reason: GOOD }, as("manager"), d);
    expect(entry?.action).toBe("leave.declined");
    expect(entry?.summary).toContain("A reason was given.");
    expect(entry?.summary).not.toContain(GOOD);
  });
});
