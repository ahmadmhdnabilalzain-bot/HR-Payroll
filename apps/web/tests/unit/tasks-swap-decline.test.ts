// @vitest-environment node
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";

/** A manager's decline of a shift swap is recorded only with its reason. */
const d = buildDemoSource().at({});
const ID = "sw-new-1";
const REFUSED = ["", "   ", "ab", "x".repeat(201)];

const asked = (): DemoState => reduce(INITIAL, { type: "swap-ask", draft: {
  kind: "swap", fromId: "emp-017", toId: "emp-019", date: "2026-10-28",
  deciderId: "emp-016", reason: "Family visit.", on: "2026-10-27" } });

const decline = (reason: string): Action => ({ type: "swap-decide", id: ID,
  verdict: { verdict: "decline", by: "emp-016", on: "2026-10-27", reason } });

describe("a swap decline needs a reason", () => {
  it("refused without a valid reason", () => {
    const s = asked();
    for (const reason of REFUSED) {
      expect(reduce(s, decline(reason))).toBe(s);
    }
  });

  it("stored trimmed with a valid reason", () => {
    const s = reduce(asked(), decline("  Cover is short that day  "));
    expect(s.swapDecided[ID]).toEqual({ verdict: "decline", by: "emp-016",
      on: "2026-10-27", reason: "Cover is short that day" });
  });

  it("undo takes the decline and its reason back", () => {
    const s = reduce(asked(), decline("Cover is short that day"));
    const back = reduce(s, { type: "swap-undecide", id: ID });
    expect(back.swapDecided[ID]).toBeUndefined();
  });

  it("an accept needs no reason", () => {
    const s = reduce(asked(), { type: "swap-decide", id: ID, verdict: {
      verdict: "accept", by: "emp-016", on: "2026-10-27" } });
    expect(s.swapDecided[ID]?.verdict).toBe("accept");
  });

  it("the audit line says a reason was given, never the text", () => {
    const s = reduce(asked(), decline("SECRET WORDS"));
    const text = JSON.stringify(auditFor(decline("SECRET WORDS"), s, d));
    expect(text).toContain("A reason was given.");
    expect(text).not.toContain("SECRET");
  });
});
