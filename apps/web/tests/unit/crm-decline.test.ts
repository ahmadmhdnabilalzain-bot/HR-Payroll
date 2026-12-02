// @vitest-environment node
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { DECLINE_PROBES } from "./decline-probes";

/** CRM's declines: the reason is audited, never copied (the money-out
 * test covers the other modules). */
const VALID = "Team cover is needed that week.";
const DATA = buildDemoData();

describe("crm declines: the reason is audited, not copied", () => {
  it("crm-quote-decide says a reason was given and never shows it", () => {
    const probe = DECLINE_PROBES["crm-quote-decide"]!;
    const line = auditFor(probe.decline(VALID), probe.start(), DATA);
    expect(line).not.toBeNull();
    const text = JSON.stringify(line);
    expect(text).toContain("A reason was given");
    expect(text).not.toContain(VALID);
  });
});
