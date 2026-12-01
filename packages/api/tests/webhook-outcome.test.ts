import { describe, expect, it } from "vitest";
import { WebhookEvent } from "@payroll/contract";
import { toWebhookEvent } from "../src/webhooks/fanout";

/**
 * The thin event for a signed-off pay run carries the outcome
 * "signed-off" (the words a user reads), and the contract accepts it.
 */
describe("pay run webhook outcome", () => {
  it("sends the pay run signed off with outcome signed-off", () => {
    const f = toWebhookEvent({ type: "pay-run.signed-off",
      payRunId: "run-1", period: { year: 2026, month: 11 } } as never);
    expect(f).toEqual({ type: "pay-run.signed-off", entityType: "pay-run",
      entityId: "run-1", outcome: "signed-off" });
  });

  it("the contract accepts the signed-off outcome on a pay run event",
    () => {
      const ok = WebhookEvent.safeParse({
        id: "evt_00000000-0000-4000-8000-00000000000a",
        type: "pay-run.signed-off",
        createdAt: "2026-12-01T09:00:00Z",
        companyId: "00000000-0000-4000-8000-0000000000c1",
      data: { entityType: "pay-run",
        entityId: "00000000-0000-4000-8000-0000000000b1",
        outcome: "signed-off" } });
      expect(ok.success).toBe(true);
    });

  it("no longer uses the old pay-run.approved event type", () => {
    const f = toWebhookEvent({ type: "pay-run.approved",
      payRunId: "run-1", period: { year: 2026, month: 11 } } as never);
    expect(f).toBeNull();
  });
});
