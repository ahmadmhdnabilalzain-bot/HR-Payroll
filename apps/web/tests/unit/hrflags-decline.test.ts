// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { auditFor } from "../../src/demo/audit-actions";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { shortKey } from "../../src/hrflags/state";

/**
 * HR's "not justified" answer on a short day is a decline of the
 * person's explanation: it is recorded only with its reason.
 */
const d = buildDemoSource().at({});
const EMP = "emp-017";
const DAY = "2026-10-27";
const REFUSED = ["", "   ", "ab", "x".repeat(201)];

const answer = (status: "justified" | "not-justified", reason: string):
  Action => ({ type: "hrf-short-decide", employeeId: EMP, date: DAY, status,
    reason, by: "emp-001", on: DAY, role: "hr" });

const wrote = (s: DemoState = INITIAL): DemoState => reduce(s,
  { type: "hrf-short-reason", employeeId: EMP, date: DAY,
    reason: "Bus broke down", fileName: null, on: DAY });

const decisionOf = (s: DemoState) => s.shortNotes[shortKey(EMP, DAY)]
  ?.decision;

describe("not justified needs a reason", () => {
  it("refused without a valid reason", () => {
    const s = wrote();
    for (const reason of REFUSED) {
      expect(reduce(s, answer("not-justified", reason))).toBe(s);
    }
  });

  it("stored trimmed with a valid reason", () => {
    const s = reduce(wrote(),
      answer("not-justified", "  No shuttle that day "));
    expect(decisionOf(s)).toMatchObject({ status: "not-justified",
      reason: "No shuttle that day" });
  });

  it("justified needs no reason and keeps none", () => {
    const s = reduce(wrote(), answer("justified", ""));
    expect(decisionOf(s)).toMatchObject({ status: "justified", reason: "" });
  });

  it("the audit line says a reason was given, never the text", () => {
    const s = reduce(wrote(), answer("not-justified", "SECRET WORDS"));
    const text = JSON.stringify(auditFor(answer("not-justified",
      "SECRET WORDS"), s, d));
    expect(text).toContain("A reason was given.");
    expect(text).not.toContain("SECRET");
  });
});
