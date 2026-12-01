import { describe, expect, it } from "vitest";
import {
  currentOutcome,
  WEBHOOK_OUTCOME_RENAMES,
  WebhookEvent,
  WebhookOutcome,
} from "../src/webhooks";

const BASE = {
  id: "evt_00000000-0000-4000-8000-00000000000a",
  type: "pay-run.signed-off",
  createdAt: "2026-12-01T09:00:00Z",
  companyId: "00000000-0000-4000-8000-0000000000c1",
  data: { entityType: "pay-run",
    entityId: "00000000-0000-4000-8000-0000000000b1" },
};

describe("webhook outcome rename", () => {
  it("maps the old outcome to signed-off and nothing else", () => {
    expect(WEBHOOK_OUTCOME_RENAMES).toEqual({ approved: "signed-off" });
    expect(currentOutcome("approved")).toBe("signed-off");
    expect(currentOutcome("signed-off")).toBe("signed-off");
    expect(currentOutcome("rejected")).toBe("rejected");
    expect(currentOutcome("returned")).toBe("returned");
    expect(currentOutcome("constructor")).toBe("constructor");
  });

  it("the outcome enum lists signed-off and no longer approved", () => {
    expect(WebhookOutcome.options).toEqual(
      ["signed-off", "rejected", "returned"]);
    expect(WebhookOutcome.safeParse("approved").success).toBe(false);
    expect(WebhookOutcome.safeParse("signed-off").success).toBe(true);
  });

  it("an event that carries the old outcome is rejected", () => {
    const old = WebhookEvent.safeParse({ ...BASE,
      data: { ...BASE.data, outcome: "approved" } });
    expect(old.success).toBe(false);
  });

  it("an event that carries signed-off is accepted", () => {
    const ok = WebhookEvent.safeParse({ ...BASE,
      data: { ...BASE.data, outcome: "signed-off" } });
    expect(ok.success).toBe(true);
  });
});
