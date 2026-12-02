import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { risksOf } from "../../src/intel/ops/busfactor";
import { reduce } from "../../src/demo/state";
import { ctx, d, log, start } from "../helpers/ops";

/**
 * A cross-training plan (a bus-factor proposal) is a person's decline:
 * it needs a reason like every other decline. Refused without one,
 * stored trimmed, shown on the list, and its audit line says a reason
 * was given without the text.
 */

const REASON = "  The successor is on leave in November  ";
const KEPT = "The successor is on leave in November";
const REFUSED = ["", "   ", "ab", "x".repeat(201)];

const firstPlan = () => risksOf(ctx(start("hr"))).find((r) =>
  r.proposal !== null)!;

describe("cross-training plan: a decline needs a reason", () => {
  it("is refused without a valid reason", () => {
    const s = start("hr");
    const id = firstPlan().id;
    for (const reason of REFUSED) {
      expect(log(s, { kind: "bf-decline", capId: id, reason })).toBe(s);
    }
  });

  it("is recorded with a reason, stored trimmed, and shown on the list",
    () => {
      const id = firstPlan().id;
      const s = log(start("hr"), { kind: "bf-decline", capId: id,
        reason: REASON });
      const row = risksOf(ctx(s)).find((r) => r.id === id)!;
      expect(row.state).toBe("declined");
      expect(row.declineReason).toBe(KEPT);
    });

  it("an undo takes the decline and its reason off", () => {
    const id = firstPlan().id;
    const s = log(start("hr"), { kind: "bf-decline", capId: id,
      reason: REASON });
    const seq = s.ops.log[s.ops.log.length - 1]!.seq;
    const undone = reduce(s, { type: "ops-unlog", seq });
    const row = risksOf(ctx(undone)).find((r) => r.id === id)!;
    expect(row.state).toBe("open");
    expect(row.declineReason).toBeNull();
  });

  it("the audit line says a reason was given, not what it said", () => {
    const id = firstPlan().id;
    const line = auditFor({ type: "ops-log", event: { kind: "bf-decline",
      capId: id, reason: KEPT, by: "emp-028", on: d.people.asOf } }, start(
      "hr"), d)?.summary ?? "";
    expect(line).toContain("A reason was given.");
    expect(line).not.toContain(KEPT);
  });
});
