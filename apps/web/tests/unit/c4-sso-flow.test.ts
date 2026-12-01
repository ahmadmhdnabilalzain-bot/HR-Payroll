import { describe, expect, it } from "vitest";
import { decide, type SsoAttempt } from "../../src/sso/flow";

/**
 * The wrong-state refusal cannot be reached from the demo UI: the
 * identity provider returns the state the sign-in started with. So the
 * decision is checked here, directly.
 */
const base: SsoAttempt = {
  account: { id: "mapped", email: "staff.one@zarqan-demo.test" },
  returned: "state-2",
  expected: "state-1",
  domains: ["zarqan-demo.test"],
  directory: { "staff.one@zarqan-demo.test": { personId: "p1",
    active: true } },
};

describe("single sign-on decision", () => {
  it("refuses a returned state that does not match", () => {
    expect(decide(base)).toEqual({ ok: false, reason: "state-mismatch" });
  });

  it("refuses when the sign-in never started", () => {
    expect(decide({ ...base, returned: "", expected: "" }))
      .toEqual({ ok: false, reason: "state-mismatch" });
  });

  it("allows a matching state for a mapped, active person", () => {
    expect(decide({ ...base, returned: "state-1" }))
      .toEqual({ ok: true, personId: "p1" });
  });
});
