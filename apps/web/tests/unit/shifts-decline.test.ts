// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { invertOps, type Op } from "../../src/demo/shifts-state";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { changeAudit } from "../../src/shifts/change";
import { createT } from "../../src/i18n/t";

/**
 * A shift decline (a claim, a swap or a change request) is recorded only
 * with its reason. The shifts reducer refuses the action otherwise.
 */
const d = buildDemoSource().at({});
const t = createT("en");
const REFUSED = ["", "   ", "ab", "x".repeat(201)];
const MAPS = ["openDecided", "swapDecided", "changeDecided"] as const;

const decide = (f: (typeof MAPS)[number], reason: string,
  verdict: "sign-off" | "decline" = "decline"): Action => {
  const ops: Op[] = [{ k: "put", f, key: "x-1", v: { by: "emp-001",
    role: "hr", on: "2026-10-27", employeeId: "emp-017", verdict,
    reason } }];
  return { type: "sh-do", ops, audit: { action: "time.test",
    summary: "{who} test.", subject: { kind: "shift", id: "x-1",
      label: "Test" } } };
};

const recorded = (s: DemoState, f: (typeof MAPS)[number]) =>
  (s.shifts[f] as Record<string, { reason: string }> | undefined)?.["x-1"];

describe("shift declines need a valid reason", () => {
  for (const f of MAPS) {
    it(`${f}: refused without a valid reason`, () => {
      const s = INITIAL;
      for (const reason of REFUSED) {
        expect(reduce(s, decide(f, reason))).toBe(s);
      }
    });

    it(`${f}: stored trimmed with a valid reason`, () => {
      const s = reduce(INITIAL, decide(f, "  Team cover is needed.  "));
      expect(recorded(s, f)?.reason).toBe("Team cover is needed.");
    });

    it(`${f}: undo takes the decline and its reason back`, () => {
      const a = decide(f, "Team cover is needed.");
      const s = reduce(INITIAL, a);
      const back = reduce(s, { type: "sh-do", audit: { action: "time.undo",
        summary: "{who} undo.", subject: { kind: "shift", id: "x-1",
          label: "Test" } }, ops: invertOps(INITIAL.shifts,
        a.type === "sh-do" ? a.ops : []) });
      expect(recorded(back, f)).toBeUndefined();
    });
  }

  it("a sign-off needs no reason", () => {
    const s = reduce(INITIAL, decide("openDecided", "", "sign-off"));
    expect(recorded(s, "openDecided")?.reason).toBe("");
  });

  it("the audit line says a reason was given, never the text", () => {
    const line = changeAudit(d, t, { id: "shch-1", employeeId: "emp-017",
      date: "2026-10-28", fromShiftId: "a", toShiftId: "b",
      reason: "Secret words", by: "emp-001", on: "2026-10-27" }, "declined");
    const text = JSON.stringify(line);
    expect(text).toContain("A reason was given.");
    expect(text).not.toContain("Secret");
  });
});
