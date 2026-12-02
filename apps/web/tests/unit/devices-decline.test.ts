// @vitest-environment node
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";

/** A device punch declined with its reason; reopening takes it back. */
const d = buildDemoSource().at({});
const REFUSED = ["", "   ", "ab", "x".repeat(201)];
const ID = "dp-1-1";

const withPunch = (): DemoState => reduce(INITIAL, { type: "dev-import",
  source: "Test", duplicates: 0, punches: [{ deviceCode: "NG-HQ-01",
    badge: "0029", at: "2026-10-27T07:45:00", direction: "in" }] });

const decline = (reason: string): Action => ({ type: "dev-decline", id: ID,
  reason });

describe("a punch decline needs a reason", () => {
  it("refused without a valid reason", () => {
    const s = withPunch();
    for (const reason of REFUSED) {
      expect(reduce(s, decline(reason))).toBe(s);
    }
  });

  it("stored trimmed with a valid reason", () => {
    const s = reduce(withPunch(), decline("  Badge not on file  "));
    expect(s.devicePunches[0]).toMatchObject({ state: "declined",
      declineReason: "Badge not on file" });
  });

  it("reopen takes the decline and its reason back", () => {
    const s = reduce(withPunch(), decline("Badge not on file"));
    const back = reduce(s, { type: "dev-reopen", id: ID });
    expect(back.devicePunches[0]).toMatchObject({ state: "awaiting",
      declineReason: null });
  });

  it("the audit line says a reason was given, never the text", () => {
    const text = JSON.stringify(auditFor(decline("SECRET WORDS"),
      withPunch(), d));
    expect(text).toContain("A reason was given.");
    expect(text).not.toContain("SECRET");
  });
});
