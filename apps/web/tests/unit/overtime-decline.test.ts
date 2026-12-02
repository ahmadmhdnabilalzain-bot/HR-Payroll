import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";

/** Overtime claims and crew requests: a decline needs a reason. */
const d = buildDemoData();
const ID = "ot-7";
const BY = "emp-016";
const GOOD = "Claim not agreed in advance.";
const start: DemoState = { ...INITIAL, role: "hr" };
const decline = (reason: string) => ({ type: "time-decide" as const,
  id: ID, verdict: "decline" as const, by: BY, reason });

describe("overtime decline reason", () => {
  it("refuses a decline without a valid reason", () => {
    for (const reason of ["", "ab", "   "]) {
      expect(reduce(start, decline(reason))).toBe(start);
    }
  });

  it("stores a decline with its reason, trimmed", () => {
    const s = reduce(start, decline(`  ${GOOD}  `));
    expect(s.timeDecided[ID]).toEqual({ verdict: "decline", by: BY,
      reason: GOOD });
  });

  it("an accept carries no reason", () => {
    const s = reduce(start, { type: "time-decide", id: ID,
      verdict: "accept", by: BY });
    expect(s.timeDecided[ID]).toEqual({ verdict: "accept", by: BY,
      reason: null });
  });

  it("undo takes the decline and its reason back", () => {
    const declined = reduce(start, decline(GOOD));
    const undone = reduce(declined, { type: "time-undo", id: ID });
    expect(undone.timeDecided[ID]).toBeUndefined();
  });

  it("the audit line says a reason was given, not what it said", () => {
    const entry = auditFor(decline(GOOD), start, d);
    expect(entry?.action).toBe("time.overtime-declined");
    expect(entry?.summary).toContain("A reason was given.");
    expect(entry?.summary).not.toContain(GOOD);
  });
});
