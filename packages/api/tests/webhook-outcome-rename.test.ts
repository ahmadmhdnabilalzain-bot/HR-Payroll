import { WebhookEvent } from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { toWebhookEvent, webhookFanOut } from "../src/webhooks/fanout";
import { deliverDueWebhooks } from "../src/webhooks/deliver";
import { enterOf, rowsOf } from "./helpers/channel-jobs";
import { seedCompany, type Seeded } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
const HOST = "outcome.example.com";
/** The stored outcome from before the rename; only tests may write it. */
const OLD = "approved";
const NEW = "signed-off";
const LEAVE = "00000000-0000-4000-8000-0000000000b1";

async function world(name: string) {
  const ctx = await makeApp();
  const s = await seedCompany(ctx, name);
  ctx.fakes.dns.set(HOST, ["93.184.216.34"]);
  const ep = await call(ctx.app, s.owner.token, s.companyId, "POST",
    "/v1/webhook-endpoints", { url: `https://${HOST}/in`,
      events: ["leave.decided"] });
  expect(ep.status, ep.text).toBe(201);
  return { ctx, s, ep: ep.body as { id: string } };
}

/** A leave decision, fanned out in its own tenant transaction. */
const decide = (ctx: Ctx, s: Seeded) => enterOf(ctx)(
  { companyId: s.companyId, userId: null }, (tx) => webhookFanOut(
    { tx, deps: ctx.deps, companyId: s.companyId },
    { type: "leave.decided", leaveRequestId: LEAVE,
      outcome: OLD } as never));

describe("webhook outcome rename", () => {
  it("a new leave decision carries signed-off, never approved", () => {
    const f = toWebhookEvent({ type: "leave.decided",
      leaveRequestId: LEAVE, outcome: OLD } as never);
    expect(f).toEqual({ type: "leave.decided", entityType: "leave-request",
      entityId: LEAVE, outcome: NEW });
  });

  it("a stored event with the old outcome is delivered as signed-off",
    async () => {
      const { ctx, s } = await world("oct");
      await decide(ctx, s);
      // The row was written before the rename: put the old outcome back.
      await rowsOf(ctx, s.companyId,
        "UPDATE webhook_events SET outcome = $1", [OLD]);
      const out = await deliverDueWebhooks(enterOf(ctx), ctx.deps);
      expect(out.succeeded).toBe(1);
      const req = ctx.fakes.http.requests[0]!;
      expect(req.body).not.toContain(OLD);
      const parsed = WebhookEvent.safeParse(JSON.parse(req.body!));
      expect(parsed.success && parsed.data.data.outcome).toBe(NEW);
    });

  it("a fanned out event stores only signed-off", async () => {
    const { ctx, s } = await world("ofn");
    await decide(ctx, s);
    const evs = await rowsOf<{ outcome: string }>(ctx, s.companyId,
      "SELECT outcome FROM webhook_events");
    expect(evs.map((e) => e.outcome)).toEqual([NEW]);
  });
});
